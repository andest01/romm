<script setup lang="ts">
import { computed } from "vue";
import { search2RomModelTitle } from "@/views/Gallery/Search2/Search2.romModel";
import {
  type Search2GamesGameEmits,
  type Search2GamesGameProps,
  search2GamesGameAttrs,
} from "@/views/Gallery/Search2/games/games";

const props = defineProps<Search2GamesGameProps>();

const emit = defineEmits<Search2GamesGameEmits>();

const title = computed(() => search2RomModelTitle(props.rom));
const attrs = computed(() => search2GamesGameAttrs(props).open);
</script>

<template>
  <button
    v-bind="attrs"
    type="button"
    class="search2-games-game__open search2-games-table-cell-name"
    @click="emit('open', rom.id)"
  >
    {{ title }}
  </button>
</template>

<style scoped src="@/views/Gallery/Search2/games/game/game.css"></style>

<style
  scoped
  src="@/views/Gallery/Search2/games/table/cell/cell.name.css"
></style>
