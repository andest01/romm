import { defineStore } from "pinia";
import { computed, ref, shallowRef, triggerRef } from "vue";
import type {
  Search2LoadingState,
  Search2Params,
  Search2Position,
  Search2ResultSet,
  Search2RomWindows,
  Search2WindowStatus,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import {
  SEARCH2_GAMES_DEFAULT_DISPLAY,
  type Search2GamesDisplay,
} from "@/views/Gallery/Search2/games/games";
import {
  search2StateGamesPositionsIndex,
  search2StateGamesPositionsMissing,
  search2StateGamesPositionsRom,
  type Search2StateGamesPositions,
} from "@/views/Gallery/Search2/state/state.games.positions";
import { useSearch2StateGamesRequests } from "@/views/Gallery/Search2/state/state.games.requests";
import { useSearch2StateGamesSelection } from "@/views/Gallery/Search2/state/state.games.selection";
import {
  search2StateGamesWindowsIds,
  search2StateGamesWindowsPlace,
  search2StateGamesWindowsRoom,
  search2StateGamesWindowsTotal,
  search2StateGamesWindowsWanted,
} from "@/views/Gallery/Search2/state/state.games.windows";
import {
  search2StateApiSource,
  type Search2StateSource,
} from "@/views/Gallery/Search2/state/state.source";
import type { Search2StateGamesStore } from "./state.virtual-scroll.interface";

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/**
 * This is a high performance Sliding Window (or Virtualized Range Fetching).
 * Latest-winds Bounded-concurrency work queue.
 *
 *
 */
// eslint-disable-next-line max-lines-per-function -- acceptable for pinia state using closures
export const useSearch2StateGames = defineStore("search2Games", () => {
  const source = shallowRef<Search2StateSource>(search2StateApiSource);
  const requests = useSearch2StateGamesRequests();

  const gamesDisplay = ref<Search2GamesDisplay>(SEARCH2_GAMES_DEFAULT_DISPLAY);
  const gamesLoadingState = ref<Search2LoadingState>("uninitialized");
  const gamesError = ref<string | null>(null);
  const results = shallowRef<Search2ResultSet | null>(null);
  const epoch = ref(0);
  const windows = shallowRef(new Map<number, Search2WindowStatus>());
  const byPosition = shallowRef(new Map<Search2Position, Search2RomModel>());
  const wanted = shallowRef<readonly number[]>([]);
  const positions = shallowRef<Search2StateGamesPositions>(new Map());

  const selection = useSearch2StateGamesSelection((id) =>
    search2StateGamesPositionsRom(byPosition.value, positions.value, id),
  );

  const romWindows = computed<Search2RomWindows<Search2RomModel>>(() => ({
    epoch: epoch.value,
    windows: windows.value,
    byPosition: byPosition.value,
  }));

  const total = computed(() => search2StateGamesWindowsTotal(results.value));
  const hasResults = computed(() => total.value > 0);

  const romAt = (position: Search2Position) =>
    byPosition.value.get(position) ?? null;

  const positionOf = (id: Search2RomModel["id"]) =>
    positions.value.get(id) ?? null;

  const isStale = (at: number) => at !== epoch.value;

  const setWindow = (offset: number, status: Search2WindowStatus) => {
    windows.value = new Map(windows.value).set(offset, status);
  };

  function setSource(next: Search2StateSource) {
    source.value = next;
  }

  function setGamesDisplay(display: Search2GamesDisplay) {
    gamesDisplay.value = display;
  }

  function resetForSearch(): number {
    requests.abortAll();
    wanted.value = [];
    const next = epoch.value + 1;
    epoch.value = next;
    gamesLoadingState.value = "loading";
    gamesError.value = null;
    return next;
  }

  function startSearch(params: Search2Params) {
    const next = resetForSearch();
    // what pattern is this? how does it work?
    // this is a Generation-Scoped Request Coordinator.
    // https://mozilla.org
    requests.track(
      (signal) => source.value.search(params, signal),
      (page) => {
        receiveResults({
          epoch: next,
          params,
          total: page.total,
          char_index: page.char_index,
          rom_id_index: page.rom_id_index,
        });
        receiveWindow(next, 0, page.items);
      },
      (error) => failResults(next, errorText(error)),
    );
    return next;
  }

  function receiveResults(next: Search2ResultSet) {
    if (isStale(next.epoch)) return;
    results.value = next;
    byPosition.value = new Map();
    positions.value = search2StateGamesPositionsIndex(next.rom_id_index);
    windows.value = new Map([[0, "pending"]]);
    gamesLoadingState.value = "success";
  }

  function failResults(at: number, error: string) {
    if (isStale(at)) return;
    results.value = null;
    byPosition.value = new Map();
    positions.value = new Map();
    windows.value = new Map();
    gamesLoadingState.value = "error";
    gamesError.value = error;
  }

  function fetchWindow(offset: number, ids: readonly number[]) {
    const at = epoch.value;
    setWindow(offset, "pending");
    requests.track(
      (signal) => source.value.roms(ids, signal),
      (roms) => receiveWindow(at, offset, roms),
      () => failWindow(at, offset),
    );
  }

  function pump() {
    const index = results.value?.rom_id_index ?? [];
    const ready = wanted.value.filter(
      (offset) => search2StateGamesWindowsIds(index, offset).length > 0,
    );
    // what is this?
    const room = search2StateGamesWindowsRoom(windows.value);
    wanted.value = ready.slice(room);
    for (const offset of ready.slice(0, room)) {
      fetchWindow(offset, search2StateGamesWindowsIds(index, offset));
    }
  }

  function requestWindows(positions: Iterable<Search2Position>) {
    if (!results.value || gamesLoadingState.value === "loading") return;
    wanted.value = search2StateGamesWindowsWanted(
      positions,
      total.value,
      windows.value,
    );
    pump();
  }

  function receiveWindow(
    at: number,
    offset: number,
    roms: readonly Search2RomModel[],
  ) {
    if (isStale(at)) return;
    const index = results.value?.rom_id_index ?? [];
    const placed = search2StateGamesWindowsPlace(index, offset, roms);
    for (const [position, rom] of placed) {
      byPosition.value.set(position, rom);
    }
    const missing = search2StateGamesPositionsMissing(positions.value, placed);
    if (missing.length > 0) {
      positions.value = new Map([
        ...positions.value,
        ...missing.map(([position, rom]) => [rom.id, position] as const),
      ]);
    }
    triggerRef(byPosition);
    setWindow(offset, "loaded");
    pump();
  }

  function failWindow(at: number, offset: number) {
    if (isStale(at)) return;
    setWindow(offset, "failed");
    pump();
  }

  return {
    ...selection,
    source,
    gamesDisplay,
    gamesLoadingState,
    gamesError,
    results,
    romWindows,
    hasResults,
    romAt,
    positionOf,
    setSource,
    setGamesDisplay,
    startSearch,
    receiveResults,
    failResults,
    requestWindows,
    receiveWindow,
    failWindow,
  } satisfies Search2StateGamesStore;
});
