<script setup lang="ts">
import { computed, useAttrs } from "vue";
import GameFactTileLayout from "@/components/Gallery/GameFactTile.layout.vue";
import { search2RomModelTitle } from "@/views/Gallery/Search2/Search2.romModel";
import Search2GamesGameCover from "@/views/Gallery/Search2/games/game/game.cover.vue";
import {
  type Search2GamesGameEmits,
  type Search2GamesGameProps,
  search2GamesGameAttrs,
} from "@/views/Gallery/Search2/games/games";

const props = withDefaults(defineProps<Search2GamesGameProps>(), {
  current: false,
  selected: false,
});

const emit = defineEmits<Search2GamesGameEmits>();

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
const gameAttrs = computed(() => search2GamesGameAttrs(props));
const rootAttrs = computed(() => ({ ...attrs, ...gameAttrs.value.root }));
const title = computed(() => search2RomModelTitle(props.rom));
</script>

<template>
  <div v-bind="rootAttrs" class="search2-games-game search2-games-tile-game">
    <GameFactTileLayout>
      <template #picture>
        <Search2GamesGameCover
          class="search2-games-tile-game__cover"
          :rom="rom"
        />
      </template>

      <template #title>
        <button
          v-bind="gameAttrs.open"
          type="button"
          class="search2-games-game__open search2-games-tile-game__title"
          @click="emit('open', rom.id)"
        >
          {{ title }}
        </button>
      </template>

      <template #facts>
        <span class="search2-games-tile-game__facts">
          {{ rom.platform_display_name }}
        </span>
      </template>
    </GameFactTileLayout>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/game/game.css"></style>

<style scoped src="@/views/Gallery/Search2/games/tile/tile.game.css"></style>
