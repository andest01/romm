<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { RVirtualScroller } from "@/lib/structural/RVirtualScroller";
import {
  type Search2GamesDisplayEmits,
  type Search2GamesDisplayProps,
  search2GamesScrollerHandle,
  useSearch2GamesScrollerColumns,
} from "@/views/Gallery/Search2/games/games";
import { SEARCH2_GAMES_LINE_ATTRS } from "@/views/Gallery/Search2/games/games.list";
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
const { t } = useI18n();

defineExpose(search2GamesScrollerHandle(scroller, () => columns.value));
</script>

<template>
  <RVirtualScroller
    ref="scroller"
    v-bind="$attrs"
    role="grid"
    :aria-label="t('common.games')"
    :line-attrs="SEARCH2_GAMES_LINE_ATTRS"
    :items="positions"
    :per-line="columns"
    :main-gap="layout.gap"
    :cross-gap="layout.gap"
    :get-item-height="lineHeight"
    @update:rendered-range="emit('rendered', $event)"
    @update:visible-range="emit('visible', $event)"
  >
    <template #default="{ index }">
      <Search2GamesTileCell
        :position="index"
        :rom-at="romAt"
        :active-rom-id="activeRomId"
        :selected-rom-ids="selectedRomIds"
        :key-position="keyPosition"
        @open="emit('open', $event)"
      />
    </template>
  </RVirtualScroller>
</template>
