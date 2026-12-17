import { filterDrawerPanelActiveCount } from "@/components/Gallery/FilterDrawer.panel";
import type { SegmentedControlItem } from "@/lib";
import type {
  Search2AdvancedSearchGetters,
  Search2AdvancedSearchState,
  Search2QueryState,
  Search2Summary,
} from "@/views/Gallery/Search2/Search2.interface";
import { search2AdvancedSearchValue } from "@/views/Gallery/Search2/advanced-search/advanced-search";
import {
  SEARCH2_GAMES_DISPLAYS,
  SEARCH2_GAMES_DISPLAY_ORDER,
  type Search2GamesDisplay,
} from "@/views/Gallery/Search2/games/games";

export interface Search2QueryMessage {
  readonly key: string;
  readonly count?: number;
}

export type Search2QueryTranslate = (message: Search2QueryMessage) => string;

export const SEARCH2_QUERY_DISPLAY_LABELS: {
  readonly [Id in Search2GamesDisplay]: Search2QueryMessage["key"];
} = {
  tile: "gallery.view-tile",
  grid: "gallery.view-grid",
  table: "gallery.view-list",
};

export const SEARCH2_QUERY_MESSAGES = {
  search: { key: "common.search" },
  searchLabel: { key: "gallery.search-games" },
  filters: { key: "gallery.filters" },
  displays: { key: "common.type" },
  loading: { key: "common.loading-ellipsis" },
  failed: { key: "rom.search-failed" },
} as const satisfies Record<string, Search2QueryMessage>;

export type Search2QueryInput = Search2QueryState &
  Pick<Search2AdvancedSearchState, "advancedSearchDraftParams"> &
  Pick<Search2AdvancedSearchGetters, "advancedSearchStatus"> &
  Pick<Search2Summary, "gamesDisplay" | "gamesLoadingState" | "total">;

export interface Search2QueryFilter {
  readonly count: number;
  readonly badged: boolean;
  readonly pressed: boolean;
  readonly label: string;
}

export interface Search2QueryView {
  readonly text: string;
  readonly placeholder: string;
  readonly searchLabel: string;
  readonly filter: Search2QueryFilter;
  readonly display: Search2GamesDisplay;
  readonly displays: SegmentedControlItem<Search2GamesDisplay>[];
  readonly displaysLabel: string;
  readonly count: string;
}

export function search2QueryText(value: string | null | undefined): string {
  return value ?? "";
}

export function search2QueryFilterCount(
  draft: Search2AdvancedSearchState["advancedSearchDraftParams"],
): number {
  return filterDrawerPanelActiveCount(search2AdvancedSearchValue(draft));
}

export function search2QueryCountMessage({
  gamesLoadingState,
  total,
}: Pick<
  Search2QueryInput,
  "gamesLoadingState" | "total"
>): Search2QueryMessage {
  if (gamesLoadingState === "error") return SEARCH2_QUERY_MESSAGES.failed;
  if (gamesLoadingState === "success" && total !== null) {
    return { key: "collection.games-count", count: total };
  }
  return SEARCH2_QUERY_MESSAGES.loading;
}

export function search2QueryDisplays(
  translate: Search2QueryTranslate,
): SegmentedControlItem<Search2GamesDisplay>[] {
  return SEARCH2_GAMES_DISPLAY_ORDER.map((id) => {
    const label = translate({ key: SEARCH2_QUERY_DISPLAY_LABELS[id] });
    return {
      id,
      icon: SEARCH2_GAMES_DISPLAYS[id].icon,
      ariaLabel: label,
      title: label,
    };
  });
}

export function search2QueryView(
  input: Search2QueryInput,
  translate: Search2QueryTranslate,
): Search2QueryView {
  const count = search2QueryFilterCount(input.advancedSearchDraftParams);
  return {
    text: input.queryText,
    placeholder: `${translate(SEARCH2_QUERY_MESSAGES.search)}…`,
    searchLabel: translate(SEARCH2_QUERY_MESSAGES.searchLabel),
    filter: {
      count,
      badged: count > 0,
      pressed: input.advancedSearchStatus === "revealed",
      label: translate(SEARCH2_QUERY_MESSAGES.filters),
    },
    display: input.gamesDisplay,
    displays: search2QueryDisplays(translate),
    displaysLabel: translate(SEARCH2_QUERY_MESSAGES.displays),
    count: translate(search2QueryCountMessage(input)),
  };
}
