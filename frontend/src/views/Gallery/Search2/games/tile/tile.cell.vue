<script setup lang="ts">
import { computed } from "vue";
import { RSkeletonBlock } from "@/lib";
import {
  type Search2GamesDisplayRowProps,
  type Search2GamesGameEmits,
  search2GamesDisplayGame,
} from "@/views/Gallery/Search2/games/games";
import { search2GamesCellAttrs } from "@/views/Gallery/Search2/games/games.list";
import Search2GamesTileGame from "@/views/Gallery/Search2/games/tile/tile.game.vue";

const props = defineProps<Search2GamesDisplayRowProps>();

const emit = defineEmits<Search2GamesGameEmits>();

const game = computed(() => search2GamesDisplayGame(props));
const cellAttrs = computed(() => search2GamesCellAttrs(props));
</script>

<template>
  <div
    v-bind="cellAttrs"
    role="gridcell"
    :aria-selected="cellAttrs['aria-selected']"
    class="search2-games-cell search2-games-tile-cell"
  >
    <Search2GamesTileGame
      v-if="game"
      v-bind="game"
      @open="emit('open', $event)"
    />
    <div v-else class="search2-games-tile-cell__pending">
      <RSkeletonBlock class="search2-games-tile-cell__pending-cover" />
      <RSkeletonBlock width="60%" />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/tile/tile.cell.css"></style>
