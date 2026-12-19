<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { RSortHeader } from "@/lib";
import { RVirtualScroller } from "@/lib/structural/RVirtualScroller";
import {
  type Search2GamesDisplayEmits,
  type Search2GamesDisplayProps,
  search2GamesScrollerHandle,
} from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_TABLE_COLUMNS,
  SEARCH2_GAMES_TABLE_ROW_HEIGHT,
  SEARCH2_GAMES_TABLE_STYLE,
} from "@/views/Gallery/Search2/games/table/table";
import Search2GamesTableRow from "@/views/Gallery/Search2/games/table/table.row.vue";

defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesDisplayEmits>();

defineOptions({ inheritAttrs: false });

const { t } = useI18n();

const columns = SEARCH2_GAMES_TABLE_COLUMNS;
const tableStyle = SEARCH2_GAMES_TABLE_STYLE;
const rowHeight = SEARCH2_GAMES_TABLE_ROW_HEIGHT;

const scroller =
  useTemplateRef<InstanceType<typeof RVirtualScroller>>("scroller");

defineExpose(search2GamesScrollerHandle(scroller, () => 1));
</script>

<template>
  <RVirtualScroller
    ref="scroller"
    v-bind="$attrs"
    role="grid"
    :aria-label="t('common.games')"
    class="search2-games-table"
    :style="tableStyle"
    :items="positions"
    :get-item-height="rowHeight"
    @update:rendered-range="emit('rendered', $event)"
    @update:visible-range="emit('visible', $event)"
  >
    <template #head>
      <div role="rowgroup">
        <div role="row" class="search2-games-table__header">
          <RSortHeader
            v-for="column in columns"
            :key="column.id"
            :label="t(column.label)"
            :hide-label="column.hideLabel"
          />
        </div>
      </div>
    </template>
    <template #default="{ index }">
      <Search2GamesTableRow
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

<style scoped src="@/views/Gallery/Search2/games/table/table.css"></style>
