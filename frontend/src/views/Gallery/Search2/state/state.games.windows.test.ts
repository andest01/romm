import { describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import type { Search2WindowStatus } from "@/views/Gallery/Search2/Search2.interface";
import {
  SEARCH2_STATE_GAMES_WINDOWS_MAX,
  search2StateGamesWindowsIds,
  search2StateGamesWindowsOffset,
  search2StateGamesWindowsPending,
  search2StateGamesWindowsPlace,
  search2StateGamesWindowsRoom,
  search2StateGamesWindowsTotal,
  search2StateGamesWindowsWanted,
} from "@/views/Gallery/Search2/state/state.games.windows";
import { SEARCH2_STATE_SOURCE_WINDOW_SIZE as SIZE } from "@/views/Gallery/Search2/state/state.source";

const statuses = (entries: [number, Search2WindowStatus][]) => new Map(entries);

describe("search2StateGamesWindowsTotal", () => {
  it("is zero without results", () => {
    expect(search2StateGamesWindowsTotal(null)).toBe(0);
  });

  it("prefers the reported total", () => {
    expect(
      search2StateGamesWindowsTotal({
        epoch: 1,
        params: {},
        total: 40,
        char_index: {},
        rom_id_index: [1, 2],
      }),
    ).toBe(40);
  });
});

describe("search2StateGamesWindowsOffset", () => {
  it.each([
    [0, 0],
    [SIZE - 1, 0],
    [SIZE, SIZE],
    [SIZE * 2 + 3, SIZE * 2],
  ])("puts position %i in the window at %i", (position, offset) => {
    expect(search2StateGamesWindowsOffset(position)).toBe(offset);
  });
});

describe("search2StateGamesWindowsPending and Room", () => {
  it("counts pending windows and the room left", () => {
    const windows = statuses([
      [0, "loaded"],
      [SIZE, "pending"],
      [SIZE * 2, "failed"],
    ]);
    expect(search2StateGamesWindowsPending(windows)).toBe(1);
    expect(search2StateGamesWindowsRoom(windows)).toBe(
      SEARCH2_STATE_GAMES_WINDOWS_MAX - 1,
    );
  });

  it("never reports negative room", () => {
    const windows = statuses(
      Array.from(
        { length: SEARCH2_STATE_GAMES_WINDOWS_MAX + 2 },
        (_, i): [number, Search2WindowStatus] => [i * SIZE, "pending"],
      ),
    );
    expect(search2StateGamesWindowsRoom(windows)).toBe(0);
  });
});

describe("search2StateGamesWindowsWanted", () => {
  it("keeps one offset per window, in first-seen order", () => {
    expect(
      search2StateGamesWindowsWanted(
        [SIZE + 1, 0, SIZE, 1],
        SIZE * 4,
        new Map(),
      ),
    ).toEqual([SIZE, 0]);
  });

  it("drops positions outside the results", () => {
    expect(
      search2StateGamesWindowsWanted([-1, SIZE * 2], SIZE * 2, new Map()),
    ).toEqual([]);
  });

  it("skips pending and loaded windows but retries failed ones", () => {
    const windows = statuses([
      [0, "loaded"],
      [SIZE, "pending"],
      [SIZE * 2, "failed"],
    ]);
    expect(
      search2StateGamesWindowsWanted([0, SIZE, SIZE * 2], SIZE * 3, windows),
    ).toEqual([SIZE * 2]);
  });
});

describe("search2StateGamesWindowsIds", () => {
  it("slices one window of ids", () => {
    const index = Array.from({ length: SIZE + 2 }, (_, i) => i + 1);
    expect(search2StateGamesWindowsIds(index, SIZE)).toEqual([
      SIZE + 1,
      SIZE + 2,
    ]);
  });
});

describe("search2StateGamesWindowsPlace", () => {
  it("places roms in arrival order without an index", () => {
    const roms = [search2FixturesRom(7), search2FixturesRom(9)];
    expect(search2StateGamesWindowsPlace([], 4, roms)).toEqual([
      [4, roms[0]],
      [5, roms[1]],
    ]);
  });

  it("places roms by the index and skips missing ones", () => {
    const seven = search2FixturesRom(7);
    const nine = search2FixturesRom(9);
    expect(search2StateGamesWindowsPlace([9, 8, 7], 0, [seven, nine])).toEqual([
      [0, nine],
      [2, seven],
    ]);
  });
});
