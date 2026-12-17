import { useEventListener } from "@vueuse/core";
import type { Ref } from "vue";
import type { SpatialDirection } from "@/utils/spatialNav";
import {
  WAYPOINTS_TRANSITION,
  waypointsIsWall,
} from "@/waypoints/waypoints.events";
import { WAYPOINTS_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export const WAYPOINTS_FEEL_NUDGE = {
  up: [0, -4],
  down: [0, 4],
  left: [-4, 0],
  right: [4, 0],
} as const satisfies Record<SpatialDirection, readonly [number, number]>;

function waypointsPads(): readonly (Gamepad | null)[] {
  return "getGamepads" in navigator ? navigator.getGamepads() : [];
}

function waypointsRumblePad(pad: Gamepad | null): void {
  const actuator: GamepadHapticActuator | undefined = pad?.vibrationActuator;
  void actuator
    ?.playEffect("dual-rumble", {
      duration: 60,
      strongMagnitude: 0.4,
      weakMagnitude: 0.2,
    })
    .catch(() => undefined);
}

export function waypointsRumble(): void {
  waypointsPads().forEach(waypointsRumblePad);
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
    const area = from.element?.closest<HTMLElement>(`[${WAYPOINTS_ATTRIBUTE}]`);
    if (input.kind === "arrow" && area) waypointsShake(area, input.direction);
  });
}
