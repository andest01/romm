<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useGridNav } from "@/composables/useGridNav";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import {
  SEARCH2_GAMES_CELL_SELECTOR,
  type Search2GamesDisplayHandle,
  type Search2GamesDisplayProps,
} from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_CONTAINER_DISPLAYS,
  search2GamesContainerPositions,
  useSearch2GamesContainerRenderedWindows,
  useSearch2GamesContainerRevealEdge,
} from "@/views/Gallery/Search2/games/games.container";
import Search2Games from "@/views/Gallery/Search2/games/games.vue";
import { search2StateGamesWindowsTotal } from "@/views/Gallery/Search2/state/state.games.windows";

defineOptions({ inheritAttrs: false });

const search2 = useSearch2State();
const root = useTemplateRef<HTMLElement>("root");
const displays = SEARCH2_GAMES_CONTAINER_DISPLAYS;

const romCount = computed(() =>
  search2StateGamesWindowsTotal(search2.games.results),
);

const positions = computed(() =>
  search2GamesContainerPositions(romCount.value),
);

const listing = computed<Search2GamesDisplayProps>(() => ({
  positions: positions.value,
  romAt: search2.games.romAt,
  activeRomId: search2.games.activeRomId,
  selectedRomIds: search2.games.selectedRomIds,
}));

const onRendered = useSearch2GamesContainerRenderedWindows(
  search2.games,
  () => romCount.value,
);

const games = useTemplateRef<Search2GamesDisplayHandle>("games");

const revealEdge = useSearch2GamesContainerRevealEdge(
  games,
  () => romCount.value,
);

useGridNav(root, {
  cellSelector: SEARCH2_GAMES_CELL_SELECTOR,
  roving: true,
  autofocus: false,
  revealEdge,
});
</script>

<template>
  <div ref="root" v-bind="$attrs" class="search2-games-container">
    <Search2Games
      ref="games"
      :display="search2.games.gamesDisplay"
      :displays="displays"
      :listing="listing"
      @open="search2.openGame"
      @rendered="onRendered"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/games.container.css"></style>
