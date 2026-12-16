import { describe, expect, expectTypeOf, it } from "vitest";
import type { Search2NavigationBackStep } from "@/views/Gallery/Search2/Search2.navigation";
import type { WaypointsEntryRung } from "@/waypoints/waypoints.entry";
import {
  WAYPOINTS_TRANSITION,
  waypointsEmit,
  waypointsIsWall,
  type WaypointsBackStep,
  type WaypointsTransition,
} from "@/waypoints/waypoints.events";

function transitionFrom(
  from: HTMLElement,
  to: HTMLElement,
): WaypointsTransition {
  return {
    from: { path: "info.content", element: from },
    to: { path: "info.chrome", element: to },
    input: { kind: "arrow", direction: "up" },
    rung: null,
  };
}

describe("waypoints.events types", () => {
  it("takes its back steps from the page that registers them", () => {
    expectTypeOf<WaypointsBackStep>().toEqualTypeOf<Search2NavigationBackStep>();
  });

  it("types the detail a listener receives", () => {
    expectTypeOf<
      DocumentEventMap[typeof WAYPOINTS_TRANSITION]["detail"]
    >().toEqualTypeOf<WaypointsTransition>();
    expectTypeOf<
      WaypointsTransition["rung"]
    >().toEqualTypeOf<WaypointsEntryRung | null>();
  });
});

describe("waypoints.events emit", () => {
  it("climbs the tree to the document with its detail", () => {
    const button = document.createElement("button");
    const section = document.createElement("section");
    section.append(button);
    document.body.append(section);
    const heard: WaypointsTransition[] = [];
    const listen = (event: DocumentEventMap[typeof WAYPOINTS_TRANSITION]) =>
      heard.push(event.detail);
    document.addEventListener(WAYPOINTS_TRANSITION, listen);
    const detail = transitionFrom(button, button);
    waypointsEmit(button, detail);
    document.removeEventListener(WAYPOINTS_TRANSITION, listen);
    section.remove();
    expect(heard).toEqual([detail]);
  });
});

describe("waypoints.events wall", () => {
  it("is a transition that ends where it started", () => {
    const share = document.createElement("button");
    const close = document.createElement("button");
    expect(waypointsIsWall(transitionFrom(close, close))).toBe(true);
    expect(waypointsIsWall(transitionFrom(share, close))).toBe(false);
  });
});
