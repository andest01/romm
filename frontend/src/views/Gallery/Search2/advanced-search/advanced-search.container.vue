<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { filterDrawerPanelShowsOwnedOnSteam } from "@/components/Gallery/FilterDrawer.panel";
import FilterDrawerPanel from "@/components/Gallery/FilterDrawer.panel.vue";
import { RButton, RTag } from "@/lib";
import storeAuth from "@/stores/auth";
import storeGalleryFilter from "@/stores/galleryFilter";
import storePlatforms from "@/stores/platforms";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import { search2AdvancedSearchValue } from "@/views/Gallery/Search2/advanced-search/advanced-search";
import {
  search2AdvancedSearchContainerHandlers,
  useSearch2AdvancedSearchContainerFilterValues,
} from "@/views/Gallery/Search2/advanced-search/advanced-search.container";
import {
  search2AdvancedSearchOptions,
  search2AdvancedSearchOptionsBar,
} from "@/views/Gallery/Search2/advanced-search/advanced-search.options";

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const search2 = useSearch2State();
const auth = storeAuth();
const platforms = storePlatforms();
const galleryFilter = storeGalleryFilter();
const on = search2AdvancedSearchContainerHandlers(search2);

useSearch2AdvancedSearchContainerFilterValues(search2);

const value = computed(() =>
  search2AdvancedSearchValue(search2.advancedSearch.advancedSearchDraftParams),
);

const options = computed(() =>
  search2AdvancedSearchOptions({
    values: search2.advancedSearch.advancedSearchFilterValues,
    statuses: galleryFilter.filterStatuses,
    platforms: platforms.allPlatforms,
    showOwnedOnSteam: filterDrawerPanelShowsOwnedOnSteam(
      auth.user?.steam_id,
      search2.advancedSearch.advancedSearchDraftParams.filterOwnedOnSteam,
    ),
    loadingState: search2.advancedSearch.advancedSearchLoadingState,
  }),
);

const bar = computed(() => search2AdvancedSearchOptionsBar(value.value));
</script>

<template>
  <div v-bind="$attrs" class="search2-advanced-search">
    <div class="search2-advanced-search__bar">
      <span>{{ t("platform.filters") }}</span>
      <RTag v-if="bar.showCount" tone="brand" size="x-small">
        {{ bar.count }}
      </RTag>
      <RButton
        class="search2-advanced-search__reset"
        size="small"
        variant="text"
        prepend-icon="mdi-restore"
        :disabled="bar.resetDisabled"
        @click="on.reset"
      >
        {{ t("platform.reset-filters") }}
      </RButton>
    </div>
    <FilterDrawerPanel
      :value="value"
      :options="options"
      @bool="on.bool"
      @platform-ids="on.platformIds"
      @platforms-logic="on.platformsLogic"
      @selected="on.selected"
      @logic="on.logic"
      @length="on.length"
    />
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/advanced-search/advanced-search.container.css"
></style>
