<script setup lang="ts">
import { watch } from "vue";
import { search2FixturesSource } from "@/views/Gallery/Search2/Search2.fixtures";
import Search2GameDetailsContainer from "@/views/Gallery/Search2/details/game-details/game-details.container.vue";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";

const props = defineProps<{ romId: number }>();

const games = useSearch2StateGames();
games.setSource(search2FixturesSource(0));
games.startSearch({});

watch(
  () => props.romId,
  (id) => games.setActiveRom(id === 0 ? null : id),
  { immediate: true },
);
</script>

<template>
  <div class="game-details-story">
    <Search2GameDetailsContainer class="game-details-story__panel" />
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/details/game-details/game-details.container.story.css"
></style>
