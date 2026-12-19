import type {
  ItemRange,
  ScrollSection,
} from "@/lib/structural/RVirtualScroller";
import type {
  Search2Position,
  Search2ResultSet,
} from "@/views/Gallery/Search2/Search2.interface";

export type Search2GamesItem = number;

export interface Search2GamesSection extends ScrollSection {
  readonly index: number;
  readonly label: string;
  readonly first: Search2Position;
  readonly size: number;
}

export interface Search2GamesSectionLayout {
  readonly items: readonly Search2GamesItem[];
  readonly sections: readonly Search2GamesSection[];
}

export const SEARCH2_GAMES_SECTION_HEAD_HEIGHT = 40;

const SEARCH2_GAMES_NO_GAMES: Readonly<ItemRange> = { first: 0, last: -1 };

export function search2GamesIsHead(item: unknown): boolean {
  return typeof item === "number" && item < 0;
}

export function search2GamesHeadSection(item: Search2GamesItem): number {
  return -item - 1;
}

function search2GamesRun(from: number, to: number): Search2Position[] {
  return Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
}

function search2GamesSectionStarts(
  charIndex: Search2ResultSet["char_index"] | null | undefined,
  romCount: number,
): (readonly [Search2Position, string])[] {
  return [
    ...new Map(
      Object.entries(charIndex ?? {})
        .filter(([, first]) => first >= 0 && first < romCount)
        .sort(([, a], [, b]) => a - b)
        .map(([label, first]) => [first, label] as const),
    ),
  ];
}

export function search2GamesSectionLayout(
  charIndex: Search2ResultSet["char_index"] | null | undefined,
  romCount: number,
): Search2GamesSectionLayout {
  const starts = search2GamesSectionStarts(charIndex, romCount);
  const sections = starts.map(([first, label], index) => ({
    start: first + index,
    index,
    label,
    first,
    size: (starts[index + 1]?.[0] ?? romCount) - first,
  }));
  const items = [
    ...search2GamesRun(0, starts[0]?.[0] ?? romCount),
    ...sections.flatMap(({ first, size }, index) => [
      -(index + 1),
      ...search2GamesRun(first, first + size),
    ]),
  ];
  return { items, sections };
}

interface Search2GamesSearchBounds {
  readonly lo: number;
  readonly hi: number;
}

function search2GamesSectionsUpTo(
  sections: readonly Search2GamesSection[],
  position: Search2Position,
  { lo, hi }: Search2GamesSearchBounds = { lo: 0, hi: sections.length },
): number {
  if (lo >= hi) return lo;
  const mid = (lo + hi) >> 1;
  const section = sections[mid];
  return section !== undefined && section.first <= position
    ? search2GamesSectionsUpTo(sections, position, { lo: mid + 1, hi })
    : search2GamesSectionsUpTo(sections, position, { lo, hi: mid });
}

export function search2GamesItemOf(
  layout: Search2GamesSectionLayout,
  position: Search2Position,
): Search2GamesItem {
  return position + search2GamesSectionsUpTo(layout.sections, position);
}

export function search2GamesSectionAt(
  layout: Search2GamesSectionLayout,
  position: Search2Position,
): number {
  return search2GamesSectionsUpTo(layout.sections, position) - 1;
}

export function search2GamesPositionRange(
  layout: Search2GamesSectionLayout,
  range: ItemRange,
): ItemRange {
  const games = layout.items
    .slice(Math.max(0, range.first), range.last + 1)
    .filter((item) => !search2GamesIsHead(item));
  const first = games[0];
  const last = games.at(-1);
  return first === undefined || last === undefined
    ? SEARCH2_GAMES_NO_GAMES
    : { first, last };
}
