import { type ComputedRef, computed } from "vue";
import { useI18n } from "vue-i18n";
import type { Search2GamesDisplay } from "@/views/Gallery/Search2/games/games";
import {
  type Search2QueryTranslate,
  type Search2QueryView,
  search2QueryText,
  search2QueryView,
} from "@/views/Gallery/Search2/query/query";
import {
  type Search2ContainerState,
  search2ContainerToggled,
} from "@/views/Gallery/Search2/search2.container";

export interface Search2QueryContainerHandlers {
  text(value: string | null | undefined): void;
  filters(): void;
  display(display: Search2GamesDisplay): void;
}

export function search2QueryContainerHandlers(
  search2: Search2ContainerState,
): Search2QueryContainerHandlers {
  return {
    text: (value) => search2.query.setQueryText(search2QueryText(value)),
    filters: () =>
      search2.advancedSearch.setAdvancedSearchChoice(
        search2ContainerToggled(search2.advancedSearch.advancedSearchStatus),
      ),
    display: (display) => search2.games.setGamesDisplay(display),
  };
}

export function useSearch2QueryContainerView(
  search2: Search2ContainerState,
): ComputedRef<Search2QueryView> {
  const { t } = useI18n();
  const translate: Search2QueryTranslate = ({ key, count }) =>
    count === undefined ? t(key) : t(key, count, { named: { n: count } });
  return computed(() =>
    search2QueryView(
      {
        queryText: search2.query.queryText,
        advancedSearchDraftParams:
          search2.advancedSearch.advancedSearchDraftParams,
        advancedSearchStatus: search2.advancedSearch.advancedSearchStatus,
        gamesDisplay: search2.summary.gamesDisplay,
        gamesLoadingState: search2.summary.gamesLoadingState,
        total: search2.summary.total,
      },
      translate,
    ),
  );
}
