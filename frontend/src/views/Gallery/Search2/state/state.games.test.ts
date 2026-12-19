import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";
import { SEARCH2_STATE_GAMES_WINDOWS_MAX } from "@/views/Gallery/Search2/state/state.games.windows";
import {
  SEARCH2_STATE_SOURCE_WINDOW_SIZE,
  type Search2StateSource,
  type Search2StateSourcePage,
} from "@/views/Gallery/Search2/state/state.source";

interface Deferred<T> {
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
  signal: AbortSignal;
}

function fakeSource() {
  const searches: Deferred<Search2StateSourcePage>[] = [];
  const windows: (Deferred<readonly Search2RomModel[]> & {
    ids: readonly number[];
  })[] = [];
  const source: Search2StateSource = {
    search: (_params, signal) =>
      new Promise((resolve, reject) =>
        searches.push({ resolve, reject, signal }),
      ),
    roms: (ids, signal) =>
      new Promise((resolve, reject) =>
        windows.push({ resolve, reject, signal, ids }),
      ),
    filterValues: () => Promise.resolve({}),
  };
  return { source, searches, windows };
}

const settle = () => new Promise((done) => setTimeout(done));

const romsFor = (ids: readonly number[]) =>
  ids.map((id) => search2FixturesRom(id));

const page = (count: number): Search2StateSourcePage => {
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  return {
    total: count,
    char_index: {},
    rom_id_index: ids,
    items: romsFor(ids.slice(0, SEARCH2_STATE_SOURCE_WINDOW_SIZE)),
  };
};

describe("useSearch2StateGames", () => {
  let fake: ReturnType<typeof fakeSource>;
  let games: ReturnType<typeof useSearch2StateGames>;

  beforeEach(() => {
    setActivePinia(createPinia());
    fake = fakeSource();
    games = useSearch2StateGames();
    games.setSource(fake.source);
  });

  it("loads the first window with the results", async () => {
    games.startSearch({ searchTerm: "moss" });
    expect(games.gamesLoadingState).toBe("loading");
    fake.searches[0]?.resolve(page(200));
    await settle();
    expect(games.gamesLoadingState).toBe("success");
    expect(games.hasResults).toBe(true);
    expect(games.romAt(0)?.id).toBe(1);
    expect(games.romAt(71)?.id).toBe(72);
    expect(games.romAt(72)).toBeNull();
  });

  it("drops results from a search that was replaced", async () => {
    games.startSearch({ searchTerm: "a" });
    games.startSearch({ searchTerm: "ab" });
    expect(fake.searches[0]?.signal.aborted).toBe(true);
    fake.searches[0]?.resolve(page(5));
    fake.searches[1]?.resolve(page(3));
    await settle();
    expect(games.results?.total).toBe(3);
  });

  it("fetches later windows by id and places them by position", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(200));
    await settle();
    games.requestWindows([0, 80, 150]);
    expect(fake.windows.map((w) => w.ids[0])).toEqual([73, 145]);
    const second = fake.windows[0];
    if (second === undefined) throw new Error("no window was requested");
    second.resolve(romsFor(second.ids.filter((id) => id !== 74)));
    await settle();
    expect(games.romAt(72)?.id).toBe(73);
    expect(games.romAt(73)).toBeNull();
    expect(games.romAt(74)?.id).toBe(75);
  });

  it("keeps no more than the window cap in flight", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(SEARCH2_STATE_SOURCE_WINDOW_SIZE * 10));
    await settle();
    games.requestWindows(
      Array.from(
        { length: 8 },
        (_, i) => (i + 1) * SEARCH2_STATE_SOURCE_WINDOW_SIZE,
      ),
    );
    expect(fake.windows).toHaveLength(SEARCH2_STATE_GAMES_WINDOWS_MAX);
    fake.windows[0]?.resolve([]);
    await settle();
    expect(fake.windows).toHaveLength(SEARCH2_STATE_GAMES_WINDOWS_MAX + 1);
  });

  it("asks again for a window that failed", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(200));
    await settle();
    games.requestWindows([80]);
    fake.windows[0]?.reject(new Error("offline"));
    await settle();
    expect(games.romWindows.windows.get(72)).toBe("failed");
    games.requestWindows([80]);
    expect(fake.windows).toHaveLength(2);
  });

  it("reports a failed search", async () => {
    games.startSearch({});
    fake.searches[0]?.reject(new Error("offline"));
    await settle();
    expect(games.gamesLoadingState).toBe("error");
    expect(games.gamesError).toBe("offline");
  });

  it("finds the active rom among the loaded ones", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(10));
    await settle();
    games.setActiveRom(4);
    expect(games.activeRom?.name).toBe("Game 4");
  });

  it("knows every result position before its window loads", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(200));
    await settle();
    expect(games.positionOf(1)).toBe(0);
    expect(games.positionOf(150)).toBe(149);
    expect(games.positionOf(999)).toBeNull();
    games.setActiveRom(150);
    expect(games.activeRom).toBeNull();
    games.requestWindows([149]);
    const window = fake.windows[0];
    if (window === undefined) throw new Error("no window was requested");
    window.resolve(romsFor(window.ids));
    await settle();
    expect(games.activeRom?.id).toBe(150);
  });

  it("places positions from windows when the result has no id index", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve({ ...page(3), rom_id_index: [] });
    await settle();
    expect(games.positionOf(2)).toBe(1);
  });

  it("keeps the last games while a new search loads", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(10));
    await settle();

    games.startSearch({});

    expect(games.results?.total).toBe(10);
    expect(games.romAt(0)?.id).toBe(1);
    expect(games.positionOf(1)).toBe(0);
  });

  it("replaces the last games when the new results land", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(10));
    await settle();
    games.startSearch({});

    fake.searches[1]?.resolve({
      total: 2,
      char_index: {},
      rom_id_index: [7, 1],
      items: romsFor([7, 1]),
    });
    await settle();

    expect(games.romAt(0)?.id).toBe(7);
    expect(games.romAt(2)).toBeNull();
    expect(games.positionOf(1)).toBe(1);
  });

  it("asks for no windows while a new search loads", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(200));
    await settle();
    games.startSearch({});

    games.requestWindows([80]);

    expect(fake.windows).toHaveLength(0);
  });

  it("clears the games when a search fails", async () => {
    games.startSearch({});
    fake.searches[0]?.resolve(page(10));
    await settle();
    games.startSearch({});

    fake.searches[1]?.reject(new Error("offline"));
    await settle();

    expect(games.results).toBeNull();
    expect(games.romAt(0)).toBeNull();
  });

  it("sets selection the same way however often it is asked", () => {
    games.setSelected(3, true);
    games.setSelected(3, true);
    expect(games.isSelected(3)).toBe(true);
    games.setSelected(3, false);
    games.setSelected(3, false);
    expect(games.isSelected(3)).toBe(false);
    games.setSelected(5, true);
    games.clearSelection();
    expect(games.selectedRomIds.size).toBe(0);
  });
});
