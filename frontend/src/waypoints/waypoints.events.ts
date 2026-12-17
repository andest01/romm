import type { SpatialDirection } from "@/utils/spatialNav";
import type { WaypointsEntryRung } from "@/waypoints/waypoints.entry";

export type WaypointsStep = 1 | -1;

export interface WaypointsBackSteps {
  waypoints: "stay";
}

export type WaypointsBackStep = WaypointsBackSteps[keyof WaypointsBackSteps];

export interface WaypointsReveal {
  focus: "follow" | "stay";
}

export type WaypointsPanel = { revealed: boolean } & WaypointsReveal;

export type WaypointsInput =
  | { kind: "arrow"; direction: SpatialDirection }
  | { kind: "jump"; direction: SpatialDirection }
  | { kind: "step"; by: WaypointsStep }
  | { kind: "back"; step: WaypointsBackStep };

export interface WaypointsFocus {
  path: string | null;
  element: HTMLElement | null;
}

export interface WaypointsTransition {
  from: WaypointsFocus;
  to: WaypointsFocus;
  input: WaypointsInput;
  rung: WaypointsEntryRung | null;
}

export const WAYPOINTS_TRANSITION = "waypoints:transition";

type WaypointsTransitionEvent = CustomEvent<WaypointsTransition>;

declare global {
  interface HTMLElementEventMap {
    [WAYPOINTS_TRANSITION]: WaypointsTransitionEvent;
  }
  interface DocumentEventMap {
    [WAYPOINTS_TRANSITION]: WaypointsTransitionEvent;
  }
  interface WindowEventMap {
    [WAYPOINTS_TRANSITION]: WaypointsTransitionEvent;
  }
}

export function waypointsEmit(
  from: Element,
  transition: WaypointsTransition,
): void {
  from.dispatchEvent(
    new CustomEvent(WAYPOINTS_TRANSITION, {
      bubbles: true,
      detail: transition,
    }),
  );
}

export function waypointsIsWall(transition: WaypointsTransition): boolean {
  return transition.from.element === transition.to.element;
}
