<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { RSortHeader } from "@/lib";
import {
  type Search2GamesDisplayProps,
  type Search2GamesGameEmits,
  search2GamesDisplayItems,
} from "@/views/Gallery/Search2/games/games";
import {
  SEARCH2_GAMES_TABLE_COLUMNS,
  SEARCH2_GAMES_TABLE_STYLE,
} from "@/views/Gallery/Search2/games/table/table";
import Search2GamesTableGame from "@/views/Gallery/Search2/games/table/table.game.vue";

const props = defineProps<Search2GamesDisplayProps>();

const emit = defineEmits<Search2GamesGameEmits>();

defineOptions({ inheritAttrs: false });

const { t } = useI18n();

const columns = SEARCH2_GAMES_TABLE_COLUMNS;
const tableStyle = SEARCH2_GAMES_TABLE_STYLE;
const items = computed(() => search2GamesDisplayItems(props));
</script>

<template>
  <div
    v-bind="$attrs"
    role="table"
    class="search2-games-table"
    :style="tableStyle"
  >
    <div role="rowgroup" class="search2-games-table__group">
      <div role="row" class="search2-games-table__header">
        <RSortHeader
          v-for="column in columns"
          :key="column.id"
          :label="t(column.label)"
          :hide-label="column.hideLabel"
        />
      </div>
    </div>
    <div role="rowgroup" class="search2-games-table__group">
      <Search2GamesTableGame
        v-for="item in items"
        :key="item.rom.id"
        v-bind="item"
        :data-focus-key="item.rom.id"
        @open="emit('open', $event)"
      />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/table/table.css"></style>
