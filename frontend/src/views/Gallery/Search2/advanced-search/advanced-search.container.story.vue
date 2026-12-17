<script setup lang="ts">
import { watch } from "vue";
import storePlatforms from "@/stores/platforms";
import {
  SEARCH2_FIXTURES_PLATFORM_MODELS,
  search2FixturesSource,
} from "@/views/Gallery/Search2/Search2.fixtures";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import Search2AdvancedSearchContainer from "@/views/Gallery/Search2/advanced-search/advanced-search.container.vue";
import { useSearch2ContainerSearch } from "@/views/Gallery/Search2/search2.container";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";

const props = defineProps<{ delayMs: number; count: number }>();

const search2 = useSearch2State();
const games = useSearch2StateGames();
storePlatforms().set([...SEARCH2_FIXTURES_PLATFORM_MODELS]);

watch(
  () => [props.delayMs, props.count] as const,
  ([delayMs, count]) => {
    games.setSource(search2FixturesSource(delayMs, count));
    search2.advancedSearch.setAdvancedSearchDraftParams({});
  },
  { immediate: true },
);

useSearch2ContainerSearch(search2);
</script>

<template>
  <div class="advanced-search-story">
    <Search2AdvancedSearchContainer class="advanced-search-story__panel" />
    <p class="advanced-search-story__total" aria-live="polite">
      {{ search2.summary.total ?? "…" }} games match
    </p>
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/advanced-search/advanced-search.container.story.css"
></style>
