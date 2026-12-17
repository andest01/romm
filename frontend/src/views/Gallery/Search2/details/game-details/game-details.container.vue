<script setup lang="ts">
import { computed, useId } from "vue";
import { useI18n } from "vue-i18n";
import HLTBStrip from "@/components/GameDetails/HLTBStrip.vue";
import InfoGrid from "@/components/GameDetails/InfoGrid.vue";
import PlatformIcon from "@/components/shared/PlatformIcon.vue";
import { RButton } from "@/lib";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import {
  search2GameDetailsFacts,
  search2GameDetailsInfoGrid,
} from "@/views/Gallery/Search2/details/game-details/game-details";
import { search2GameDetailsContainerHandlers } from "@/views/Gallery/Search2/details/game-details/game-details.container";
import Search2GamesGameCover from "@/views/Gallery/Search2/games/game/game.cover.vue";

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const search2 = useSearch2State();
const on = search2GameDetailsContainerHandlers(search2);
const titleId = useId();

const facts = computed(() => search2GameDetailsFacts(search2.games.activeRom));
const sections = computed(() => search2GameDetailsInfoGrid(facts.value, t));
</script>

<template>
  <article
    v-if="facts"
    v-bind="$attrs"
    class="search2-game-details"
    :aria-labelledby="titleId"
  >
    <Search2GamesGameCover
      class="search2-game-details__cover"
      :rom="facts.cover"
    />
    <h2 :id="titleId" class="search2-game-details__title">
      {{ facts.title }}
    </h2>
    <p class="search2-game-details__platform">
      <PlatformIcon
        :slug="facts.platformSlug"
        :fs-slug="facts.platformFsSlug"
        :size="20"
      />
      <span>{{ facts.platformName }}</span>
    </p>
    <RButton
      class="search2-game-details__collect"
      variant="text"
      prepend-icon="mdi-bookmark-plus-outline"
      @click="on.collect"
    >
      {{ t("rom.manage-collections") }}
    </RButton>
    <section v-if="facts.summary" class="search2-game-details__summary">
      <h3 class="search2-game-details__heading">{{ t("rom.summary") }}</h3>
      <p>{{ facts.summary }}</p>
    </section>
    <InfoGrid :sections="sections" />
    <HLTBStrip :metadata="facts.hltb" />
  </article>
  <p v-else v-bind="$attrs" class="search2-game-details__empty">
    {{ t("gallery.pick-a-game-first") }}
  </p>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/details/game-details/game-details.container.css"
></style>
