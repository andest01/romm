<script setup lang="ts">
import type { Search2GamesGameProps } from "@/views/Gallery/Search2/games/games";

defineProps<Pick<Search2GamesGameProps, "rom">>();

defineOptions({ inheritAttrs: false });
</script>

<template>
  <span class="search2-games-table-cell-platform">
    {{ rom.platform_display_name }}
  </span>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/games/table/cell/cell.platform.css"
></style>
