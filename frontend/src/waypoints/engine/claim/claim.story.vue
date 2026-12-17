<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import {
  popEscapable,
  pushEscapable,
  type EscapableEntry,
} from "@/lib/overlays/RDialog/escapeStack";
import {
  waypointsEngineArrowVerdict,
  type WaypointsEngineArrowKept,
} from "@/waypoints/engine/arrows/arrows";

const props = defineProps<{ overlay: boolean }>();

const KEPT = {
  notArrow: "not an arrow key",
  claimedElsewhere: "another handler already took it",
  modified: "a modifier key is held",
  caret: "the caret is not at the edge of the text yet",
  multiline: "a textarea keeps up and down for its lines",
  widget: "the control uses arrows itself",
  focusgroup: "a focusgroup moves focus inside itself",
  overlay: "an overlay is open and this control is under it",
} as const satisfies Record<WaypointsEngineArrowKept, string>;

const root = useTemplateRef<HTMLElement>("root");
const panel = useTemplateRef<HTMLElement>("panel");
const open = ref(false);
const verdict = ref<{ text: string; claimed: boolean } | null>(null);

const entry: EscapableEntry = {
  close: () => {
    open.value = false;
  },
  persistent: false,
  panel: () => panel.value,
};

watch(
  () => props.overlay,
  (overlay) => {
    open.value = overlay;
  },
  { immediate: true },
);
watch(
  open,
  (isOpen) => {
    if (isOpen) pushEscapable(entry);
    else popEscapable(entry);
  },
  { immediate: true },
);
watch(root, (element, previous) => {
  previous?.removeEventListener("keydown", read, true);
  element?.addEventListener("keydown", read, true);
});
onBeforeUnmount(() => {
  popEscapable(entry);
  root.value?.removeEventListener("keydown", read, true);
});

function nameOf(element: HTMLElement): string {
  return (
    element.getAttribute("aria-label") ??
    element.closest("label")?.firstChild?.textContent?.trim() ??
    element.textContent?.trim() ??
    element.tagName.toLowerCase()
  );
}

function read(event: KeyboardEvent): void {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return;
  const result = waypointsEngineArrowVerdict(event, active);
  if (!result.claimed && result.kept === "notArrow") return;
  const on = `${event.key} on "${nameOf(active)}"`;
  verdict.value = result.claimed
    ? {
        claimed: true,
        text: `${on}: waypoints takes it and moves ${result.direction}.`,
      }
    : {
        claimed: false,
        text: `${on}: left alone, because ${KEPT[result.kept]}.`,
      };
}
</script>

<template>
  <div ref="root" class="engine-claim">
    <p>
      Focus a control and press an arrow key. Try the text field with the caret
      in the middle, then at either end. Hold Shift, or open the overlay in
      Controls. Nothing moves here: the readout says what waypoints would do.
    </p>
    <div class="engine-claim__controls">
      <label for="engine-claim-text"
        >Text field<input id="engine-claim-text" value="Hello there"
      /></label>
      <label for="engine-claim-notes"
        >Notes<textarea id="engine-claim-notes" rows="2">
Two lines of notes</textarea>
      </label>
      <label for="engine-claim-select"
        >Select<select id="engine-claim-select">
          <option>One</option>
          <option>Two</option>
        </select></label
      >
      <div>
        <span>Slider</span>
        <div
          role="slider"
          tabindex="0"
          aria-label="Volume"
          aria-valuenow="5"
          aria-valuemin="0"
          aria-valuemax="10"
        >
          Volume 5
        </div>
      </div>
      <div>
        <span>Toolbar with focusgroup</span>
        <div focusgroup>
          <button type="button">Bold</button>
          <button type="button">Italic</button>
        </div>
      </div>
      <div>
        <span>Plain button</span>
        <button type="button">Share</button>
      </div>
    </div>
    <div
      v-if="open"
      ref="panel"
      class="engine-claim__overlay"
      role="dialog"
      aria-label="Overlay"
    >
      <button type="button">Inside the overlay</button>
    </div>
    <output
      :data-claimed="verdict?.claimed"
      aria-label="Verdict"
      aria-live="polite"
    >
      {{ verdict?.text ?? "Press an arrow on any control." }}
    </output>
  </div>
</template>

<style scoped src="@/waypoints/engine/claim/claim.story.css"></style>
