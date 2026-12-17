<script setup lang="ts">
import type { Search2LayoutProps } from "@/views/Gallery/Search2/Search2.layout";
import Search2Layout from "@/views/Gallery/Search2/Search2.layout.vue";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import {
  search2ContainerToggled,
  useSearch2ContainerSearch,
} from "@/views/Gallery/Search2/search2.container";

export type Search2ContainerProps = Pick<
  Search2LayoutProps,
  "query" | "advancedSearch" | "games" | "details"
>;

const props = defineProps<Search2ContainerProps>();

defineOptions({ inheritAttrs: false });

const search2 = useSearch2State();
const opposite = search2ContainerToggled;

useSearch2ContainerSearch(search2);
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
    :advanced-search-focus="search2.advancedSearch.advancedSearchFocus"
    :details-status="search2.details.detailsStatus"
    :details-focus="search2.details.detailsFocus"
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
    @select-detail="search2.details.selectDetail($event)"
  />
</template>
