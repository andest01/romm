<script setup lang="ts">
import { watch } from "vue";
import { search2FixturesSource } from "@/views/Gallery/Search2/Search2.fixtures";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import type { Search2GamesDisplay } from "@/views/Gallery/Search2/games/games";
import Search2QueryContainer from "@/views/Gallery/Search2/query/query.container.vue";
import { useSearch2ContainerSearch } from "@/views/Gallery/Search2/search2.container";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";

const props = defineProps<{
  delayMs: number;
  count: number;
  gamesDisplay: Search2GamesDisplay;
}>();

const search2 = useSearch2State();
const games = useSearch2StateGames();

watch(
  () => [props.delayMs, props.count] as const,
  ([delayMs, count]) => {
    games.setSource(search2FixturesSource(delayMs, count));
    search2.query.setQueryText("");
    search2.advancedSearch.setAdvancedSearchDraftParams({});
  },
  { immediate: true },
);

watch(
  () => props.gamesDisplay,
  (display) => games.setGamesDisplay(display),
  { immediate: true },
);

useSearch2ContainerSearch(search2);
</script>

<template>
  <div class="query-story">
    <Search2QueryContainer />
    <dl class="query-story__store">
      <dt>queryText</dt>
      <dd data-testid="query-story-text">{{ search2.query.queryText }}</dd>
      <dt>gamesDisplay</dt>
      <dd data-testid="query-story-display">
        {{ search2.games.gamesDisplay }}
      </dd>
      <dt>advancedSearchStatus</dt>
      <dd data-testid="query-story-advanced">
        {{ search2.advancedSearch.advancedSearchStatus }}
      </dd>
    </dl>
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/query/query.container.story.css"
></style>
