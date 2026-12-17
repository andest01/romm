<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  type FilterDrawerPanelBool,
  type FilterDrawerPanelEmits,
  type FilterDrawerPanelProps,
  type FilterDrawerPanelSection,
  type FilterDrawerPanelTri,
  FILTER_DRAWER_PANEL_SECTIONS,
  filterDrawerPanelBools,
  filterDrawerPanelHasLength,
  filterDrawerPanelItems,
  filterDrawerPanelLengthBound,
  filterDrawerPanelLengthInput,
  filterDrawerPanelTri,
  filterDrawerPanelTriBool,
} from "@/components/Gallery/FilterDrawer.panel";
import PlatformSelect from "@/components/shared/PlatformSelect.vue";
import { RIcon, RSelect, RSegmentedControl, RTextField } from "@/lib";
import type {
  FilterLogicOperator,
  PlatformFilterLogic,
} from "@/stores/galleryFilter";
import { romStatusMap, type PlayingStatus } from "@/utils";
import { METADATA_PROVIDER_FILTER_OPTIONS } from "@/utils/metadataProviders";
import { releaseTypeLabel } from "@/utils/releaseTypes";
import { NO_STATUS_FILTER } from "@/utils/romStatus";

const props = defineProps<FilterDrawerPanelProps>();

const emit = defineEmits<FilterDrawerPanelEmits>();

const { t } = useI18n();

const providerLabels = new Map(
  METADATA_PROVIDER_FILTER_OPTIONS.map((p) => [p.value, p.title]),
);

const statusTitle = (raw: string): string => {
  if (raw === NO_STATUS_FILTER) return t("rom.status-none");
  const entry = romStatusMap[raw as PlayingStatus];
  return entry ? t(entry.i18nKey) : raw;
};

function titleOf(section: FilterDrawerPanelSection, raw: string): string {
  if (section.title === "status") return statusTitle(raw);
  if (section.title === "releaseType") return releaseTypeLabel(raw, t);
  if (section.title === "provider") return providerLabels.get(raw) ?? raw;
  return raw;
}

const boolFilters = computed(() =>
  filterDrawerPanelBools(props.options.showOwnedOnSteam),
);

function triItems(cfg: FilterDrawerPanelBool) {
  return [
    {
      id: "all" as const,
      icon: "mdi-circle-outline",
      ariaLabel: t("platform.show-all"),
      title: t("common.all"),
    },
    {
      id: "yes" as const,
      icon: cfg.yesIcon,
      ariaLabel: t(cfg.yesAria),
      title: t(cfg.yesAria),
    },
    {
      id: "no" as const,
      icon: cfg.noIcon,
      ariaLabel: t(cfg.noAria),
      title: t(cfg.noAria),
    },
  ];
}

const multiSections = computed(() =>
  FILTER_DRAWER_PANEL_SECTIONS.map((section) => ({
    section,
    items: filterDrawerPanelItems(section.id, props.options.items).map(
      (raw) => ({ title: titleOf(section, raw), value: raw }),
    ),
    loading: props.options.loading && !section.fixedItems,
  })),
);

const LOGIC_ITEMS = computed(() => [
  {
    id: "any" as const,
    icon: "mdi-set-all",
    ariaLabel: t("platform.match-any-logic"),
    title: t("platform.match-any-logic"),
  },
  {
    id: "all" as const,
    icon: "mdi-set-center",
    ariaLabel: t("platform.match-all-logic"),
    title: t("platform.match-all-logic"),
  },
  {
    id: "none" as const,
    icon: "mdi-set-none",
    ariaLabel: t("platform.match-none-logic"),
    title: t("platform.match-none-logic"),
  },
]);

const PLATFORM_LOGIC_ITEMS = computed(() =>
  LOGIC_ITEMS.value.filter(
    (item): item is typeof item & { id: PlatformFilterLogic } =>
      item.id !== "all",
  ),
);

const hasLengthFilter = computed(() => filterDrawerPanelHasLength(props.value));

function setLengthMin(raw: string) {
  emit("length", filterDrawerPanelLengthBound(raw), props.value.lengthMaxHours);
}

function setLengthMax(raw: string) {
  emit("length", props.value.lengthMinHours, filterDrawerPanelLengthBound(raw));
}
</script>

<template>
  <!-- ── Boolean tri-state filters ────────────────────────── -->
  <section class="r-fd__section">
    <h3 class="r-fd__heading">
      {{ t("platform.properties") }}
    </h3>
    <div class="r-fd__bool-rows">
      <div
        v-for="cfg in boolFilters"
        :key="cfg.id"
        class="r-fd__bool-row"
        :class="{ 'r-fd__bool-row--on': value.bools[cfg.id] !== null }"
      >
        <span class="r-fd__bool-label">
          <RIcon :icon="cfg.icon" size="16" />
          <span>{{ t(cfg.label) }}</span>
        </span>
        <RSegmentedControl
          :model-value="filterDrawerPanelTri(value.bools[cfg.id])"
          :items="triItems(cfg)"
          size="small"
          @update:model-value="
            (v: FilterDrawerPanelTri) =>
              emit('bool', cfg.id, filterDrawerPanelTriBool(v))
          "
        />
      </div>
    </div>
  </section>

  <!-- ── Attributes: multi-selects + logic toggle ────────── -->
  <section class="r-fd__section">
    <h3 class="r-fd__heading">{{ t("platform.attributes") }}</h3>
    <div class="r-fd__multi-rows">
      <div v-if="options.showPlatforms" class="r-fd__multi-row">
        <PlatformSelect
          :model-value="value.platformIds"
          :items="options.platforms"
          multiple
          clearable
          hide-details
          promote-filled
          prefix-label="stacked"
          :placeholder="t('common.all-platforms')"
          class="r-fd__multi-select"
          @update:model-value="(ids: number[]) => emit('platformIds', ids)"
        >
          <template #prefix-label>
            <RIcon icon="mdi-monitor" size="14" />
            {{ t("common.platforms") }}
          </template>
        </PlatformSelect>
        <RSegmentedControl
          :model-value="value.platformsLogic"
          :items="PLATFORM_LOGIC_ITEMS"
          size="small"
          class="r-fd__logic"
          @update:model-value="
            (v: PlatformFilterLogic) => emit('platformsLogic', v)
          "
        />
      </div>
      <div
        v-for="s in multiSections"
        :key="s.section.id"
        class="r-fd__multi-row"
      >
        <RSelect
          :model-value="value.selected[s.section.id]"
          :items="s.items"
          multiple
          searchable
          clearable
          hide-details
          :loading="s.loading"
          prefix-label="stacked"
          class="r-fd__multi-select"
          @update:model-value="
            (v) => emit('selected', s.section.id, v as string[])
          "
        >
          <template #prefix-label>
            <RIcon :icon="s.section.icon" size="14" />
            {{ t(s.section.label) }}
          </template>
          <template v-if="s.loading" #no-data>
            {{ t("common.loading") }}
          </template>
        </RSelect>
        <RSegmentedControl
          :model-value="value.logic[s.section.id]"
          :items="LOGIC_ITEMS"
          size="small"
          class="r-fd__logic"
          @update:model-value="
            (v: FilterLogicOperator) => emit('logic', s.section.id, v)
          "
        />
      </div>
    </div>
  </section>

  <!-- ── Game length ─────────────────────────────────────── -->
  <section class="r-fd__section">
    <h3 class="r-fd__heading">
      {{ t("platform.game-length") }}
    </h3>
    <div class="r-fd__length-row">
      <RTextField
        :model-value="filterDrawerPanelLengthInput(value.lengthMinHours)"
        type="number"
        hide-details
        prefix-label="stacked"
        :placeholder="t('platform.length-any')"
        @update:model-value="setLengthMin"
      >
        <template #prefix-label>
          <RIcon icon="mdi-timer-outline" size="14" />
          {{ t("platform.length-from-hours") }}
        </template>
      </RTextField>
      <RTextField
        :model-value="filterDrawerPanelLengthInput(value.lengthMaxHours)"
        type="number"
        hide-details
        prefix-label="stacked"
        :placeholder="t('platform.length-any')"
        @update:model-value="setLengthMax"
      >
        <template #prefix-label>
          <RIcon icon="mdi-timer-outline" size="14" />
          {{ t("platform.length-to-hours") }}
        </template>
      </RTextField>
    </div>
    <p v-if="hasLengthFilter" class="r-fd__length-note">
      {{ t("platform.length-hides-unknown") }}
    </p>
  </section>
</template>

<style scoped>
.r-fd__section {
  padding: 14px 0;
  border-bottom: 1px solid var(--r-color-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.r-fd__section:first-of-type {
  padding-top: 0;
}
.r-fd__section:last-of-type {
  border-bottom: 0;
  padding-bottom: 0;
}

.r-fd__heading {
  margin: 0;
  padding: 0 2px;
  font-size: 10px;
  font-weight: var(--r-font-weight-bold);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--r-color-fg-muted);
}

/* ── Boolean rows ────────────────────────────────────────────── */
.r-fd__bool-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.r-fd__bool-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  /* The negative margin widens the "on" highlight without moving the content. */
  margin-inline: -8px;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background var(--r-motion-fast) var(--r-motion-ease-out);
}
.r-fd__bool-row--on {
  background: color-mix(in srgb, var(--r-color-brand-primary) 8%, transparent);
}
.r-fd__bool-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--r-color-fg-secondary);
  font-size: 13px;
  font-weight: var(--r-font-weight-medium);
}
.r-fd__bool-row--on .r-fd__bool-label {
  color: var(--r-color-brand-primary);
}

/* ── Multi-select rows ───────────────────────────────────────── */
/* Rows share one column grid so the selects line up even though the
   platforms toggle has one button fewer. */
.r-fd__multi-rows {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 8px;
  row-gap: 14px;
}
.r-fd__multi-row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: end;
}
/* Chrome and Edge below 117 ignore subgrid: size each row on its own. */
@supports not (grid-template-columns: subgrid) {
  .r-fd__multi-row {
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 8px;
  }
}
.r-fd__multi-select {
  min-width: 0;
}
/* ── Game length ─────────────────────────────────────────────── */
.r-fd__length-row {
  display: grid;
  /* `minmax(0, …)`: a number input's intrinsic width would floor a bare `1fr`. */
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.r-fd__length-note {
  margin: 0;
  padding: 0 2px;
  font-size: 11px;
  line-height: 1.4;
  color: var(--r-color-fg-muted);
}

.r-fd__logic {
  flex-shrink: 0;
  justify-self: end;
  /* Visually align with the select's field box (the stacked label
     sits above, so the row baseline is the field, not the label). */
}
</style>
