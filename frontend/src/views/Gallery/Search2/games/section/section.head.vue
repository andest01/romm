<script setup lang="ts">
import type { Search2GamesSection } from "@/views/Gallery/Search2/games/games.sections";

defineProps<{ section: Search2GamesSection | null }>();
</script>

<template>
  <div
    role="row"
    class="search2-games-section-head"
    :data-section-head="section?.label"
  >
    <span role="rowheader" class="search2-games-section-head__label">
      {{ section?.label }}
    </span>
    <span role="gridcell" class="search2-games-section-head__count">
      {{ section?.size.toLocaleString() }}
    </span>
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/games/section/section.head.css"
></style>
