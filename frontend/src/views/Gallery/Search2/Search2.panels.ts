import { useEventListener } from "@vueuse/core";
import type { Ref } from "vue";
import { useEscapable } from "@/composables/useEscapable";
import type { PAD_BUTTON } from "@/composables/useGamepad";
import type {
  Search2LayoutPanel,
  Search2Waypoint,
} from "@/views/Gallery/Search2/Search2.layout";
import { waypointsEngineFocusIsFor } from "@/waypoints/engine/dom/dom";
import type { Waypoints } from "@/waypoints/waypoints.engine";

export const SEARCH2_PANELS_TRIGGERS = {
  lt: "advancedSearch",
  rt: "details",
} as const satisfies Partial<
  Record<keyof typeof PAD_BUTTON, Search2LayoutPanel>
>;

type Search2PanelActions = Readonly<Record<Search2LayoutPanel, () => void>>;

export interface Search2PanelsOptions {
  covers: Readonly<Record<Search2LayoutPanel, Readonly<Ref<boolean>>>>;
  toggle: Search2PanelActions;
  close: Search2PanelActions;
}

const SEARCH2_PANELS = [
  "advancedSearch",
  "details",
] as const satisfies readonly Search2LayoutPanel[];

const SEARCH2_OPPOSITE_PANEL = {
  advancedSearch: "details",
  details: "advancedSearch",
} as const satisfies Record<Search2LayoutPanel, Search2LayoutPanel>;

function isPanelTrigger(
  name: string | undefined,
): name is keyof typeof SEARCH2_PANELS_TRIGGERS {
  return name !== undefined && Object.hasOwn(SEARCH2_PANELS_TRIGGERS, name);
}

export function useSearch2Panels(
  root: Readonly<Ref<HTMLElement | null>>,
  waypoints: Waypoints<Search2Waypoint>,
  { covers, toggle, close }: Search2PanelsOptions,
): void {
  SEARCH2_PANELS.forEach((panel) => {
    useEscapable(covers[panel], close[panel], () => waypoints.elementOf(panel));
  });

  useEventListener(window, "gamepad:buttondown", (event) => {
    if (!isPanelTrigger(event.detail.name) || !root.value) return;
    if (!waypointsEngineFocusIsFor(root.value)) return;
    const panel = SEARCH2_PANELS_TRIGGERS[event.detail.name];
    const rtl = getComputedStyle(root.value).direction === "rtl";
    toggle[rtl ? SEARCH2_OPPOSITE_PANEL[panel] : panel]();
  });
}
