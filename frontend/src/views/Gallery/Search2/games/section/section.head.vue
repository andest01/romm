<script setup lang="ts">
import { computed, inject } from "vue";
import RIcon from "@/lib/primitives/RIcon/RIcon.vue";
import { search2GamesHeadButtons } from "@/views/Gallery/Search2/games/games.container.head";
import type { Search2GamesSection } from "@/views/Gallery/Search2/games/games.sections";
import { SEARCH2_GAMES_HEAD_SKIPS_KEY } from "@/views/Gallery/Search2/games/games.skips";

const props = defineProps<{ section: Search2GamesSection | null }>();

const skips = inject(SEARCH2_GAMES_HEAD_SKIPS_KEY, null);
const buttons = computed(() => search2GamesHeadButtons(skips, props.section));
</script>

<template>
  <div
    role="row"
    class="search2-games-section-head"
    :data-section-head="section?.label"
    :data-section-index="section?.index"
  >
    <span role="rowheader" class="search2-games-section-head__label">
      {{ section?.label }}
    </span>
    <span role="gridcell" class="search2-games-section-head__count">
      {{ section?.size.toLocaleString() }}
    </span>
    <span
      v-if="buttons.length"
      role="gridcell"
      class="search2-games-section-head__skips"
    >
      <button
        v-for="button in buttons"
        :key="button.key"
        type="button"
        class="search2-games-section-head__skip"
        :data-head-skip="button.key"
        :disabled="button.disabled"
        :aria-label="button.label"
        :title="button.label"
        @click="button.press"
      >
        <RIcon :icon="button.icon" size="18" aria-hidden="true" />
      </button>
    </span>
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/games/section/section.head.css"
></style>
