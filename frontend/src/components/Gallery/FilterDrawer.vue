<script setup lang="ts">
// FilterDrawer (v2): gallery filter side panel. v2-native replacement
// for `src/components/Gallery/AppBar/common/FilterDrawer/Base.vue`.
//
// Surface area (matches v1 1:1 so URLs stay compatible):
//   • Tri-state boolean filters: matched / favourites / duplicates /
//     playables / missing / physical / verified / RA, plus owned on Steam
//     for a linked account. Each maps null → "all",
//     true → positive, false → negative.
//   • Optional platform multi-select with an ANY/NONE toggle, the first
//     attribute row (only on Search / Collection views where you can mix
//     platforms).
//   • 11 multi-select filter groups (genres / franchises / collections /
//     companies / age-ratings / regions / languages / tags /
//     player-counts / metadata-providers / statuses): each paired with
//     an AND/OR/NONE logic toggle.
//   • Game length: an open-ended HowLongToBeat main-story range in hours.
//   • Reset button at the bottom.
//
// Apply is implicit: the URL composable + galleryRoms watcher refresh
// results on every store change. There is no "Apply" button.
//
// Feature composite: knows the galleryFilter store layout and v2
// primitives. Mounted by GalleryShell so it's available everywhere a
// gallery is rendered. The shell controls `modelValue` and forwards
// `showPlatformsFilter`.
import type { Emitter } from "mitt";
import { storeToRefs } from "pinia";
import { computed, inject, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  type FilterDrawerPanelBoolId,
  type FilterDrawerPanelOptions,
  type FilterDrawerPanelValue,
  FILTER_DRAWER_PANEL_BOOL_IDS,
  FILTER_DRAWER_PANEL_SECTION_IDS,
  filterDrawerPanelActiveCount,
  filterDrawerPanelRecord,
  filterDrawerPanelShowsOwnedOnSteam,
} from "@/components/Gallery/FilterDrawer.panel";
import FilterDrawerPanel from "@/components/Gallery/FilterDrawer.panel.vue";
import { RButton, RDrawer, RTag } from "@/lib";
import storeAuth from "@/stores/auth";
import storeGalleryFilter, {
  type FilterLogicOperator,
  type FilterType,
  type PlatformFilterLogic,
} from "@/stores/galleryFilter";
import storeGalleryRoms from "@/stores/galleryRoms";
import storePlatforms, { type Platform } from "@/stores/platforms";
import type { Events } from "@/types/emitter";

defineOptions({ inheritAttrs: false });

interface Props {
  modelValue: boolean;
  /** Show the platforms multi-select. False on single-platform views. */
  showPlatformsFilter?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showPlatformsFilter: false,
});

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { t } = useI18n();
const emitter = inject<Emitter<Events>>("emitter");
const filter = storeGalleryFilter();
const auth = storeAuth();
const platformsStore = storePlatforms();
const { filterValuesLoading } = storeToRefs(storeGalleryRoms());
const {
  filterMatched,
  filterFavorites,
  filterDuplicates,
  filterPlayables,
  filterMissing,
  filterPhysical,
  filterOwnedOnSteam,
  filterVerified,
  filterRA,
  filterSaves,
  filterStates,
  filterSoundtrack,
  selectedPlatforms,
  platformsLogic,
  filterGenres,
  selectedGenres,
  genresLogic,
  filterFranchises,
  selectedFranchises,
  franchisesLogic,
  filterCollections,
  selectedCollections,
  collectionsLogic,
  filterCompanies,
  selectedCompanies,
  companiesLogic,
  filterPublishers,
  selectedPublishers,
  publishersLogic,
  filterDevelopers,
  selectedDevelopers,
  developersLogic,
  filterAgeRatings,
  selectedAgeRatings,
  ageRatingsLogic,
  filterRegions,
  selectedRegions,
  regionsLogic,
  filterLanguages,
  selectedLanguages,
  languagesLogic,
  filterPlayerCounts,
  selectedPlayerCounts,
  playerCountsLogic,
  selectedMetadataProviders,
  metadataProvidersLogic,
  filterTags,
  selectedTags,
  tagsLogic,
  filterReleaseTypes,
  selectedReleaseTypes,
  releaseTypesLogic,
  filterStatuses,
  selectedStatuses,
  statusesLogic,
  selectedLengthMinHours,
  selectedLengthMaxHours,
} = storeToRefs(filter);
const { allPlatforms } = storeToRefs(platformsStore);

const boolRefs: Record<FilterDrawerPanelBoolId, Ref<boolean | null>> = {
  filterMatched,
  filterFavorites,
  filterDuplicates,
  filterPlayables,
  filterMissing,
  filterPhysical,
  filterVerified,
  filterRA,
  filterSaves,
  filterStates,
  filterSoundtrack,
  filterOwnedOnSteam,
};

interface SectionBinding {
  items: Ref<string[]> | null;
  selected: Ref<string[]>;
  logic: Ref<FilterLogicOperator>;
  setLogic: (logic: FilterLogicOperator) => void;
}

const sections: Record<FilterType, SectionBinding> = {
  genres: {
    items: filterGenres,
    selected: selectedGenres,
    logic: genresLogic,
    setLogic: (l) => filter.setGenresLogic(l),
  },
  franchises: {
    items: filterFranchises,
    selected: selectedFranchises,
    logic: franchisesLogic,
    setLogic: (l) => filter.setFranchisesLogic(l),
  },
  collections: {
    items: filterCollections,
    selected: selectedCollections,
    logic: collectionsLogic,
    setLogic: (l) => filter.setCollectionsLogic(l),
  },
  companies: {
    items: filterCompanies,
    selected: selectedCompanies,
    logic: companiesLogic,
    setLogic: (l) => filter.setCompaniesLogic(l),
  },
  publishers: {
    items: filterPublishers,
    selected: selectedPublishers,
    logic: publishersLogic,
    setLogic: (l) => filter.setPublishersLogic(l),
  },
  developers: {
    items: filterDevelopers,
    selected: selectedDevelopers,
    logic: developersLogic,
    setLogic: (l) => filter.setDevelopersLogic(l),
  },
  ageRatings: {
    items: filterAgeRatings,
    selected: selectedAgeRatings,
    logic: ageRatingsLogic,
    setLogic: (l) => filter.setAgeRatingsLogic(l),
  },
  regions: {
    items: filterRegions,
    selected: selectedRegions,
    logic: regionsLogic,
    setLogic: (l) => filter.setRegionsLogic(l),
  },
  languages: {
    items: filterLanguages,
    selected: selectedLanguages,
    logic: languagesLogic,
    setLogic: (l) => filter.setLanguagesLogic(l),
  },
  tags: {
    items: filterTags,
    selected: selectedTags,
    logic: tagsLogic,
    setLogic: (l) => filter.setTagsLogic(l),
  },
  releaseTypes: {
    items: filterReleaseTypes,
    selected: selectedReleaseTypes,
    logic: releaseTypesLogic,
    setLogic: (l) => filter.setReleaseTypesLogic(l),
  },
  playerCounts: {
    items: filterPlayerCounts,
    selected: selectedPlayerCounts,
    logic: playerCountsLogic,
    setLogic: (l) => filter.setPlayerCountsLogic(l),
  },
  metadataProviders: {
    items: null,
    selected: selectedMetadataProviders,
    logic: metadataProvidersLogic,
    setLogic: (l) => filter.setMetadataProvidersLogic(l),
  },
  statuses: {
    items: filterStatuses,
    selected: selectedStatuses,
    logic: statusesLogic,
    setLogic: (l) => filter.setStatusesLogic(l),
  },
};

const panelValue = computed<FilterDrawerPanelValue>(() => ({
  bools: filterDrawerPanelRecord(
    FILTER_DRAWER_PANEL_BOOL_IDS,
    (id) => boolRefs[id].value,
  ),
  platformIds: selectedPlatforms.value.map((p) => p.id),
  platformsLogic: platformsLogic.value,
  selected: filterDrawerPanelRecord(
    FILTER_DRAWER_PANEL_SECTION_IDS,
    (id) => sections[id].selected.value,
  ),
  logic: filterDrawerPanelRecord(
    FILTER_DRAWER_PANEL_SECTION_IDS,
    (id) => sections[id].logic.value,
  ),
  lengthMinHours: selectedLengthMinHours.value,
  lengthMaxHours: selectedLengthMaxHours.value,
}));

// Only a linked Steam account has a library to filter by. A filter already set
// (from a shared link, say) stays listed so it can be cleared.
const panelOptions = computed<FilterDrawerPanelOptions>(() => ({
  items: filterDrawerPanelRecord(
    FILTER_DRAWER_PANEL_SECTION_IDS,
    (id) => sections[id].items?.value ?? [],
  ),
  platforms: allPlatforms.value,
  showPlatforms: props.showPlatformsFilter,
  showOwnedOnSteam: filterDrawerPanelShowsOwnedOnSteam(
    auth.user?.steam_id,
    filterOwnedOnSteam.value,
  ),
  loading: filterValuesLoading.value,
}));

const activeCount = computed(() =>
  filterDrawerPanelActiveCount(panelValue.value),
);

function setBool(id: FilterDrawerPanelBoolId, value: boolean | null) {
  boolRefs[id].value = value;
}

function setPlatformIds(ids: number[]) {
  const looked = ids
    .map((id) => allPlatforms.value.find((p) => p.id === id))
    .filter((p): p is Platform => Boolean(p));
  filter.setSelectedFilterPlatforms(looked);
}

function setPlatformsLogic(logic: PlatformFilterLogic) {
  filter.setPlatformsLogic(logic);
}

function setSelected(id: FilterType, values: string[]) {
  sections[id].selected.value = values;
}

function setLogic(id: FilterType, logic: FilterLogicOperator) {
  sections[id].setLogic(logic);
}

function setLength(min: number | null, max: number | null) {
  filter.setSelectedFilterLengthHours(min, max);
}

function close() {
  emit("update:modelValue", false);
}

function resetAll() {
  for (const id of FILTER_DRAWER_PANEL_BOOL_IDS) boolRefs[id].value = null;
  filter.setSelectedFilterPlatforms([]);
  filter.setPlatformsLogic("any");
  for (const id of FILTER_DRAWER_PANEL_SECTION_IDS) {
    sections[id].selected.value = [];
    sections[id].setLogic("any");
  }
  filter.setSelectedFilterLengthHours(null, null);
}

// Hand off to CreateSmartCollectionDialog: closing the drawer first
// keeps focus management clean (the drawer's escape stack pops before
// the dialog pushes its own).
function saveAsSmartCollection() {
  emit("update:modelValue", false);
  emitter?.emit("showCreateSmartCollectionDialog", null);
}
</script>

<template>
  <RDrawer
    :model-value="modelValue"
    side="right"
    :width="440"
    icon="mdi-filter-variant"
    hide-close
    @update:model-value="(v) => emit('update:modelValue', v)"
  >
    <template #header>
      <span>{{ t("platform.filters") }}</span>
      <RTag v-if="activeCount > 0" tone="brand" size="x-small">
        {{ activeCount }}
      </RTag>
      <div style="flex: 1" />
      <RButton
        size="small"
        variant="outlined"
        color="primary"
        prepend-icon="mdi-playlist-plus"
        :disabled="activeCount === 0"
        @click="saveAsSmartCollection"
      >
        {{ t("collection.save-as-smart") }}
      </RButton>
    </template>

    <FilterDrawerPanel
      :value="panelValue"
      :options="panelOptions"
      @bool="setBool"
      @platform-ids="setPlatformIds"
      @platforms-logic="setPlatformsLogic"
      @selected="setSelected"
      @logic="setLogic"
      @length="setLength"
    />

    <template #footer>
      <RButton
        variant="outlined"
        prepend-icon="mdi-restore"
        :disabled="activeCount === 0"
        @click="resetAll"
      >
        {{ t("platform.reset-filters") }}
      </RButton>
      <div style="flex: 1" />
      <RButton variant="flat" color="primary" @click="close">
        {{ t("common.close") }}
      </RButton>
    </template>
  </RDrawer>
</template>
