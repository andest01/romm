import { describe, expect, it } from "vitest";
import {
  search2GamesContainerPositions,
  search2GamesContainerRenderedPositions,
} from "@/views/Gallery/Search2/games/games.container";

describe("search2GamesContainerPositions", () => {
  it("lists every position up to the total", () => {
    expect(search2GamesContainerPositions(3)).toEqual([0, 1, 2]);
    expect(search2GamesContainerPositions(0)).toEqual([]);
  });
});

describe("search2GamesContainerRenderedPositions", () => {
  it("lists every rendered position, the inclusive last one too", () => {
    const rendered = { first: 5, last: 8 };

    const positions = search2GamesContainerRenderedPositions(rendered, 100);

    expect(positions).toEqual([5, 6, 7, 8]);
  });

  it("stops at the last rom when the search has shrunk", () => {
    const rendered = { first: 0, last: 9 };
    const romCount = 3;

    const positions = search2GamesContainerRenderedPositions(
      rendered,
      romCount,
    );

    expect(positions).toEqual([0, 1, 2]);
  });

  it("asks for nothing when nothing is rendered", () => {
    const nothingRendered = { first: 0, last: -1 };

    const positions = search2GamesContainerRenderedPositions(
      nothingRendered,
      10,
    );

    expect(positions).toEqual([]);
  });
});
