<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import CollectionMosaic from "@/components/Collections/CollectionMosaic.vue";
import CollectionPickerRow from "@/components/Collections/CollectionPickerRow.vue";
import NewCollectionRow from "@/components/Collections/NewCollectionRow.vue";
import { RButton, RCheckbox, RSelect } from "@/lib";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import {
  search2CollectionDetailsContainerHandlers,
  useSearch2CollectionDetailsContainerCreate,
  useSearch2CollectionDetailsContainerLoad,
  useSearch2CollectionDetailsContainerReport,
} from "@/views/Gallery/Search2/details/collection-details/collection-details.container";
import { useSearch2CollectionDetailsContainerView } from "@/views/Gallery/Search2/details/collection-details/collection-details.container.view";
import {
  search2CollectionDetailsGamesBar,
  search2CollectionDetailsGamesRows,
} from "@/views/Gallery/Search2/details/collection-details/collection-details.games";
import { useSearch2CollectionDetailsGamesContainer } from "@/views/Gallery/Search2/details/collection-details/collection-details.games.container";

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const search2 = useSearch2State();
const { targets, heading, selectedKey, options, view, showsEmpty } =
  useSearch2CollectionDetailsContainerView(search2);
const report = useSearch2CollectionDetailsContainerReport();
const on = search2CollectionDetailsContainerHandlers(
  search2,
  () => targets.value,
  report,
);
const { expanded, name, isPublic, creating, submit, cancel } =
  useSearch2CollectionDetailsContainerCreate(search2, on, report);

useSearch2CollectionDetailsContainerLoad(search2);

const { roms, picked, pick, removePicked } =
  useSearch2CollectionDetailsGamesContainer(search2, report);
const gameRows = computed(() =>
  search2CollectionDetailsGamesRows(roms.value, picked.value),
);
const gamesBar = computed(() =>
  search2CollectionDetailsGamesBar(picked.value, view.value.regular),
);
</script>

<template>
  <div v-bind="$attrs" class="search2-collection-details">
    <header class="search2-collection-details__target">
      <span class="search2-collection-details__eyebrow">
        {{ t("rom.manage-collections") }}
      </span>
      <h2 class="search2-collection-details__title">{{ heading }}</h2>
    </header>
    <RSelect
      class="search2-collection-details__select"
      :model-value="selectedKey"
      :items="options"
      :label="t('common.collection')"
      prefix-label="stacked"
      searchable
      hide-details
      @update:model-value="on.select"
    />
    <CollectionPickerRow
      v-if="view.regular"
      :name="view.regular.name"
      :count="view.regular.count"
      :covers="view.regular.covers"
      :state="view.regular.state"
      :is-public="view.regular.isPublic"
      :busy="view.regular.busy"
      :tile-size="56"
      @toggle="on.toggle"
    />
    <section v-if="view.regular" class="search2-collection-details__games">
      <div class="search2-collection-details__games-bar">
        <span class="search2-collection-details__games-count">
          {{ t("gallery.selection-n-selected", { n: gamesBar.count }) }}
        </span>
        <RButton
          size="small"
          variant="text"
          prepend-icon="mdi-bookmark-remove-outline"
          :disabled="gamesBar.removeDisabled"
          @click="removePicked"
        >
          {{ t("common.remove") }}
        </RButton>
      </div>
      <ul class="search2-collection-details__games-list">
        <li v-for="row in gameRows" :key="row.id">
          <RCheckbox
            :model-value="row.picked"
            :label="row.title"
            :subtitle="row.platform"
            hide-details
            @update:model-value="pick(row.id, $event)"
          />
        </li>
      </ul>
    </section>
    <section v-if="view.smart" class="search2-collection-details__smart">
      <CollectionMosaic
        class="search2-collection-details__smart-cover"
        :covers="view.smart.covers"
        radius="6px"
      />
      <div class="search2-collection-details__smart-text">
        <h3 class="search2-collection-details__smart-name">
          {{ view.smart.name }}
        </h3>
        <p class="search2-collection-details__smart-summary">
          {{ view.smart.summary }}
        </p>
      </div>
      <span class="search2-collection-details__smart-count">
        {{ view.smart.count }}
      </span>
    </section>
    <p v-if="showsEmpty" class="search2-collection-details__empty">
      {{ t("collection.no-collections-yet") }}
    </p>
    <NewCollectionRow
      v-model:expanded="expanded"
      v-model:name="name"
      v-model:is-public="isPublic"
      :creating="creating"
      :tile-size="40"
      @create="submit"
      @cancel="cancel"
    />
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/details/collection-details/collection-details.container.css"
></style>
