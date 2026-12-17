import { useEventListener, useMutationObserver } from "@vueuse/core";
import { shallowReactive, type Ref } from "vue";
import {
  waypointsEngineCanFocus,
  waypointsEngineFocusIsLost,
  waypointsEngineFocusKeyOf,
  waypointsEngineZoneOf,
  type WaypointsEngineMemory,
} from "@/waypoints/engine/dom/dom";
import { waypointsPath } from "@/waypoints/waypoints.matrix";

export interface WaypointsEngineMemoryOptions<W extends string> {
  waypointOf: (element: Element | null) => W | null;
  elementOf: (waypoint: W) => HTMLElement | null;
  lost: (waypoint: W) => void;
}

export interface WaypointsEngineMemoryRecall {
  recall: (path: string) => WaypointsEngineMemory | undefined;
}

interface WaypointsEngineMemoryLast<W extends string> {
  waypoint: W;
  element: HTMLElement;
}

function gone<W extends string>(
  last: WaypointsEngineMemoryLast<W> | null,
): last is WaypointsEngineMemoryLast<W> {
  if (last === null) return false;
  const { element } = last;
  const stillFocused = document.activeElement === element;
  if (!stillFocused && !waypointsEngineFocusIsLost()) return false;
  if (stillFocused && element.isConnected && !element.matches(":disabled")) {
    return false;
  }
  return !waypointsEngineCanFocus(element);
}

export function useWaypointsEngineMemory<W extends string>(
  root: Readonly<Ref<HTMLElement | null>>,
  { waypointOf, elementOf, lost }: WaypointsEngineMemoryOptions<W>,
): WaypointsEngineMemoryRecall {
  const remembered = shallowReactive(new Map<string, WaypointsEngineMemory>());
  let last: WaypointsEngineMemoryLast<W> | null = null;

  useEventListener(root, "focusin", (event: FocusEvent) => {
    const element = event.target;
    if (!(element instanceof HTMLElement)) return;
    const waypoint = waypointOf(element);
    if (waypoint === null) return;
    last = { waypoint, element };
    const area = elementOf(waypoint);
    if (area === null || element === area) return;
    const memory = { element, key: waypointsEngineFocusKeyOf(element, area) };
    remembered.set(waypoint, memory);
    remembered.set(
      waypointsPath(waypoint, waypointsEngineZoneOf(element)),
      memory,
    );
  });

  useMutationObserver(
    root,
    () => {
      const missing = last;
      if (!gone(missing) || elementOf(missing.waypoint) === null) return;
      last = null;
      lost(missing.waypoint);
    },
    {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled"],
    },
  );

  return { recall: (path) => remembered.get(path) };
}
