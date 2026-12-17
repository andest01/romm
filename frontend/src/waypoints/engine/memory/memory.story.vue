<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue";
import { focusFromInput } from "@/utils/autofocus";
import {
  waypointsEngineFirstFocusable,
  waypointsEngineRememberedIn,
} from "@/waypoints/engine/dom/dom";
import { useWaypointsEngineMemory } from "@/waypoints/engine/memory/memory";
import { WAYPOINTS_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

const props = defineProps<{ focusKeys: boolean }>();

const PATHS = [
  "shelf",
  "shelf.chrome",
  "shelf.content",
  "desk",
  "desk.content",
] as const;

const root = useTemplateRef<HTMLElement>("root");
const tiles = ref([1, 2, 3, 4, 5, 6]);
const generation = ref(0);
const tick = ref(0);
const log = ref("");

function labelOf(element: HTMLElement | null | undefined): string {
  return element?.textContent?.trim() ?? "—";
}

function rememberedLabel(element: HTMLElement | undefined): string {
  if (element === undefined) return "—";
  return element.isConnected ? labelOf(element) : `${labelOf(element)} (gone)`;
}

function elementOf(waypoint: string): HTMLElement | null {
  return (
    root.value?.querySelector<HTMLElement>(
      `[${WAYPOINTS_ATTRIBUTE}="${waypoint}"]`,
    ) ?? null
  );
}

function waypointOf(element: Element | null): string | null {
  return (
    element
      ?.closest(`[${WAYPOINTS_ATTRIBUTE}]`)
      ?.getAttribute(WAYPOINTS_ATTRIBUTE) ?? null
  );
}

const refresh = () => nextTick(() => tick.value++);

const memory = useWaypointsEngineMemory(root, {
  waypointOf,
  elementOf,
  lost: (waypoint) => {
    const area = elementOf(waypoint);
    if (area === null) return;
    const target =
      waypointsEngineRememberedIn(memory.recall(waypoint), area) ??
      waypointsEngineFirstFocusable(area) ??
      area;
    focusFromInput(target);
    log.value = `Focus vanished in ${waypoint}; re-entered at "${labelOf(target)}".`;
    void refresh();
  },
});

const rows = computed(() => {
  void tick.value;
  return PATHS.map((path) => {
    const remembered = memory.recall(path);
    const area = elementOf(path.split(".")[0] ?? path);
    return {
      path,
      remembered: rememberedLabel(remembered?.element),
      key: remembered?.key ?? "—",
      lands: labelOf(area && waypointsEngineRememberedIn(remembered, area)),
    };
  });
});

async function rerender(): Promise<void> {
  generation.value++;
  await refresh();
  log.value = "The shelf re-rendered: every tile is a new element now.";
}

function remove(tile: number, event: KeyboardEvent): void {
  if (event.key !== "Delete" && event.key !== "Backspace") return;
  tiles.value = tiles.value.filter((other) => other !== tile);
}
</script>

<template>
  <div class="engine-memory">
    <p>
      Click a control, then move around with Tab or the mouse. Each move updates
      the table: what the area remembers, the focus key it kept, and where
      coming back would land right now. Press Delete on a tile to remove it
      while it has focus.
    </p>
    <div ref="root" class="engine-memory__room" @focusin="refresh">
      <section data-waypoint="shelf" tabindex="-1" aria-label="Shelf">
        <h2>Shelf</h2>
        <header data-waypoint-zone="chrome">
          <button type="button">Sort</button>
          <button type="button">Filter</button>
        </header>
        <div class="engine-memory__tiles" data-waypoint-zone="content">
          <button
            v-for="tile in tiles"
            :key="`${tile}-${generation}`"
            type="button"
            :data-focus-key="props.focusKeys ? `tile-${tile}` : undefined"
            @keydown="remove(tile, $event)"
          >
            Tile {{ tile }}
          </button>
        </div>
      </section>
      <section data-waypoint="desk" tabindex="-1" aria-label="Desk">
        <h2>Desk</h2>
        <div class="engine-memory__tiles" data-waypoint-zone="content">
          <button type="button">Notes</button>
          <button type="button">Lamp</button>
          <button type="button">Pen</button>
        </div>
      </section>
    </div>
    <div class="engine-memory__actions">
      <button type="button" @click="rerender">Re-render the shelf</button>
    </div>
    <table aria-label="Memory">
      <thead>
        <tr>
          <th>Path</th>
          <th>Remembers</th>
          <th>Focus key</th>
          <th>Coming back lands on</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.path">
          <td>{{ row.path }}</td>
          <td>{{ row.remembered }}</td>
          <td>{{ row.key }}</td>
          <td>{{ row.lands }}</td>
        </tr>
      </tbody>
    </table>
    <output aria-label="Log" aria-live="polite">{{ log }}</output>
  </div>
</template>

<style scoped src="@/waypoints/engine/memory/memory.story.css"></style>
