<script setup lang="ts">
import { computed, useAttrs } from "vue";
import {
  type Search2GamesGameEmits,
  type Search2GamesGameProps,
  search2GamesGameAttrs,
} from "@/views/Gallery/Search2/games/games";
import { SEARCH2_GAMES_TABLE_COLUMNS } from "@/views/Gallery/Search2/games/table/table";

const props = withDefaults(defineProps<Search2GamesGameProps>(), {
  current: false,
  selected: false,
});

const emit = defineEmits<Search2GamesGameEmits>();

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
const rootAttrs = computed(() => ({
  ...attrs,
  ...search2GamesGameAttrs(props).root,
}));

const columns = SEARCH2_GAMES_TABLE_COLUMNS;
</script>

<template>
  <div
    v-bind="rootAttrs"
    role="row"
    class="search2-games-game search2-games-table-game"
  >
    <span
      v-for="column in columns"
      :key="column.id"
      role="gridcell"
      class="search2-games-table-game__cell"
    >
      <component
        :is="column.cell"
        :rom="rom"
        :current="current"
        :selected="selected"
        @open="emit('open', $event)"
      />
    </span>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/game/game.css"></style>

<style scoped src="@/views/Gallery/Search2/games/table/table.game.css"></style>
