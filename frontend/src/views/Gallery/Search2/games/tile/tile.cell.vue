<script setup lang="ts">
import { computed } from "vue";
import { RSkeletonBlock } from "@/lib";
import {
  type Search2GamesDisplayRowProps,
  type Search2GamesGameEmits,
  search2GamesDisplayGame,
} from "@/views/Gallery/Search2/games/games";
import Search2GamesTileGame from "@/views/Gallery/Search2/games/tile/tile.game.vue";

const props = defineProps<Search2GamesDisplayRowProps>();

const emit = defineEmits<Search2GamesGameEmits>();

const game = computed(() => search2GamesDisplayGame(props));
</script>

<template>
  <div role="listitem" class="search2-games-cell search2-games-tile-cell">
    <Search2GamesTileGame
      v-if="game"
      v-bind="game"
      :data-focus-key="game.rom.id"
      @open="emit('open', $event)"
    />
    <div v-else class="search2-games-tile-cell__pending">
      <RSkeletonBlock class="search2-games-tile-cell__pending-cover" />
      <RSkeletonBlock width="60%" />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/tile/tile.cell.css"></style>
