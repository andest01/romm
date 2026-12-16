import type { WaypointsEntryRung } from "@/waypoints/waypoints.entry";

export type WaypointsTutorialKey =
  "here" | "lands" | "remembered" | "marked" | "zone" | "wall";

export interface WaypointsTutorialKeyEntry {
  label: string;
  meaning: string;
  drawn: string;
  color: string;
}

export const WAYPOINTS_TUTORIAL_KEY_ATTRIBUTE = "data-tutorial-key";

export const WAYPOINTS_TUTORIAL_STATE_ATTRIBUTE = "data-tutorial-state";

export const WAYPOINTS_TUTORIAL_KEY = {
  here: {
    label: "Here",
    meaning: "The area and zone that hold focus now.",
    drawn: "a filled cell",
    color: "var(--r-color-brand-primary-solid)",
  },
  lands: {
    label: "Lands next",
    meaning:
      "Where entering an area will put focus, as the entry ladder would pick it right now.",
    drawn: "a dashed box",
    color: "var(--r-color-info)",
  },
  remembered: {
    label: "Remembered",
    meaning: "The control a zone held last, waiting for you to come back.",
    drawn: "a solid ring",
    color: "var(--r-color-success)",
  },
  marked: {
    label: "Entry mark",
    meaning: "The control an area asks to be focused first.",
    drawn: "a corner flag",
    color: "var(--r-color-warning)",
  },
  zone: {
    label: "Zone",
    meaning:
      "A part of an area, chrome or content, and the plain first-control rungs that pick inside it.",
    drawn: "a dotted outline",
    color: "var(--r-color-fg-secondary)",
  },
  wall: {
    label: "Wall",
    meaning: "A press with nowhere to go.",
    drawn: "a heavy edge",
    color: "var(--r-color-danger)",
  },
} as const satisfies Record<WaypointsTutorialKey, WaypointsTutorialKeyEntry>;

export const WAYPOINTS_TUTORIAL_KEY_ORDER = [
  "here",
  "lands",
  "remembered",
  "marked",
  "zone",
  "wall",
] as const satisfies readonly WaypointsTutorialKey[];

export function waypointsTutorialRungKey(
  rung: WaypointsEntryRung,
): WaypointsTutorialKey {
  if (rung === "remembered") return "remembered";
  if (rung === "marked") return "marked";
  return "zone";
}

const keyColors = WAYPOINTS_TUTORIAL_KEY_ORDER.map(
  (key) =>
    `[${WAYPOINTS_TUTORIAL_KEY_ATTRIBUTE}="${key}"] { --key: ${WAYPOINTS_TUTORIAL_KEY[key].color}; }`,
).join("\n");

export const WAYPOINTS_TUTORIAL_STATE_KEYS = [
  "lands",
  "remembered",
  "marked",
] as const satisfies readonly WaypointsTutorialKey[];

const stateChips = WAYPOINTS_TUTORIAL_STATE_KEYS.map(
  (key) => `
  .tutorial-state__chip[${WAYPOINTS_TUTORIAL_KEY_ATTRIBUTE}="${key}"]::before { content: "${WAYPOINTS_TUTORIAL_KEY[key].label}" / ""; }
  [${WAYPOINTS_TUTORIAL_STATE_ATTRIBUTE}~="${key}"] .tutorial-state__chip[${WAYPOINTS_TUTORIAL_KEY_ATTRIBUTE}="${key}"] { display: inline-block; }`,
).join("");

const state = (key: WaypointsTutorialKey) =>
  `[${WAYPOINTS_TUTORIAL_STATE_ATTRIBUTE}~="${key}"]`;

export const WAYPOINTS_TUTORIAL_STATE_STYLES = `
  .tutorial-state { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 3px; height: 54px; overflow: hidden; }
  .tutorial-state__frame { position: absolute; inset: 5px; border: 2px dashed transparent; border-radius: 3px; pointer-events: none; }
  .tutorial-state__chip { display: none; padding: 0 5px; font-size: 11px; font-weight: 600; line-height: 16px; white-space: nowrap; color: var(--r-color-fg); background: var(--r-color-surface); border: 1px solid var(--r-color-border); border-inline-start: 4px solid var(--key); border-radius: 3px; }
  ${stateChips}
  ${state("lands")} .tutorial-state__frame { border-color: ${WAYPOINTS_TUTORIAL_KEY.lands.color}; }
  ${state("remembered")} { box-shadow: inset 0 0 0 3px ${WAYPOINTS_TUTORIAL_KEY.remembered.color}; }
  ${state("marked")} .tutorial-state__frame::after { content: ""; position: absolute; inset-block-start: -7px; inset-inline-end: -7px; border-style: solid; border-width: 0 16px 16px 0; border-color: transparent ${WAYPOINTS_TUTORIAL_KEY.marked.color} transparent transparent; border-start-end-radius: var(--r-radius-sm); }
`;

export const WAYPOINTS_TUTORIAL_KEY_STYLES = `
  ${keyColors}
  ${WAYPOINTS_TUTORIAL_STATE_STYLES}
  .tutorial-chip { display: inline-block; padding: 1px 6px; font-size: 12px; font-weight: 600; line-height: 1.5; white-space: nowrap; color: var(--r-color-fg); background: var(--r-color-surface); border: 1px solid var(--r-color-border); border-inline-start: 4px solid var(--key); border-radius: var(--r-radius-sm); }
  .tutorial-swatch { position: relative; display: inline-block; flex: none; box-sizing: border-box; width: 22px; height: 16px; border-radius: 3px; vertical-align: middle; }
  .tutorial-swatch[data-tutorial-key="here"] { background: var(--key); }
  .tutorial-swatch[data-tutorial-key="lands"] { border: 2px dashed var(--key); }
  .tutorial-swatch[data-tutorial-key="remembered"] { border: 3px solid var(--key); }
  .tutorial-swatch[data-tutorial-key="marked"] { border: 1px solid var(--r-color-border); }
  .tutorial-swatch[data-tutorial-key="marked"]::after { content: ""; position: absolute; inset-block-start: -1px; inset-inline-end: -1px; border-style: solid; border-width: 0 9px 9px 0; border-color: transparent var(--key) transparent transparent; }
  .tutorial-swatch[data-tutorial-key="zone"] { border: 2px dotted var(--key); }
  .tutorial-swatch[data-tutorial-key="wall"] { border: 1px solid var(--r-color-border); border-inline-start: 5px solid var(--key); }
`;
