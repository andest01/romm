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
  SEARCH2_STATE_SOURCE_WINDOW_SIZE,
  search2StateApiSource,
  type Search2StateSource,
} from "@/views/Gallery/Search2/state/state.source";

type Search2StateGamesRomId = Search2RomModel["id"];

export const SEARCH2_STATE_GAMES_MAX_WINDOWS = 4;

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const useSearch2StateGames = defineStore("search2Games", () => {
  const source = shallowRef<Search2StateSource>(search2StateApiSource);

  const gamesDisplay = ref<Search2GamesDisplay>(SEARCH2_GAMES_DEFAULT_DISPLAY);
  const gamesLoadingState = ref<Search2LoadingState>("uninitialized");
  const gamesError = ref<string | null>(null);
  const results = shallowRef<Search2ResultSet | null>(null);
  const epoch = ref(0);
  const windows = shallowRef(new Map<number, Search2WindowStatus>());
  const byPosition = shallowRef(new Map<Search2Position, Search2RomModel>());
  const activeRomId = ref<Search2StateGamesRomId | null>(null);
  const selectedRomIds = shallowRef<ReadonlySet<Search2StateGamesRomId>>(
    new Set(),
  );

  const controllers = new Set<AbortController>();
  let wanted: number[] = [];

  const romWindows = computed<Search2RomWindows<Search2RomModel>>(() => ({
    epoch: epoch.value,
    windows: windows.value,
    byPosition: byPosition.value,
  }));

  const total = computed(
    () => results.value?.total ?? results.value?.rom_id_index.length ?? 0,
  );
  const hasResults = computed(() => total.value > 0);

  const activeRom = computed(() => {
    if (activeRomId.value === null) return null;
    for (const rom of byPosition.value.values()) {
      if (rom.id === activeRomId.value) return rom;
    }
    return null;
  });

  const romAt = (position: Search2Position) =>
    byPosition.value.get(position) ?? null;
  const isSelected = (id: Search2StateGamesRomId) =>
    selectedRomIds.value.has(id);

  const setWindow = (offset: number, status: Search2WindowStatus) => {
    windows.value = new Map(windows.value).set(offset, status);
  };

  const pending = () =>
    [...windows.value.values()].filter((status) => status === "pending").length;

  function track<T>(
    run: (signal: AbortSignal) => Promise<T>,
    done: (value: T) => void,
    failed: (error: unknown) => void,
  ) {
    const controller = new AbortController();
    controllers.add(controller);
    run(controller.signal).then(
      (value) => {
        controllers.delete(controller);
        if (!controller.signal.aborted) done(value);
      },
      (error: unknown) => {
        controllers.delete(controller);
        if (!controller.signal.aborted) failed(error);
      },
    );
  }

  function setSource(next: Search2StateSource) {
    source.value = next;
  }

  function setGamesDisplay(display: Search2GamesDisplay) {
    gamesDisplay.value = display;
  }

  function startSearch(params: Search2Params) {
    for (const controller of controllers) controller.abort();
    controllers.clear();
    wanted = [];
    const next = epoch.value + 1;
    epoch.value = next;
    results.value = null;
    byPosition.value = new Map();
    windows.value = new Map([[0, "pending"]]);
    gamesLoadingState.value = "loading";
    gamesError.value = null;
    track(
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
    if (next.epoch !== epoch.value) return;
    results.value = next;
    gamesLoadingState.value = "success";
  }

  function failResults(at: number, error: string) {
    if (at !== epoch.value) return;
    windows.value = new Map();
    gamesLoadingState.value = "error";
    gamesError.value = error;
  }

  function pump() {
    const index = results.value?.rom_id_index ?? [];
    while (wanted.length > 0 && pending() < SEARCH2_STATE_GAMES_MAX_WINDOWS) {
      const offset = wanted.shift();
      if (offset === undefined) break;
      const ids = index.slice(
        offset,
        offset + SEARCH2_STATE_SOURCE_WINDOW_SIZE,
      );
      if (ids.length === 0) continue;
      const at = epoch.value;
      setWindow(offset, "pending");
      track(
        (signal) => source.value.roms(ids, signal),
        (roms) => receiveWindow(at, offset, roms),
        () => failWindow(at, offset),
      );
    }
  }

  function requestWindows(positions: Iterable<Search2Position>) {
    if (!results.value) return;
    const offsets = new Set<number>();
    for (const position of positions) {
      if (position < 0 || position >= total.value) continue;
      const offset =
        Math.floor(position / SEARCH2_STATE_SOURCE_WINDOW_SIZE) *
        SEARCH2_STATE_SOURCE_WINDOW_SIZE;
      const status = windows.value.get(offset);
      if (status === undefined || status === "failed") offsets.add(offset);
    }
    wanted = [...offsets];
    pump();
  }

  function receiveWindow(
    at: number,
    offset: number,
    roms: readonly Search2RomModel[],
  ) {
    if (at !== epoch.value) return;
    const index = results.value?.rom_id_index ?? [];
    const placed = byPosition.value;
    if (index.length === 0) {
      roms.forEach((rom, i) => placed.set(offset + i, rom));
    } else {
      const byId = new Map(roms.map((rom) => [rom.id, rom]));
      index
        .slice(offset, offset + SEARCH2_STATE_SOURCE_WINDOW_SIZE)
        .forEach((id, i) => {
          const rom = byId.get(id);
          if (rom) placed.set(offset + i, rom);
        });
    }
    triggerRef(byPosition);
    setWindow(offset, "loaded");
    pump();
  }

  function failWindow(at: number, offset: number) {
    if (at !== epoch.value) return;
    setWindow(offset, "failed");
    pump();
  }

  function setActiveRom(id: Search2StateGamesRomId | null) {
    activeRomId.value = id;
  }

  function setSelected(id: Search2StateGamesRomId, selected: boolean) {
    if (selectedRomIds.value.has(id) === selected) return;
    const next = new Set(selectedRomIds.value);
    if (selected) next.add(id);
    else next.delete(id);
    selectedRomIds.value = next;
  }

  function clearSelection() {
    selectedRomIds.value = new Set();
  }

  return {
    gamesDisplay,
    gamesLoadingState,
    gamesError,
    results,
    romWindows,
    activeRomId,
    selectedRomIds,
    hasResults,
    activeRom,
    romAt,
    isSelected,
    setSource,
    setGamesDisplay,
    startSearch,
    receiveResults,
    failResults,
    requestWindows,
    receiveWindow,
    failWindow,
    setActiveRom,
    setSelected,
    clearSelection,
  };
});
