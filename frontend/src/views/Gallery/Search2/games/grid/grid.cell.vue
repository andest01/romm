<script setup lang="ts">
import { computed } from "vue";
import { RSkeletonBlock } from "@/lib";
import {
  type Search2GamesDisplayRowProps,
  type Search2GamesGameEmits,
  search2GamesDisplayGame,
} from "@/views/Gallery/Search2/games/games";
import Search2GamesGridGame from "@/views/Gallery/Search2/games/grid/grid.game.vue";

const props = defineProps<Search2GamesDisplayRowProps>();

const emit = defineEmits<Search2GamesGameEmits>();

const game = computed(() => search2GamesDisplayGame(props));
</script>

<template>
  <div role="listitem" class="search2-games-cell search2-games-grid-cell">
    <Search2GamesGridGame
      v-if="game"
      v-bind="game"
      :data-focus-key="game.rom.id"
      @open="emit('open', $event)"
    />
    <div v-else class="search2-games-grid-cell__pending">
      <RSkeletonBlock height="100%" rounded="art" />
      <RSkeletonBlock width="70%" />
      <RSkeletonBlock width="40%" />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/grid/grid.cell.css"></style>
