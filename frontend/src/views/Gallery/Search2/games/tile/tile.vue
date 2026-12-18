<script setup lang="ts">
import { useTemplateRef } from "vue";
import { RVirtualScroller } from "@/lib/structural/RVirtualScroller";
import {
  SEARCH2_GAMES_LIST_BODY_ATTRS,
  type Search2GamesDisplayEmits,
  type Search2GamesDisplayProps,
  search2GamesScrollerHandle,
  useSearch2GamesScrollerColumns,
} from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_TILE_LAYOUT,
  SEARCH2_GAMES_TILE_LINE_HEIGHT,
} from "@/views/Gallery/Search2/games/tile/tile";
import Search2GamesTileCell from "@/views/Gallery/Search2/games/tile/tile.cell.vue";

defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesDisplayEmits>();

defineOptions({ inheritAttrs: false });

const scroller =
  useTemplateRef<InstanceType<typeof RVirtualScroller>>("scroller");
const layout = SEARCH2_GAMES_TILE_LAYOUT;
const { columns } = useSearch2GamesScrollerColumns(scroller, layout);
const lineHeight = SEARCH2_GAMES_TILE_LINE_HEIGHT;
const bodyAttrs = SEARCH2_GAMES_LIST_BODY_ATTRS;

defineExpose(search2GamesScrollerHandle(scroller));
</script>

<template>
  <RVirtualScroller
    ref="scroller"
    v-bind="$attrs"
    :items="positions"
    :per-line="columns"
    :main-gap="layout.gap"
    :cross-gap="layout.gap"
    :get-item-height="lineHeight"
    :body-attrs="bodyAttrs"
    @update:rendered-range="emit('rendered', $event)"
  >
    <template #default="{ index }">
      <Search2GamesTileCell
        :position="index"
        :rom-at="romAt"
        :active-rom-id="activeRomId"
        :selected-rom-ids="selectedRomIds"
        @open="emit('open', $event)"
      />
    </template>
  </RVirtualScroller>
</template>
