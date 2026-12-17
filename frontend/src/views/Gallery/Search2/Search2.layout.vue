<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { useBreakpoint } from "@/composables/useBreakpoint";
import { SPATIAL_NAV_MANUAL_ATTRIBUTE } from "@/composables/useSpatialNav";
import { RButton } from "@/lib";
import { useSearch2Back } from "@/views/Gallery/Search2/Search2.back";
import {
  SEARCH2_WAYPOINTS,
  type Search2LayoutEmits,
  type Search2LayoutProps,
  type Search2Waypoint,
} from "@/views/Gallery/Search2/Search2.layout";
import {
  SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS,
  search2LayoutView,
  search2LayoutViewDetailsHidden,
  search2LayoutViewDetailsSwap,
} from "@/views/Gallery/Search2/Search2.layout.view";
import { useSearch2Panels } from "@/views/Gallery/Search2/Search2.panels";
import {
  SEARCH2_DETAILS_VIEWS,
  type Search2DetailsView,
} from "@/views/Gallery/Search2/details/details";
import { useWaypoints } from "@/waypoints/waypoints.engine";
import { useWaypointsFeel } from "@/waypoints/waypoints.feel";
import { WAYPOINTS_ZONE_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

// eslint-disable-next-line vue/max-props -- the layout is the composition root; regroup its props with the state shape
const props = defineProps<Search2LayoutProps>();

const emit = defineEmits<Search2LayoutEmits>();

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const breakpoint = useBreakpoint();

const root = useTemplateRef<HTMLElement>("root");

const view = computed(() =>
  search2LayoutView(props, {
    xs: breakpoint.xs.value,
    smAndDown: breakpoint.smAndDown.value,
  }),
);
const detailsHidden = computed(() =>
  search2LayoutViewDetailsHidden(props.selectedDetail),
);
const detailsSwap = computed(() =>
  search2LayoutViewDetailsSwap(props.selectedDetail),
);
const waypointAttrs = SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS;
const matrix = computed(() => view.value.matrix);
const advancedSearchRevealed = computed(
  () => view.value.advancedSearchRevealed,
);
const detailsRevealed = computed(() => view.value.detailsRevealed);
const advancedSearchPanel = computed(() => view.value.panels.advancedSearch);
const detailsPanel = computed(() => view.value.panels.details);

const closeAdvancedSearch = () => emit("closeAdvancedSearch");
const closeDetails = () => emit("closeDetails");
const selectDetail = (view: Search2DetailsView) => emit("selectDetail", view);

const waypoints = useWaypoints<Search2Waypoint>(root, matrix, {
  order: SEARCH2_WAYPOINTS,
  arrive: (waypoint) => emit("waypoint", waypoint),
  panels: { advancedSearch: advancedSearchPanel, details: detailsPanel },
  home: () => view.value.home,
});

useWaypointsFeel(root);

useSearch2Back(root, waypoints, {
  queryText: () => props.queryText,
  closeAdvancedSearch,
  closeDetails,
  clearQuery: () => emit("clearQuery"),
});

useSearch2Panels(root, waypoints, {
  covers: {
    advancedSearch: computed(() => view.value.covers.advancedSearch),
    details: computed(() => view.value.covers.details),
  },
  toggle: {
    advancedSearch: () => emit("toggleAdvancedSearch"),
    details: () => emit("toggleDetails"),
  },
  close: { advancedSearch: closeAdvancedSearch, details: closeDetails },
});
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    :[SPATIAL_NAV_MANUAL_ATTRIBUTE]="''"
    class="search2-layout"
    :class="view.classes"
  >
    <div
      v-bind="waypointAttrs.query"
      role="search"
      class="search2-layout__waypoint search2-layout__query"
    >
      <component :is="query" />
    </div>
    <span
      class="search2-layout__frame search2-layout__frame--query"
      aria-hidden="true"
    />
    <aside
      v-if="advancedSearchRevealed"
      v-bind="waypointAttrs.advancedSearch"
      :hidden="view.advancedSearchHidden"
      class="search2-layout__waypoint search2-layout__advanced-search"
      :aria-label="t('gallery.advanced-search')"
    >
      <header
        class="search2-layout__panel-header"
        :[WAYPOINTS_ZONE_ATTRIBUTE]="'chrome'"
      >
        <RButton
          icon="mdi-close"
          variant="text"
          :aria-label="t('common.close')"
          @click="closeAdvancedSearch"
        />
      </header>
      <div
        class="search2-layout__panel-body"
        :[WAYPOINTS_ZONE_ATTRIBUTE]="'content'"
      >
        <component :is="advancedSearch" />
      </div>
    </aside>
    <span
      v-if="view.advancedSearchShown"
      class="search2-layout__frame search2-layout__frame--advanced-search"
      aria-hidden="true"
    />
    <section
      v-bind="waypointAttrs.games"
      class="search2-layout__waypoint search2-layout__games"
      :aria-label="t('common.games')"
    >
      <component :is="games" />
    </section>
    <span
      class="search2-layout__frame search2-layout__frame--games"
      aria-hidden="true"
    />
    <aside
      v-if="detailsRevealed"
      v-bind="waypointAttrs.details"
      class="search2-layout__waypoint search2-layout__details"
      :aria-label="t('common.details')"
    >
      <header
        class="search2-layout__panel-header"
        :[WAYPOINTS_ZONE_ATTRIBUTE]="'chrome'"
      >
        <div role="group" class="search2-layout__panel-swap">
          <RButton
            v-for="option in detailsSwap"
            :key="option.id"
            :prepend-icon="option.icon"
            variant="text"
            size="small"
            :active="option.active"
            :aria-pressed="option.active"
            @click="selectDetail(option.id)"
          >
            {{ t(option.labelKey) }}
          </RButton>
        </div>
        <RButton
          icon="mdi-close"
          variant="text"
          :aria-label="t('common.close')"
          @click="closeDetails"
        />
      </header>
      <div
        class="search2-layout__panel-body"
        :[WAYPOINTS_ZONE_ATTRIBUTE]="'content'"
      >
        <div
          v-for="detail in SEARCH2_DETAILS_VIEWS"
          :key="detail"
          :hidden="detailsHidden[detail]"
          class="search2-layout__details-view"
          :data-search2-details-view="detail"
        >
          <component :is="details[detail]" />
        </div>
      </div>
    </aside>
    <span
      v-if="detailsRevealed"
      class="search2-layout__frame search2-layout__frame--details"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/Search2.layout.css"></style>
