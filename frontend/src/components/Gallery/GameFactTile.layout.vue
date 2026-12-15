<script setup lang="ts">
import type { GameFactTileLayoutSlots } from "@/components/Gallery/GameFactTile.layout";

defineOptions({ inheritAttrs: false });

defineSlots<GameFactTileLayoutSlots>();
</script>

<template>
  <div v-bind="$attrs" class="game-fact-tile-layout">
    <div class="game-fact-tile-layout__picture">
      <slot name="picture" />
    </div>
    <div class="game-fact-tile-layout__title">
      <slot name="title" />
    </div>
    <div class="game-fact-tile-layout__facts">
      <slot name="facts" />
    </div>
    <div v-if="$slots.badges" class="game-fact-tile-layout__badges">
      <slot name="badges" />
    </div>
  </div>
</template>

<style scoped>
.game-fact-tile-layout {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: auto auto auto;
  grid-template-areas:
    "picture title"
    "picture facts"
    "picture badges";
  column-gap: var(--r-space-3);
  row-gap: 3px;
  align-content: center;
  align-items: center;
  min-width: 0;
}

.game-fact-tile-layout__picture {
  grid-area: picture;
  display: flex;
  align-items: center;
  justify-content: center;
}

.game-fact-tile-layout__title {
  grid-area: title;
  min-width: 0;
}

.game-fact-tile-layout__facts {
  grid-area: facts;
  min-width: 0;
}

.game-fact-tile-layout__badges {
  grid-area: badges;
  min-width: 0;
}
</style>
