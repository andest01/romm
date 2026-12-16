import { useEventListener } from "@vueuse/core";
import type { Ref } from "vue";
import type { SpatialDirection } from "@/utils/spatialNav";
import { SEARCH2_WAYPOINT_ATTRIBUTE } from "@/views/Gallery/Search2/Search2.waypoints";
import {
  WAYPOINTS_TRANSITION,
  waypointsIsWall,
} from "@/waypoints/waypoints.events";

export const WAYPOINTS_FEEL_NUDGE = {
  up: [0, -4],
  down: [0, 4],
  left: [-4, 0],
  right: [4, 0],
} as const satisfies Record<SpatialDirection, readonly [number, number]>;

export function waypointsRumble(): void {
  for (const pad of navigator.getGamepads?.() ?? []) {
    void pad?.vibrationActuator
      ?.playEffect("dual-rumble", {
        duration: 60,
        strongMagnitude: 0.4,
        weakMagnitude: 0.2,
      })
      .catch(() => undefined);
  }
}

export function waypointsShake(
  element: HTMLElement,
  direction: SpatialDirection,
): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const [x, y] = WAYPOINTS_FEEL_NUDGE[direction];
  element.animate(
    [
      { translate: "0 0" },
      { translate: `${x}px ${y}px` },
      { translate: "0 0" },
    ],
    { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}

export function useWaypointsFeel(
  root: Readonly<Ref<HTMLElement | null>>,
): void {
  useEventListener(root, WAYPOINTS_TRANSITION, (event) => {
    const { input, from } = event.detail;
    if (!waypointsIsWall(event.detail)) return;
    waypointsRumble();
    const area = from.element?.closest<HTMLElement>(
      `[${SEARCH2_WAYPOINT_ATTRIBUTE}]`,
    );
    if (input.kind === "arrow" && area) waypointsShake(area, input.direction);
  });
}
