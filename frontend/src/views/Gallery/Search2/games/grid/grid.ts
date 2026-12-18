import { fontSize, lineHeight, space } from "@/tokens";
import type { Search2GamesColumnsLayout } from "@/views/Gallery/Search2/games/games";

const px = (value: string) => Number.parseFloat(value);

export const SEARCH2_GAMES_GRID_LAYOUT: Search2GamesColumnsLayout = {
  cardWidth: 140,
  gap: px(space[2]),
};

export const SEARCH2_GAMES_GRID_COVER_ASPECT = 3 / 4;

export const SEARCH2_GAMES_GRID_CARD_PADDING = px(space[2]);

export const SEARCH2_GAMES_GRID_TITLE_LINE_HEIGHT = 1.25;

export const SEARCH2_GAMES_GRID_TEXT_HEIGHT =
  2 * px(space[1]) +
  2 * px(fontSize.sm) * SEARCH2_GAMES_GRID_TITLE_LINE_HEIGHT +
  px(fontSize.xs) * Number(lineHeight.normal);

export function search2GamesGridLineHeight(
  usableWidth: number,
  columns: number,
): number {
  const { gap } = SEARCH2_GAMES_GRID_LAYOUT;
  const cellWidth = Math.max(0, (usableWidth - gap * (columns - 1)) / columns);
  const coverWidth = Math.max(
    0,
    cellWidth - 2 * SEARCH2_GAMES_GRID_CARD_PADDING,
  );
  return Math.ceil(
    2 * SEARCH2_GAMES_GRID_CARD_PADDING +
      coverWidth / SEARCH2_GAMES_GRID_COVER_ASPECT +
      SEARCH2_GAMES_GRID_TEXT_HEIGHT,
  );
}
