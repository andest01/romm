import { describe, expect, it } from "vitest";
import {
  SEARCH2_GAMES_GRID_CARD_PADDING,
  SEARCH2_GAMES_GRID_COVER_ASPECT,
  SEARCH2_GAMES_GRID_LAYOUT,
  SEARCH2_GAMES_GRID_TEXT_HEIGHT,
  search2GamesGridLineHeight,
} from "./grid";

describe("search2GamesGridLineHeight", () => {
  it("fits a cover at the cell's width above the text", () => {
    const columns = 4;
    const coverWidth = 120;
    const cellWidth = coverWidth + 2 * SEARCH2_GAMES_GRID_CARD_PADDING;
    const usableWidth =
      columns * cellWidth + (columns - 1) * SEARCH2_GAMES_GRID_LAYOUT.gap;

    const lineHeight = search2GamesGridLineHeight(usableWidth, columns);

    expect(lineHeight).toBe(
      Math.ceil(
        2 * SEARCH2_GAMES_GRID_CARD_PADDING +
          coverWidth / SEARCH2_GAMES_GRID_COVER_ASPECT +
          SEARCH2_GAMES_GRID_TEXT_HEIGHT,
      ),
    );
  });

  it("grows with the width it has", () => {
    const narrow = search2GamesGridLineHeight(600, 4);

    const wide = search2GamesGridLineHeight(800, 4);

    expect(wide).toBeGreaterThan(narrow);
  });

  it("keeps the padding and text when there is no width to measure yet", () => {
    const lineHeight = search2GamesGridLineHeight(0, 1);

    expect(lineHeight).toBe(
      Math.ceil(
        2 * SEARCH2_GAMES_GRID_CARD_PADDING + SEARCH2_GAMES_GRID_TEXT_HEIGHT,
      ),
    );
  });
});
