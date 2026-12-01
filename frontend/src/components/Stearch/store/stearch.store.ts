import { defineStore } from "pinia";
import { shallowRef } from "vue";
import type { StearchSource } from "../Stearch.data-source";
import { parseFilterValues, parsePage } from "../Stearch.schema";
import { apiSortOf } from "./query.selectors";
import { type LoadPace, READ_AHEAD, type WindowRequest } from "./read-ahead";
import type { StearchAction } from "./stearch.actions";
import {
  INITIAL_STEARCH_STATE,
  NO_FILTER_VALUES,
  stearchReducer,
} from "./stearch.reducer";

const QUERY_DEBOUNCE_MS = 200;

const QUERY_ACTIONS: ReadonlySet<StearchAction["type"]> = new Set([
  "query/set",
  "query/add",
  "query/remove",
]);

/** A new result list, or the filters coming on screen. */
const mayNeedFilterValues = (action: StearchAction): boolean =>
  (action.type === "window/loaded" && action.offset === 0) ||
  (action.type === "view/set" &&
    (action.patch.isAdvancedOpen === true ||
      typeof action.patch.openFieldId === "string"));

// A shallowRef keeps state identity stable, which is what memoized selectors
// compare; a deep reactive proxy would hide that.
export default defineStore("stearch", () => {
  const state = shallowRef(INITIAL_STEARCH_STATE);
  const inFlight = new Map<number, AbortController>();
  /** Offsets still to fetch for the latest settled range, nearest first. */
  let queue: number[] = [];
  let lastRequestId = 0;
  let queryTimer: ReturnType<typeof setTimeout> | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  /** Set by whoever mounts Stearch: the real API in the app, a fake in stories. */
  let source: StearchSource | null = null;
  /** The scope the filter options belong to, loaded or loading. */
  let filterScopeKey: string | null = null;
  let filterController: AbortController | null = null;

  async function fetchWindow(
    { offset, limit }: WindowRequest,
    requestId: number,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      // Only the first window carries aggregates; the reducer reads them there.
      const isFirstWindow = offset === 0;
      if (!source) throw new Error("No data source connected to Stearch");
      const { sort, ...params } = state.value.query;
      const { data } = await source.getRoms({
        ...params,
        ...apiSortOf(sort),
        limit,
        offset,
        signal,
        withCharIndex: isFirstWindow,
        withRomIdIndex: isFirstWindow,
        withTotal: isFirstWindow,
      });
      dispatch([
        { type: "window/loaded", requestId, offset, page: parsePage(data) },
      ]);
    } catch (error) {
      // A cancelled request is one the user moved past, not a failure.
      if (signal.aborted) return;
      const message = error instanceof Error ? error.message : String(error);
      dispatch([{ type: "window/failed", requestId, message }]);
    } finally {
      if (inFlight.get(offset)?.signal === signal) inFlight.delete(offset);
      pump();
    }
  }

  /** Fetches the options for the current scope, unless they're loaded or on
   *  their way. Nothing asks until the filters are on screen. */
  async function loadFilterValues(): Promise<void> {
    const { view, query, results } = state.value;
    if (!view.isAdvancedOpen && view.openFieldId === null) return;
    if (results.status.kind !== "ready" || !source) return;
    // Only these narrow the options; the other filters pick from them.
    const scope = {
      searchTerm: query.searchTerm,
      platformIds: query.platformIds,
      platformsLogic: query.platformsLogic,
    };
    const scopeKey = JSON.stringify(scope);
    if (scopeKey === filterScopeKey) return;
    filterController?.abort();
    const controller = new AbortController();
    filterController = controller;
    // Another scope's options would offer values this search can't match.
    if (filterScopeKey !== null) {
      dispatch([{ type: "filter-values/loaded", values: NO_FILTER_VALUES }]);
    }
    filterScopeKey = scopeKey;
    try {
      const { data } = await source.getFilterValues({
        ...scope,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      dispatch([
        { type: "filter-values/loaded", values: parseFilterValues(data) },
      ]);
    } catch (error) {
      if (controller.signal.aborted) return;
      // Forgotten, so the next search or reopening the filters retries.
      filterScopeKey = null;
      console.error("[stearch] filter values fetch failed", error);
    }
  }

  /** Starts queued windows, up to the in-flight cap. */
  function pump(): void {
    const { status, windows } = state.value.results;
    if (status.kind !== "ready") return;
    while (inFlight.size < READ_AHEAD.maxRequestsInFlight) {
      const offset = queue.shift();
      if (offset === undefined) return;
      if (windows[offset] || inFlight.has(offset)) continue;
      const controller = new AbortController();
      inFlight.set(offset, controller);
      void fetchWindow(
        { offset, limit: READ_AHEAD.itemsPerWindow },
        status.requestId,
        controller.signal,
      );
    }
  }

  /** The latest range wins: older wants are dropped, and requests for
   *  windows the user moved past are cancelled. `keep-up` acts at most once
   *  per settle period, on the newest range, so a held key loads as it
   *  goes; `when-still` restarts the wait on every move, so a rail drag
   *  loads only where it stops. */
  let latestWanted: readonly number[] = [];
  function settleOn(offsets: readonly number[], pace: LoadPace): void {
    latestWanted = offsets;
    if (pace === "when-still") {
      clearTimeout(settleTimer);
      settleTimer = undefined;
    }
    if (settleTimer !== undefined) return;
    settleTimer = setTimeout(() => {
      settleTimer = undefined;
      const wanted = new Set(latestWanted);
      for (const [offset, controller] of inFlight) {
        if (!wanted.has(offset)) controller.abort();
      }
      queue = [...latestWanted];
      pump();
    }, READ_AHEAD.settleMillis);
  }

  function cancelAll(): void {
    clearTimeout(settleTimer);
    settleTimer = undefined;
    queue = [];
    for (const controller of inFlight.values()) controller.abort();
    inFlight.clear();
  }

  function runQuery(): void {
    lastRequestId += 1;
    cancelAll();
    dispatch([{ type: "window/requested", requestId: lastRequestId }]);
    const controller = new AbortController();
    inFlight.set(0, controller);
    void fetchWindow(
      { offset: 0, limit: READ_AHEAD.itemsPerWindow },
      lastRequestId,
      controller.signal,
    );
  }

  function dispatch(actions: readonly StearchAction[]): void {
    state.value = actions.reduce(stearchReducer, state.value);
    if (actions.some(({ type }) => QUERY_ACTIONS.has(type))) {
      clearTimeout(queryTimer);
      queryTimer = setTimeout(runQuery, QUERY_DEBOUNCE_MS);
    }
    if (actions.some(mayNeedFilterValues)) void loadFilterValues();
    const wanted = actions.flatMap((action) =>
      action.type === "window/wanted" ? [action] : [],
    );
    if (wanted.length > 0) {
      settleOn(
        wanted.map(({ offset }) => offset),
        wanted.some(({ pace }) => pace === "when-still")
          ? "when-still"
          : "keep-up",
      );
    }
  }

  /** Where pages come from. Nothing fetches until a source is connected. */
  function connect(next: StearchSource): void {
    source = next;
  }

  /** First load. A seeded story isn't idle, so it skips this, but scrolling
   *  it still fetches windows from its connected source. */
  function start(): void {
    if (state.value.results.status.kind === "idle") runQuery();
  }

  return { state, dispatch, connect, start };
});
