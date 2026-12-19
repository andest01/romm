<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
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
  SEARCH2_GAMES_GRID_LAYOUT,
  search2GamesGridLineHeight,
} from "@/views/Gallery/Search2/games/grid/grid";
import Search2GamesGridCell from "@/views/Gallery/Search2/games/grid/grid.cell.vue";

defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesDisplayEmits>();

defineOptions({ inheritAttrs: false });

const scroller =
  useTemplateRef<InstanceType<typeof RVirtualScroller>>("scroller");
const layout = SEARCH2_GAMES_GRID_LAYOUT;
const { columns, usableWidth } = useSearch2GamesScrollerColumns(
  scroller,
  layout,
);
const lineHeight = computed(() =>
  search2GamesGridLineHeight(usableWidth.value, columns.value),
);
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
      <Search2GamesGridCell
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
