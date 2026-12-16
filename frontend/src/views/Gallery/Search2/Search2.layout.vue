<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { useBreakpoint } from "@/composables/useBreakpoint";
import { SPATIAL_NAV_MANUAL_ATTRIBUTE } from "@/composables/useSpatialNav";
import { RButton } from "@/lib";
import { useSearch2Back } from "@/views/Gallery/Search2/Search2.back";
import {
  SEARCH2_WAYPOINTS,
  type Search2LayoutCover,
  type Search2LayoutEmits,
  type Search2LayoutProps,
  type Search2LayoutStatus,
  type Search2Waypoint,
} from "@/views/Gallery/Search2/Search2.layout";
import { search2NavigationMatrixFor } from "@/views/Gallery/Search2/Search2.navigation";
import { useSearch2Panels } from "@/views/Gallery/Search2/Search2.panels";
import { SEARCH2_DETAILS_VIEWS } from "@/views/Gallery/Search2/details/details";
import {
  WAYPOINTS_KEYSHORTCUTS,
  useWaypoints,
} from "@/waypoints/waypoints.engine";
import { useWaypointsFeel } from "@/waypoints/waypoints.feel";
import {
  WAYPOINTS_ATTRIBUTE,
  WAYPOINTS_ZONE_ATTRIBUTE,
} from "@/waypoints/waypoints.matrix";

defineOptions({ inheritAttrs: false });

const props = defineProps<Search2LayoutProps>();

const emit = defineEmits<Search2LayoutEmits>();

const { t } = useI18n();
const { xs, smAndDown } = useBreakpoint();

const root = useTemplateRef<HTMLElement>("root");

const detailsRevealed = computed(() => props.detailsStatus === "revealed");
const detailsCoversGames = computed(
  () => smAndDown.value && detailsRevealed.value,
);
const advancedSearchRevealed = computed(
  () => props.advancedSearchStatus === "revealed",
);
const advancedSearchShown = computed(
  () => advancedSearchRevealed.value && !detailsCoversGames.value,
);
const advancedSearchCoversGames = computed(
  () => xs.value && advancedSearchShown.value,
);

const cover = computed<Search2LayoutCover>(() => {
  if (detailsCoversGames.value) return "details";
  if (advancedSearchCoversGames.value) return "advancedSearch";
  return "none";
});

const shownStatus = (shown: boolean): Search2LayoutStatus =>
  shown ? "revealed" : "hidden";

const matrix = computed(() =>
  search2NavigationMatrixFor({
    cover: cover.value,
    advancedSearchShown: advancedSearchShown.value,
    detailsRevealed: detailsRevealed.value,
  }),
);

const closeAdvancedSearch = () => emit("closeAdvancedSearch");
const closeDetails = () => emit("closeDetails");

const waypoints = useWaypoints<Search2Waypoint>(root, matrix, {
  order: SEARCH2_WAYPOINTS,
  arrive: (waypoint) => emit("waypoint", waypoint),
  panels: { advancedSearch: advancedSearchRevealed, details: detailsRevealed },
  home: () => (cover.value === "none" ? "games" : cover.value),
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
    advancedSearch: advancedSearchCoversGames,
    details: detailsCoversGames,
  },
  toggle: {
    advancedSearch: () => emit("toggleAdvancedSearch"),
    details: () => emit("toggleDetails"),
  },
  close: { advancedSearch: closeAdvancedSearch, details: closeDetails },
});

function waypointAttrs(waypoint: Search2Waypoint) {
  return {
    [WAYPOINTS_ATTRIBUTE]: waypoint,
    tabindex: -1,
    "aria-keyshortcuts": WAYPOINTS_KEYSHORTCUTS,
  };
}
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    :[SPATIAL_NAV_MANUAL_ATTRIBUTE]="''"
    class="search2-layout"
    :class="[
      `search2-layout--advanced-search-${shownStatus(advancedSearchShown)}`,
      `search2-layout--details-${detailsStatus}`,
    ]"
  >
    <div
      v-bind="waypointAttrs('query')"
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
      v-bind="waypointAttrs('advancedSearch')"
      :hidden="!advancedSearchShown"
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
      v-if="advancedSearchShown"
      class="search2-layout__frame search2-layout__frame--advanced-search"
      aria-hidden="true"
    />
    <section
      v-bind="waypointAttrs('games')"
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
      v-bind="waypointAttrs('details')"
      class="search2-layout__waypoint search2-layout__details"
      :aria-label="t('common.details')"
    >
      <header
        class="search2-layout__panel-header"
        :[WAYPOINTS_ZONE_ATTRIBUTE]="'chrome'"
      >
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
          v-for="view in SEARCH2_DETAILS_VIEWS"
          :key="view"
          :hidden="view !== selectedDetail"
          class="search2-layout__details-view"
          :data-search2-details-view="view"
        >
          <component :is="details[view]" />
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

<style scoped>
.search2-layout {
  --search2-layout-advanced-search-w: 300px;
  --search2-layout-details-w: 360px;
  --search2-layout-advanced-search-col: 0px;
  --search2-layout-details-col: 0px;
  display: grid;
  grid-template-columns:
    var(--search2-layout-advanced-search-col)
    minmax(0, 1fr)
    var(--search2-layout-details-col);
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-areas:
    "advanced-search query details"
    "advanced-search games details";
  height: 100%;
  min-height: 0;
  overflow-x: clip;
}
.search2-layout--advanced-search-revealed {
  --search2-layout-advanced-search-col: var(--search2-layout-advanced-search-w);
}
.search2-layout--details-revealed {
  --search2-layout-details-col: var(--search2-layout-details-w);
}

.search2-layout__waypoint {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
}
.search2-layout__waypoint[hidden] {
  display: none;
}
.search2-layout__advanced-search,
.search2-layout__details {
  grid-template-rows: subgrid;
}
.search2-layout__panel-header {
  grid-row: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: var(--r-space-2);
  border-block-end: 1px solid var(--r-color-border);
}
.search2-layout__panel-body {
  grid-row: 2;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.search2-layout__waypoint:focus-visible {
  outline-offset: calc(-1 * var(--r-focus-ring-width));
}
.search2-layout__waypoint::after {
  content: "";
  position: absolute;
  z-index: 1;
  inset: 0;
  pointer-events: none;
  background: color-mix(in srgb, var(--r-color-brand-primary) 14%, transparent);
  opacity: 0;
}
.search2-layout__waypoint:focus-visible::after {
  animation: search2-layout-arrive var(--r-motion-slow) var(--r-motion-ease-out);
}
.search2-layout {
  --search2-layout-frame-w: 3px;
  --search2-layout-frame-corner: 24px;
  --search2-layout-frame-ring: color-mix(
    in srgb,
    var(--r-color-brand-primary) 60%,
    transparent
  );
  --search2-layout-frame-glow: color-mix(
    in srgb,
    var(--r-color-brand-primary) 22%,
    transparent
  );
  --search2-layout-unfocused-opacity: 0.62;
  isolation: isolate;
}
html[data-input="pad"] .search2-layout {
  --search2-layout-frame-w: 4px;
  --search2-layout-frame-corner: 32px;
}
.search2-layout__waypoint {
  isolation: isolate;
  transition: opacity var(--r-motion-fast) var(--r-motion-ease-out);
}
.search2-layout__frame {
  position: relative;
  z-index: 2;
  pointer-events: none;
  border-radius: var(--r-radius-md);
  box-shadow:
    inset 0 0 0 1px var(--search2-layout-frame-ring),
    inset 0 0 28px var(--search2-layout-frame-glow);
  opacity: 0;
  scale: 0.985;
  transition:
    opacity var(--r-motion-fast) var(--r-motion-ease-out),
    scale var(--r-motion-fast) var(--r-motion-ease-out);
}
.search2-layout__frame::after {
  --search2-layout-frame-corner-mask: linear-gradient(black, black) no-repeat;
  content: "";
  position: absolute;
  inset: 0;
  border: var(--search2-layout-frame-w) solid var(--r-color-brand-primary);
  border-radius: inherit;
  mask:
    var(--search2-layout-frame-corner-mask) top left,
    var(--search2-layout-frame-corner-mask) top right,
    var(--search2-layout-frame-corner-mask) bottom left,
    var(--search2-layout-frame-corner-mask) bottom right;
  mask-size: var(--search2-layout-frame-corner)
    var(--search2-layout-frame-corner);
}
html[data-input="key"]
  .search2-layout:has(.search2-layout__waypoint:focus-within)
  .search2-layout__waypoint:not(:focus-within),
html[data-input="pad"]
  .search2-layout:has(.search2-layout__waypoint:focus-within)
  .search2-layout__waypoint:not(:focus-within) {
  opacity: var(--search2-layout-unfocused-opacity);
}
.search2-layout__frame--query {
  grid-area: query;
}
.search2-layout__frame--advanced-search {
  grid-area: advanced-search;
}
.search2-layout__frame--games {
  grid-area: games;
}
.search2-layout__frame--details {
  grid-area: details;
}
html[data-input="key"]
  .search2-layout__waypoint:focus-within
  + .search2-layout__frame,
html[data-input="pad"]
  .search2-layout__waypoint:focus-within
  + .search2-layout__frame {
  opacity: 1;
  scale: 1;
}

.search2-layout__query {
  grid-area: query;
}
.search2-layout__advanced-search {
  --search2-layout-advanced-search-from: -100%;
  grid-area: advanced-search;
  min-height: 0;
  border-inline-end: 1px solid var(--r-color-border);
  animation: search2-layout-advanced-search-in var(--r-motion-med)
    var(--r-motion-ease-out);
}
.search2-layout__advanced-search:dir(rtl) {
  --search2-layout-advanced-search-from: 100%;
}
.search2-layout__games {
  grid-area: games;
  min-width: 0;
  min-height: 0;
}
.search2-layout__details {
  --search2-layout-details-from: 100%;
  grid-area: details;
  min-height: 0;
  border-inline-start: 1px solid var(--r-color-border);
  animation: search2-layout-details-in var(--r-motion-med)
    var(--r-motion-ease-out);
}
.search2-layout__details:dir(rtl) {
  --search2-layout-details-from: -100%;
}
.search2-layout__details-view {
  min-width: 0;
  min-height: 0;
}

html[data-bp~="sm-and-down"] .search2-layout--details-revealed {
  --search2-layout-details-col: 0px;
}
html[data-bp~="sm-and-down"] .search2-layout__details {
  grid-area: games;
  grid-template-rows: auto minmax(0, 1fr);
  z-index: 1;
  background: var(--r-color-bg);
  border-inline-start: none;
}
html[data-bp~="sm-and-down"] .search2-layout__frame--details {
  grid-area: games;
}
html[data-bp~="sm-and-down"]
  .search2-layout--details-revealed
  .search2-layout__games {
  visibility: hidden;
  transition: visibility 0s linear var(--r-motion-med);
}

html[data-bp~="xs"] .search2-layout--advanced-search-revealed {
  --search2-layout-advanced-search-col: 0px;
}
html[data-bp~="xs"] .search2-layout__advanced-search {
  grid-area: games;
  grid-template-rows: auto minmax(0, 1fr);
  z-index: 1;
  background: var(--r-color-bg);
  border-inline-end: none;
}
html[data-bp~="xs"] .search2-layout__frame--advanced-search {
  grid-area: games;
}
html[data-bp~="xs"]
  .search2-layout--advanced-search-revealed
  .search2-layout__games {
  visibility: hidden;
  transition: visibility 0s linear var(--r-motion-med);
}

@keyframes search2-layout-advanced-search-in {
  from {
    opacity: 0;
    translate: var(--search2-layout-advanced-search-from) 0;
  }
}

@keyframes search2-layout-details-in {
  from {
    opacity: 0;
    translate: var(--search2-layout-details-from) 0;
  }
}

@keyframes search2-layout-advanced-search-fade {
  from {
    opacity: 0;
  }
}

@keyframes search2-layout-arrive {
  from {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .search2-layout__advanced-search,
  .search2-layout__details {
    animation-name: search2-layout-advanced-search-fade;
  }
  .search2-layout__waypoint:focus-visible::after {
    animation: none;
  }
  .search2-layout__frame {
    scale: none;
  }
}
</style>
