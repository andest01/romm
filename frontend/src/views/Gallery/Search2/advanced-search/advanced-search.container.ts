import { watchDebounced } from "@vueuse/core";
import type { FilterDrawerPanelBoolId } from "@/components/Gallery/FilterDrawer.panel";
import type {
  FilterLogicOperator,
  FilterType,
  PlatformFilterLogic,
} from "@/stores/galleryFilter";
import type { Search2Params } from "@/views/Gallery/Search2/Search2.interface";
import {
  search2AdvancedSearchCleared,
  search2AdvancedSearchWithBool,
  search2AdvancedSearchWithLength,
  search2AdvancedSearchWithLogic,
  search2AdvancedSearchWithPlatformIds,
  search2AdvancedSearchWithPlatformsLogic,
  search2AdvancedSearchWithSelected,
} from "@/views/Gallery/Search2/advanced-search/advanced-search";
import {
  SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS,
  type Search2ContainerState,
  search2ContainerSearchTerm,
} from "@/views/Gallery/Search2/search2.container";

export function search2AdvancedSearchContainerScope(
  queryText: string,
  draft: Search2Params,
): Search2Params {
  return {
    searchTerm: search2ContainerSearchTerm(queryText),
    platformIds: draft.platformIds ?? null,
    platformsLogic: draft.platformsLogic ?? null,
  };
}

export function search2AdvancedSearchContainerSameScope(
  a: Search2Params,
  b: Search2Params,
): boolean {
  const aIds = a.platformIds ?? [];
  const bIds = b.platformIds ?? [];
  return (
    a.searchTerm === b.searchTerm &&
    a.platformsLogic === b.platformsLogic &&
    aIds.length === bIds.length &&
    aIds.every((id, index) => id === bIds[index])
  );
}

export function useSearch2AdvancedSearchContainerFilterValues(
  search2: Search2ContainerState,
): void {
  watchDebounced(
    () =>
      search2AdvancedSearchContainerScope(
        search2.query.queryText,
        search2.advancedSearch.advancedSearchDraftParams,
      ),
    (scope, previous) => {
      if (previous && search2AdvancedSearchContainerSameScope(scope, previous))
        return;
      void search2.advancedSearch.fetchAdvancedSearchFilterValues(
        search2.games.source,
        scope,
      );
    },
    { debounce: SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS, immediate: true },
  );
}

export interface Search2AdvancedSearchContainerHandlers {
  bool(id: FilterDrawerPanelBoolId, value: boolean | null): void;
  platformIds(ids: number[]): void;
  platformsLogic(logic: PlatformFilterLogic): void;
  selected(id: FilterType, values: string[]): void;
  logic(id: FilterType, logic: FilterLogicOperator): void;
  length(min: number | null, max: number | null): void;
  reset(): void;
}

export function search2AdvancedSearchContainerHandlers(
  search2: Search2ContainerState,
): Search2AdvancedSearchContainerHandlers {
  const advanced = search2.advancedSearch;
  const update = (next: (draft: Search2Params) => Search2Params) =>
    advanced.setAdvancedSearchDraftParams(
      next(advanced.advancedSearchDraftParams),
    );
  return {
    bool: (id, value) =>
      update((d) => search2AdvancedSearchWithBool(d, id, value)),
    platformIds: (ids) =>
      update((d) => search2AdvancedSearchWithPlatformIds(d, ids)),
    platformsLogic: (logic) =>
      update((d) => search2AdvancedSearchWithPlatformsLogic(d, logic)),
    selected: (id, values) =>
      update((d) => search2AdvancedSearchWithSelected(d, id, values)),
    logic: (id, logic) =>
      update((d) => search2AdvancedSearchWithLogic(d, id, logic)),
    length: (min, max) =>
      update((d) => search2AdvancedSearchWithLength(d, min, max)),
    reset: () => update(search2AdvancedSearchCleared),
  };
}
