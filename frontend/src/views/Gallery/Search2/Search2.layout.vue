<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useBreakpoint } from "@/composables/useBreakpoint";
import { useEscapable } from "@/composables/useEscapable";
import { RButton } from "@/lib";
import { focusFromInput } from "@/utils/autofocus";
import {
  SEARCH2_WAYPOINTS,
  type Search2LayoutEmits,
  type Search2LayoutProps,
  type Search2Waypoint,
} from "@/views/Gallery/Search2/Search2.layout";
import {
  SEARCH2_WAYPOINT_ATTRIBUTE,
  SEARCH2_WAYPOINT_KEYSHORTCUTS,
  useSearch2Waypoints,
} from "@/views/Gallery/Search2/Search2.waypoints";

defineOptions({ inheritAttrs: false });

const props = defineProps<Search2LayoutProps>();

const emit = defineEmits<Search2LayoutEmits>();

const { t } = useI18n();
const { xs } = useBreakpoint();

const root = useTemplateRef<HTMLElement>("root");

const advancedSearchRevealed = computed(
  () => props.advancedSearchStatus === "revealed",
);
const advancedSearchCoversGames = computed(
  () => xs.value && advancedSearchRevealed.value,
);

const reachable = computed<readonly Search2Waypoint[]>(() =>
  SEARCH2_WAYPOINTS.filter(
    (waypoint) =>
      (waypoint !== "advancedSearch" || advancedSearchRevealed.value) &&
      (waypoint !== "games" || !advancedSearchCoversGames.value),
  ),
);

const waypoints = useSearch2Waypoints(root, reachable, (waypoint) =>
  emit("waypoint", waypoint),
);

function waypointAttrs(waypoint: Search2Waypoint) {
  return {
    [SEARCH2_WAYPOINT_ATTRIBUTE]: waypoint,
    tabindex: -1,
    "aria-keyshortcuts": SEARCH2_WAYPOINT_KEYSHORTCUTS,
  };
}

function closeAdvancedSearch(): void {
  emit("closeAdvancedSearch");
}

useEscapable(advancedSearchCoversGames, closeAdvancedSearch, () =>
  waypoints.elementOf("advancedSearch"),
);

let focusBeforeAdvancedSearch: HTMLElement | null = null;

watch(advancedSearchCoversGames, async (covers) => {
  if (covers) {
    const active = document.activeElement;
    focusBeforeAdvancedSearch = active instanceof HTMLElement ? active : null;
    await nextTick();
    waypoints.goTo("advancedSearch");
    return;
  }
  await nextTick();
  if (document.activeElement === document.body) {
    focusFromInput(focusBeforeAdvancedSearch);
  }
  focusBeforeAdvancedSearch = null;
});
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    class="search2-layout"
    :class="`search2-layout--advanced-search-${advancedSearchStatus}`"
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
      class="search2-layout__waypoint search2-layout__advanced-search"
      :class="{
        'search2-layout__advanced-search--closable': advancedSearchCoversGames,
      }"
      :aria-label="t('gallery.advanced-search')"
    >
      <div
        v-if="advancedSearchCoversGames"
        class="search2-layout__advanced-search-bar"
      >
        <RButton
          icon="mdi-close"
          variant="text"
          :aria-label="t('common.close')"
          @click="closeAdvancedSearch"
        />
      </div>
      <component :is="advancedSearch" />
    </aside>
    <span
      v-if="advancedSearchRevealed"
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
  </div>
</template>

<style scoped>
.search2-layout {
  --search2-layout-advanced-search-w: 300px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-areas:
    "query"
    "games";
  height: 100%;
  min-height: 0;
}
.search2-layout--advanced-search-revealed {
  grid-template-columns: var(--search2-layout-advanced-search-w) minmax(0, 1fr);
  grid-template-areas:
    "query query"
    "advanced-search games";
}

.search2-layout__waypoint {
  position: relative;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
}
.search2-layout__advanced-search--closable {
  grid-template-rows: auto minmax(0, 1fr);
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
  --search2-layout-advanced-search-from: -12px;
  grid-area: advanced-search;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-inline-end: 1px solid var(--r-color-border);
  animation: search2-layout-advanced-search-in var(--r-motion-fast)
    var(--r-motion-ease-out);
}
.search2-layout__advanced-search:dir(rtl) {
  --search2-layout-advanced-search-from: 12px;
}
.search2-layout__advanced-search-bar {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  padding: var(--r-space-2);
  background: var(--r-color-bg);
}
.search2-layout__games {
  grid-area: games;
  min-width: 0;
  min-height: 0;
}

html[data-bp~="xs"] .search2-layout--advanced-search-revealed {
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    "query"
    "games";
}
html[data-bp~="xs"] .search2-layout__advanced-search {
  --search2-layout-advanced-search-from: -100%;
  grid-area: games;
  z-index: 1;
  background: var(--r-color-bg);
  border-inline-end: none;
  animation-duration: var(--r-motion-med);
}
html[data-bp~="xs"] .search2-layout__frame--advanced-search {
  grid-area: games;
}
html[data-bp~="xs"] .search2-layout__advanced-search:dir(rtl) {
  --search2-layout-advanced-search-from: 100%;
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
  .search2-layout__advanced-search {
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
