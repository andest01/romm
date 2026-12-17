import { describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  search2GamesContainerPositions,
  search2GamesContainerRoms,
} from "@/views/Gallery/Search2/games/games.container";

describe("search2GamesContainerPositions", () => {
  it("lists every position up to the total", () => {
    expect(search2GamesContainerPositions(3)).toEqual([0, 1, 2]);
    expect(search2GamesContainerPositions(0)).toEqual([]);
  });
});

describe("search2GamesContainerRoms", () => {
  it("keeps loaded roms in position order and skips the gaps", () => {
    const loaded = new Map([
      [0, search2FixturesRom(10)],
      [2, search2FixturesRom(30)],
    ]);
    const roms = search2GamesContainerRoms(4, (p) => loaded.get(p) ?? null);
    expect(roms.map((rom) => rom.id)).toEqual([10, 30]);
  });
});
