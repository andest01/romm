<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import type { Search2GamesDisplayProps } from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_CONTAINER_DISPLAYS,
  search2GamesContainerPositions,
  useSearch2GamesContainerRenderedWindows,
} from "@/views/Gallery/Search2/games/games.container";
import { useSearch2GamesContainerKeys } from "@/views/Gallery/Search2/games/games.container.keys";
import { useSearch2GamesContainerSections } from "@/views/Gallery/Search2/games/games.container.skips";
import type { Search2GamesDisplayHandle } from "@/views/Gallery/Search2/games/games.handle";
import Search2Games from "@/views/Gallery/Search2/games/games.vue";
import { search2StateGamesWindowsTotal } from "@/views/Gallery/Search2/state/state.games.windows";

defineOptions({ inheritAttrs: false });

const search2 = useSearch2State();
const displays = SEARCH2_GAMES_CONTAINER_DISPLAYS;
const games = useTemplateRef<Search2GamesDisplayHandle>("games");
const root = useTemplateRef<HTMLElement>("root");

const romCount = computed(() =>
  search2StateGamesWindowsTotal(search2.games.results),
);

const positions = computed(() =>
  search2GamesContainerPositions(romCount.value),
);

const windows = useSearch2GamesContainerRenderedWindows(
  search2.games,
  () => romCount.value,
);

const keys = useSearch2GamesContainerKeys(search2, {
  display: games,
  rendered: windows.rendered,
  romCount: () => romCount.value,
});

const sections = useSearch2GamesContainerSections({
  results: () => search2.games.results,
  romCount: () => romCount.value,
  root,
  display: games,
  keys,
});

const listing = computed<Search2GamesDisplayProps>(() => ({
  positions: positions.value,
  sectionLayout: sections.sectionLayout.value,
  romAt: search2.games.romAt,
  activeRomId: search2.games.activeRomId,
  selectedRomIds: search2.games.selectedRomIds,
  keyPosition: keys.keyPosition.value,
}));

const listAttrs = computed(() => ({
  ...keys.listAttrs.value,
  keepMounted: sections.keep.value,
}));
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    class="search2-games-container"
    @keydown="keys.onKeydown"
  >
    <Search2Games
      ref="games"
      :display="search2.games.gamesDisplay"
      :displays="displays"
      :listing="listing"
      :list-attrs="listAttrs"
      @open="search2.openGame"
      @rendered="windows.onRendered"
      @visible="sections.onVisible"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/games.container.css"></style>
