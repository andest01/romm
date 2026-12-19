import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";

export type Search2GamesKey =
  | "ArrowUp"
  | "ArrowDown"
  | "ArrowLeft"
  | "ArrowRight"
  | "PageUp"
  | "PageDown"
  | "Home"
  | "End";

export interface Search2GamesKeyLayout {
  readonly romCount: number;
  readonly perLine: number;
  readonly pageLines: number;
}

export interface Search2GamesKeyFrom {
  readonly position: Search2Position;
  readonly aim: number | null;
}

export type Search2GamesMove =
  | { readonly kind: "move"; readonly position: Search2Position }
  | { readonly kind: "stay" }
  | { readonly kind: "leave" };

interface Search2GamesCursor {
  readonly position: Search2Position;
  readonly line: number;
  readonly column: number;
  readonly aim: number;
  readonly lastLine: number;
  readonly layout: Search2GamesKeyLayout;
}

const SEARCH2_GAMES_AIMED_KEYS: ReadonlySet<Search2GamesKey> = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
]);

export function search2GamesAim(
  key: Search2GamesKey,
  { position, aim }: Search2GamesKeyFrom,
  perLine: number,
): number | null {
  if (!SEARCH2_GAMES_AIMED_KEYS.has(key)) return null;
  return aim ?? position % Math.max(1, perLine);
}

const STAY: Search2GamesMove = { kind: "stay" };
const LEAVE: Search2GamesMove = { kind: "leave" };

function moveTo(
  cursor: Search2GamesCursor,
  position: Search2Position,
): Search2GamesMove {
  return position === cursor.position ? STAY : { kind: "move", position };
}

function toLine(cursor: Search2GamesCursor, line: number): Search2GamesMove {
  const { perLine, romCount } = cursor.layout;
  const clamped = Math.min(Math.max(line, 0), cursor.lastLine);
  return moveTo(cursor, Math.min(clamped * perLine + cursor.aim, romCount - 1));
}

function pageLines(cursor: Search2GamesCursor): number {
  return Math.max(1, cursor.layout.pageLines);
}

const SEARCH2_GAMES_KEY_MOVES: {
  readonly [Key in Search2GamesKey]: (
    cursor: Search2GamesCursor,
  ) => Search2GamesMove;
} = {
  ArrowLeft: (cursor) =>
    cursor.column > 0 ? moveTo(cursor, cursor.position - 1) : LEAVE,
  ArrowRight: (cursor) =>
    cursor.column < cursor.layout.perLine - 1 &&
    cursor.position < cursor.layout.romCount - 1
      ? moveTo(cursor, cursor.position + 1)
      : LEAVE,
  ArrowUp: (cursor) =>
    cursor.line > 0 ? toLine(cursor, cursor.line - 1) : LEAVE,
  ArrowDown: (cursor) =>
    cursor.line < cursor.lastLine ? toLine(cursor, cursor.line + 1) : LEAVE,
  PageUp: (cursor) => toLine(cursor, cursor.line - pageLines(cursor)),
  PageDown: (cursor) => toLine(cursor, cursor.line + pageLines(cursor)),
  Home: (cursor) => moveTo(cursor, 0),
  End: (cursor) => moveTo(cursor, cursor.layout.romCount - 1),
};

export function isSearch2GamesKey(key: string): key is Search2GamesKey {
  return Object.hasOwn(SEARCH2_GAMES_KEY_MOVES, key);
}

export function search2GamesMove(
  { position, aim }: Search2GamesKeyFrom,
  key: Search2GamesKey,
  layout: Search2GamesKeyLayout,
): Search2GamesMove {
  if (layout.romCount === 0) return LEAVE;
  const perLine = Math.max(1, layout.perLine);
  const at = Math.min(Math.max(position, 0), layout.romCount - 1);
  return SEARCH2_GAMES_KEY_MOVES[key]({
    position: at,
    line: Math.floor(at / perLine),
    column: at % perLine,
    aim: Math.min(aim ?? at % perLine, perLine - 1),
    lastLine: Math.floor((layout.romCount - 1) / perLine),
    layout: { ...layout, perLine },
  });
}
