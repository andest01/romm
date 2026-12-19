import { computed, type ComputedRef } from "vue";
import type {
  ItemRange,
  ItemSize,
  ScrollSection,
} from "@/lib/structural/RVirtualScroller";
import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2GamesDisplayProps } from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_SECTION_HEAD_HEIGHT,
  type Search2GamesItem,
  type Search2GamesSection,
  search2GamesHeadSection,
  search2GamesIsHead,
  search2GamesPositionRange,
} from "@/views/Gallery/Search2/games/games.sections";

export interface Search2GamesDisplaySections {
  readonly items: ComputedRef<readonly Search2GamesItem[]>;
  readonly scrollSections: ComputedRef<readonly ScrollSection[] | undefined>;
  readonly itemHeight: ComputedRef<ItemSize>;
  readonly sectionAttrs: ComputedRef<{ "data-sections"?: "" }>;
  readonly positionsOf: (range: ItemRange) => ItemRange;
  readonly headOf: (item: unknown) => Search2GamesSection | null;
  readonly positionOf: (item: unknown) => Search2Position;
}

export function useSearch2GamesDisplaySections(
  props: Readonly<Search2GamesDisplayProps>,
  lineHeight: () => number,
): Search2GamesDisplaySections {
  return {
    items: computed(() => props.sectionLayout?.items ?? props.positions),
    scrollSections: computed(() => props.sectionLayout?.sections),
    sectionAttrs: computed(() =>
      props.sectionLayout ? { "data-sections": "" } : {},
    ),
    itemHeight: computed<ItemSize>(() => {
      const height = lineHeight();
      return props.sectionLayout
        ? (item) =>
            search2GamesIsHead(item)
              ? SEARCH2_GAMES_SECTION_HEAD_HEIGHT
              : height
        : height;
    }),
    positionsOf: (range) =>
      props.sectionLayout
        ? search2GamesPositionRange(props.sectionLayout, range)
        : range,
    headOf: (item) =>
      typeof item === "number" && search2GamesIsHead(item)
        ? (props.sectionLayout?.sections[search2GamesHeadSection(item)] ?? null)
        : null,
    positionOf: (item) => (typeof item === "number" ? item : -1),
  };
}
