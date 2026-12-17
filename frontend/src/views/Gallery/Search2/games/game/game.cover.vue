<script setup lang="ts">
import { RIcon } from "@/lib";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";

defineProps<{ rom: Pick<Search2RomModel, "path_cover_small"> }>();

defineOptions({ inheritAttrs: false });
</script>

<template>
  <span v-bind="$attrs" class="search2-games-game-cover">
    <img
      v-if="rom.path_cover_small"
      :src="rom.path_cover_small"
      alt=""
      loading="lazy"
    />
    <RIcon
      v-else
      icon="mdi-gamepad-variant-outline"
      size="1em"
      aria-hidden="true"
    />
  </span>
</template>

<style scoped src="@/views/Gallery/Search2/games/game/game.cover.css"></style>
