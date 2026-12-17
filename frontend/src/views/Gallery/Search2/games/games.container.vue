<script setup lang="ts">
import { computed, useTemplateRef, watch } from "vue";
import { useGridNav } from "@/composables/useGridNav";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import type { Search2GamesDisplayProps } from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_CONTAINER_DISPLAYS,
  search2GamesContainerPositions,
  search2GamesContainerRoms,
} from "@/views/Gallery/Search2/games/games.container";
import Search2Games from "@/views/Gallery/Search2/games/games.vue";
import { search2StateGamesWindowsTotal } from "@/views/Gallery/Search2/state/state.games.windows";

defineOptions({ inheritAttrs: false });

const search2 = useSearch2State();
const root = useTemplateRef<HTMLElement>("root");
const displays = SEARCH2_GAMES_CONTAINER_DISPLAYS;

const total = computed(() =>
  search2StateGamesWindowsTotal(search2.games.results),
);

const listing = computed<Search2GamesDisplayProps>(() => ({
  roms: search2GamesContainerRoms(total.value, search2.games.romAt),
  activeRomId: search2.games.activeRomId,
  selectedRomIds: search2.games.selectedRomIds,
}));

watch(
  total,
  (count) => {
    if (count > 0)
      search2.games.requestWindows(search2GamesContainerPositions(count));
  },
  { immediate: true },
);

useGridNav(root, {
  cellSelector: ".search2-games-game",
  roving: true,
  autofocus: false,
});
</script>

<template>
  <div ref="root" v-bind="$attrs" class="search2-games-container">
    <Search2Games
      :display="search2.games.gamesDisplay"
      :displays="displays"
      :listing="listing"
      @open="search2.openGame"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/games.container.css"></style>
