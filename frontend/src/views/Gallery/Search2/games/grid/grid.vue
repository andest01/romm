<script setup lang="ts">
import { computed } from "vue";
import {
  type Search2GamesDisplayProps,
  type Search2GamesGameEmits,
  search2GamesDisplayItems,
} from "@/views/Gallery/Search2/games/games";
import Search2GamesGridGame from "@/views/Gallery/Search2/games/grid/grid.game.vue";

const props = defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesGameEmits>();

defineOptions({ inheritAttrs: false });

const items = computed(() => search2GamesDisplayItems(props));
</script>

<template>
  <ul v-bind="$attrs" class="search2-games-grid">
    <li v-for="item in items" :key="item.rom.id">
      <Search2GamesGridGame
        v-bind="item"
        :data-focus-key="item.rom.id"
        @open="emit('open', $event)"
      />
    </li>
  </ul>
</template>

<style scoped src="@/views/Gallery/Search2/games/grid/grid.css"></style>
