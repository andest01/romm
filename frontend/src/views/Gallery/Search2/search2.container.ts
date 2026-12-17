import { watchDebounced } from "@vueuse/core";
import type { Search2LayoutStatus } from "@/views/Gallery/Search2/Search2.layout";
import type { useSearch2State } from "@/views/Gallery/Search2/Search2.state";

export const SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS = 200;

export type Search2ContainerState = ReturnType<typeof useSearch2State>;

export function search2ContainerSearchTerm(queryText: string): string | null {
  const term = queryText.trim();
  return term === "" ? null : term;
}

export function search2ContainerToggled(
  status: Search2LayoutStatus,
): Search2LayoutStatus {
  return status === "revealed" ? "hidden" : "revealed";
}

export function useSearch2ContainerSearch(
  search2: Search2ContainerState,
): void {
  watchDebounced(
    () =>
      [
        search2.query.queryText,
        search2.advancedSearch.advancedSearchDraftParams,
      ] as const,
    ([queryText, draftParams]) => {
      search2.games.startSearch({
        ...draftParams,
        searchTerm: search2ContainerSearchTerm(queryText),
      });
    },
    { debounce: SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS, immediate: true },
  );
}
