<script setup lang="ts">
import { computed } from "vue";
import { RSkeletonBlock } from "@/lib";
import {
  type Search2GamesDisplayRowProps,
  type Search2GamesGameEmits,
  search2GamesDisplayGame,
} from "@/views/Gallery/Search2/games/games";
import { search2GamesCellAttrs } from "@/views/Gallery/Search2/games/games.list";
import Search2GamesTableGame from "@/views/Gallery/Search2/games/table/table.game.vue";

const props = defineProps<Search2GamesDisplayRowProps>();

const emit = defineEmits<Search2GamesGameEmits>();

const game = computed(() => search2GamesDisplayGame(props));
const cellAttrs = computed(() => search2GamesCellAttrs(props));
</script>

<template>
  <Search2GamesTableGame
    v-if="game"
    v-bind="{ ...game, ...cellAttrs }"
    class="search2-games-cell"
    @open="emit('open', $event)"
  />
  <div
    v-else
    v-bind="cellAttrs"
    role="row"
    class="search2-games-cell search2-games-table-row__pending"
  >
    <div role="gridcell" class="search2-games-table-row__pending-cell">
      <RSkeletonBlock width="40%" />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/table/table.row.css"></style>
