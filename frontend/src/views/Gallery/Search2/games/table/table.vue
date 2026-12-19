<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { RSortHeader } from "@/lib";
import { RVirtualScroller } from "@/lib/structural/RVirtualScroller";
import type {
  Search2GamesDisplayEmits,
  Search2GamesDisplayProps,
} from "@/views/Gallery/Search2/games/games";
import { useSearch2GamesDisplaySections } from "@/views/Gallery/Search2/games/games.display.sections";
import { search2GamesScrollerHandle } from "@/views/Gallery/Search2/games/games.handle";
import Search2GamesSectionHead from "@/views/Gallery/Search2/games/section/section.head.vue";
import {
  SEARCH2_GAMES_TABLE_COLUMNS,
  SEARCH2_GAMES_TABLE_ROW_HEIGHT,
  SEARCH2_GAMES_TABLE_STYLE,
} from "@/views/Gallery/Search2/games/table/table";
import Search2GamesTableRow from "@/views/Gallery/Search2/games/table/table.row.vue";

const props = defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesDisplayEmits>();

defineOptions({ inheritAttrs: false });

const { t } = useI18n();

const columns = SEARCH2_GAMES_TABLE_COLUMNS;
const tableStyle = SEARCH2_GAMES_TABLE_STYLE;
const {
  items,
  scrollSections,
  itemHeight,
  sectionAttrs,
  positionsOf,
  headOf,
  positionOf,
} = useSearch2GamesDisplaySections(props, () => SEARCH2_GAMES_TABLE_ROW_HEIGHT);

const scroller =
  useTemplateRef<InstanceType<typeof RVirtualScroller>>("scroller");

defineExpose(
  search2GamesScrollerHandle(
    scroller,
    () => 1,
    () => props.sectionLayout,
  ),
);
</script>

<template>
  <RVirtualScroller
    ref="scroller"
    v-bind="{ ...$attrs, ...sectionAttrs }"
    role="grid"
    :aria-label="t('common.games')"
    class="search2-games-table"
    :style="tableStyle"
    :items="items"
    :sections="scrollSections"
    :get-item-height="itemHeight"
    @update:rendered-range="emit('rendered', positionsOf($event))"
    @update:visible-range="emit('visible', positionsOf($event))"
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
    <template #default="{ item }">
      <Search2GamesSectionHead v-if="headOf(item)" :section="headOf(item)" />
      <Search2GamesTableRow
        v-else
        :position="positionOf(item)"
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
