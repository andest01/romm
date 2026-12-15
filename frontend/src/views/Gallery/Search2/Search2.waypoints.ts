import { useEventListener } from "@vueuse/core";
import type { Ref } from "vue";
import { focusFromInput } from "@/utils/autofocus";
import type { Search2Waypoint } from "@/views/Gallery/Search2/Search2.layout";

export type Search2WaypointStep = 1 | -1;

export const SEARCH2_WAYPOINT_KEY = "F6";

export const SEARCH2_WAYPOINT_KEYSHORTCUTS = `${SEARCH2_WAYPOINT_KEY} Shift+${SEARCH2_WAYPOINT_KEY}`;

export const SEARCH2_WAYPOINT_PAD_BUTTONS = {
  lt: -1,
  rt: 1,
} as const satisfies Record<string, Search2WaypointStep>;

export const SEARCH2_WAYPOINT_ATTRIBUTE = "data-search2-waypoint";

export interface Search2Waypoints {
  elementOf(waypoint: Search2Waypoint): HTMLElement | null;
  current(): Search2Waypoint | null;
  goTo(waypoint: Search2Waypoint): void;
  step(step: Search2WaypointStep): void;
}

function isPadButton(
  name: string | undefined,
): name is keyof typeof SEARCH2_WAYPOINT_PAD_BUTTONS {
  return (
    name !== undefined && Object.hasOwn(SEARCH2_WAYPOINT_PAD_BUTTONS, name)
  );
}

export function useSearch2Waypoints(
  root: Readonly<Ref<HTMLElement | null>>,
  reachable: Readonly<Ref<readonly Search2Waypoint[]>>,
  arrive: (waypoint: Search2Waypoint) => void,
): Search2Waypoints {
  function elementOf(waypoint: Search2Waypoint): HTMLElement | null {
    return (
      root.value?.querySelector<HTMLElement>(
        `[${SEARCH2_WAYPOINT_ATTRIBUTE}="${waypoint}"]`,
      ) ?? null
    );
  }

  function current(): Search2Waypoint | null {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !root.value?.contains(active)) {
      return null;
    }
    const at = active
      .closest(`[${SEARCH2_WAYPOINT_ATTRIBUTE}]`)
      ?.getAttribute(SEARCH2_WAYPOINT_ATTRIBUTE);
    return reachable.value.find((waypoint) => waypoint === at) ?? null;
  }

  function goTo(waypoint: Search2Waypoint): void {
    const target = elementOf(waypoint);
    if (!target) return;
    focusFromInput(target);
    arrive(waypoint);
  }

  function step(by: Search2WaypointStep): void {
    const list = reachable.value;
    if (list.length === 0) return;
    const at = current();
    const from = at === null ? (by === 1 ? -1 : 0) : list.indexOf(at);
    const next = list[(from + by + list.length) % list.length];
    if (next) goTo(next);
  }

  useEventListener(document, "keydown", (event: KeyboardEvent) => {
    if (event.key !== SEARCH2_WAYPOINT_KEY || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    step(event.shiftKey ? -1 : 1);
  });

  useEventListener(window, "gamepad:buttondown", (event) => {
    if (isPadButton(event.detail.name)) {
      step(SEARCH2_WAYPOINT_PAD_BUTTONS[event.detail.name]);
    }
  });

  return { elementOf, current, goTo, step };
}
