import type { ShallowRef } from "vue";
import type { ScrollToIndexOptions } from "@/lib/structural/RVirtualScroller";
import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";
import {
  type Search2GamesSectionLayout,
  search2GamesItemOf,
} from "@/views/Gallery/Search2/games/games.sections";

export interface Search2GamesDisplayHandle {
  reveal(position: Search2Position): void;
  perLine(): number;
  showSection(section: number, options: ScrollToIndexOptions): void;
}

interface Search2GamesScroller {
  scrollToIndex(index: number, options?: ScrollToIndexOptions): void;
}

export const SEARCH2_GAMES_REVEAL: Readonly<ScrollToIndexOptions> = {
  block: "center",
  behavior: "instant",
  glideMs: 0,
};

export function search2GamesScrollerHandle(
  scroller: Readonly<ShallowRef<Search2GamesScroller | null>>,
  perLine: () => number,
  sectionLayout: () => Search2GamesSectionLayout | undefined = () => undefined,
): Search2GamesDisplayHandle {
  return {
    reveal: (position) => {
      const layout = sectionLayout();
      scroller.value?.scrollToIndex(
        layout ? search2GamesItemOf(layout, position) : position,
        SEARCH2_GAMES_REVEAL,
      );
    },
    perLine,
    showSection: (section, options) => {
      const head = sectionLayout()?.sections[section];
      if (head) scroller.value?.scrollToIndex(head.start, options);
    },
  };
}

export function search2GamesDisplayHandle(
  display: Readonly<ShallowRef<Search2GamesDisplayHandle | null>>,
): Search2GamesDisplayHandle {
  return {
    reveal: (position) => display.value?.reveal(position),
    perLine: () => display.value?.perLine() ?? 1,
    showSection: (section, options) =>
      display.value?.showSection(section, options),
  };
}
