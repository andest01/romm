<script setup lang="ts">
import { computed } from "vue";
import {
  waypointsEngineAligned,
  waypointsEngineDistance,
  type WaypointsEngineRect,
} from "@/waypoints/engine/arrows/arrows";

type Direction = "right" | "down";

const props = defineProps<{
  direction: Direction;
  from: number;
  candidates: number;
}>();

const FIELD = 400;
const BOX = 80;
const GAP = 12;

interface Place {
  along: number;
  size: number;
  across: number;
}

interface Box {
  name: string;
  rect: WaypointsEngineRect;
}

function rectAt(
  direction: Direction,
  { along, size, across }: Place,
): WaypointsEngineRect {
  return direction === "right"
    ? { top: along, bottom: along + size, left: across, right: across + BOX }
    : { left: along, right: along + size, top: across, bottom: across + BOX };
}

function styleOf({ rect }: Box): Record<string, string> {
  return {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.right - rect.left}px`,
    height: `${rect.bottom - rect.top}px`,
  };
}

const source = computed<Box>(() => ({
  name: "From",
  rect: rectAt(props.direction, { along: props.from, size: 60, across: 0 }),
}));

const neighbors = computed(() => {
  const size = (FIELD - GAP * (props.candidates - 1)) / props.candidates;
  return Array.from({ length: props.candidates }, (_, i) => {
    const rect = rectAt(props.direction, {
      along: i * (size + GAP),
      size,
      across: FIELD - BOX,
    });
    return {
      name: `Area ${i + 1}`,
      rect,
      distance: Math.round(
        waypointsEngineDistance(source.value.rect, props.direction, rect),
      ),
    };
  });
});

const winner = computed(() =>
  waypointsEngineAligned(
    source.value.rect,
    props.direction,
    neighbors.value.map(({ name, rect }) => ({ waypoint: name, rect })),
  ),
);

const centre = computed(() => {
  const { rect } = source.value;
  return props.direction === "right"
    ? { top: `${(rect.top + rect.bottom) / 2}px`, left: "0", width: "100%" }
    : { left: `${(rect.left + rect.right) / 2}px`, top: "0", height: "100%" };
});

const fieldStyle = { "--engine-alignment-field": `${FIELD}px` };
</script>

<template>
  <div class="engine-alignment">
    <p>
      Move the from box with Controls. The line is its centre: the neighbor
      whose band holds it wins, and a tie goes to the first. Each neighbor shows
      its distance from the line.
    </p>
    <div
      class="engine-alignment__field"
      role="img"
      :aria-label="`Crossing lands on ${winner ?? 'nothing'}`"
      :style="fieldStyle"
    >
      <div
        class="engine-alignment__centre"
        :data-direction="props.direction"
        :style="centre"
      ></div>
      <div
        class="engine-alignment__box"
        data-role="from"
        :style="styleOf(source)"
      >
        From
      </div>
      <div
        v-for="box in neighbors"
        :key="box.name"
        class="engine-alignment__box"
        :data-winner="box.name === winner"
        :style="styleOf(box)"
      >
        {{ box.name }}<br />{{ box.distance }} px
      </div>
    </div>
    <output aria-label="Result" aria-live="polite"
      >Crossing lands on {{ winner ?? "nothing" }}.</output
    >
  </div>
</template>

<style scoped src="@/waypoints/engine/alignment/alignment.story.css"></style>
