<script setup lang="ts">
import { watchDebounced } from "@vueuse/core";
import type {
  Search2LayoutProps,
  Search2LayoutStatus,
} from "@/views/Gallery/Search2/Search2.layout";
import Search2Layout from "@/views/Gallery/Search2/Search2.layout.vue";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";

export type Search2ContainerProps = Pick<
  Search2LayoutProps,
  "query" | "advancedSearch" | "games" | "details"
>;

defineOptions({ inheritAttrs: false });

const props = defineProps<Search2ContainerProps>();

const SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS = 200;

const search2 = useSearch2State();

const opposite = (status: Search2LayoutStatus): Search2LayoutStatus =>
  status === "revealed" ? "hidden" : "revealed";

watchDebounced(
  () =>
    [
      search2.query.queryText,
      search2.advancedSearch.advancedSearchDraftParams,
    ] as const,
  ([queryText, draftParams]) => {
    search2.games.startSearch({
      ...draftParams,
      searchTerm: queryText.trim() || null,
    });
  },
  { debounce: SEARCH2_CONTAINER_SEARCH_DEBOUNCE_MS, immediate: true },
);
</script>

<template>
  <Search2Layout
    v-bind="$attrs"
    :query="props.query"
    :advanced-search="props.advancedSearch"
    :games="props.games"
    :details="props.details"
    :selected-detail="search2.details.selectedDetail"
    :advanced-search-status="search2.advancedSearch.advancedSearchStatus"
    :details-status="search2.details.detailsStatus"
    :query-text="search2.query.queryText"
    @clear-query="search2.query.clearQuery()"
    @toggle-advanced-search="
      search2.advancedSearch.setAdvancedSearchChoice(
        opposite(search2.advancedSearch.advancedSearchStatus),
      )
    "
    @close-advanced-search="
      search2.advancedSearch.setAdvancedSearchChoice('hidden')
    "
    @toggle-details="
      search2.details.setDetailsStatus(opposite(search2.details.detailsStatus))
    "
    @close-details="search2.details.setDetailsStatus('hidden')"
  />
</template>
