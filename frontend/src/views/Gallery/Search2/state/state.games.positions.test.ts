import { describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  search2StateGamesPositionsIndex,
  search2StateGamesPositionsMissing,
  search2StateGamesPositionsRom,
} from "@/views/Gallery/Search2/state/state.games.positions";

describe("search2StateGamesPositionsIndex", () => {
  it("maps each id to its position in the result", () => {
    const positions = search2StateGamesPositionsIndex([812, 77, 4031]);
    expect(positions.size).toBe(3);
    expect(positions.get(812)).toBe(0);
    expect(positions.get(77)).toBe(1);
    expect(positions.get(4031)).toBe(2);
  });

  it("keeps the first position of a repeated id", () => {
    expect(search2StateGamesPositionsIndex([5, 6, 5]).get(5)).toBe(0);
  });

  it("is empty for an empty index", () => {
    expect(search2StateGamesPositionsIndex([]).size).toBe(0);
  });
});

describe("search2StateGamesPositionsMissing", () => {
  const a = search2FixturesRom(1);
  const b = search2FixturesRom(2);

  it("returns only placed roms the index lacks", () => {
    const positions = new Map([[1, 0]]);
    expect(
      search2StateGamesPositionsMissing(positions, [
        [0, a],
        [1, b],
      ]),
    ).toEqual([[1, b]]);
  });

  it("returns nothing when the index covers every rom", () => {
    const positions = search2StateGamesPositionsIndex([1, 2]);
    expect(
      search2StateGamesPositionsMissing(positions, [
        [0, a],
        [1, b],
      ]),
    ).toEqual([]);
  });

  it("keeps the first placement of a rom placed twice", () => {
    expect(
      search2StateGamesPositionsMissing(new Map(), [
        [3, a],
        [4, a],
      ]),
    ).toEqual([[3, a]]);
  });
});

describe("search2StateGamesPositionsRom", () => {
  const rom = search2FixturesRom(77);
  const byPosition = new Map([[1, rom]]);
  const positions = search2StateGamesPositionsIndex([812, 77, 4031]);

  it("finds a loaded rom by id", () => {
    expect(search2StateGamesPositionsRom(byPosition, positions, 77)).toBe(rom);
  });

  it("is null for no id, an id outside the result, or an unloaded position", () => {
    expect(
      search2StateGamesPositionsRom(byPosition, positions, null),
    ).toBeNull();
    expect(search2StateGamesPositionsRom(byPosition, positions, 9)).toBeNull();
    expect(
      search2StateGamesPositionsRom(byPosition, positions, 4031),
    ).toBeNull();
  });
});
