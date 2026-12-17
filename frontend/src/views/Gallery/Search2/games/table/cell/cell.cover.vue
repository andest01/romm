<script setup lang="ts">
import Search2GamesGameCover from "@/views/Gallery/Search2/games/game/game.cover.vue";
import type { Search2GamesGameProps } from "@/views/Gallery/Search2/games/games";

defineProps<Pick<Search2GamesGameProps, "rom">>();

defineOptions({ inheritAttrs: false });
</script>

<template>
  <Search2GamesGameCover class="search2-games-table-cell-cover" :rom="rom" />
</template>

<style
  scoped
  src="@/views/Gallery/Search2/games/table/cell/cell.cover.css"
></style>
