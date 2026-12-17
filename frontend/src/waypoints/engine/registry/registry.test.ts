import { describe, expect, it } from "vitest";
import { effectScope, shallowRef } from "vue";
import {
  createWaypointsEngineRegistry,
  useWaypointsEngineRegistry,
} from "@/waypoints/engine/registry/registry";
import type { Waypoints } from "@/waypoints/waypoints.engine";

const fakeWaypoints = Object.create(null) as Waypoints<string>;

describe("waypoints engine registry", () => {
  it("finds the waypoints whose root sits inside a container", () => {
    const registry = createWaypointsEngineRegistry();
    const container = document.createElement("div");
    const element = document.createElement("div");
    container.append(element);
    registry.register(element, fakeWaypoints);
    expect(registry.find(container)).toBe(fakeWaypoints);
    expect(registry.find(document.createElement("div"))).toBeNull();
    expect(registry.find(null)).toBeNull();
  });

  it("marks the root and finds the first marked root in document order", () => {
    const registry = createWaypointsEngineRegistry();
    const container = document.createElement("div");
    const first = document.createElement("section");
    const second = document.createElement("section");
    const secondWaypoints = Object.create(null) as Waypoints<string>;
    container.append(first, second);
    registry.register(second, secondWaypoints);
    const unregister = registry.register(first, fakeWaypoints);
    expect(first.hasAttribute("data-waypoints-root")).toBe(true);
    expect(registry.find(container)).toBe(fakeWaypoints);
    unregister();
    expect(first.hasAttribute("data-waypoints-root")).toBe(false);
    expect(registry.find(container)).toBe(secondWaypoints);
  });

  it("keeps each registry to itself", () => {
    const first = createWaypointsEngineRegistry();
    const second = createWaypointsEngineRegistry();
    const element = document.createElement("div");
    first.register(element, fakeWaypoints);
    expect(second.find(element)).toBeNull();
  });

  it("follows the root as it changes and forgets it on dispose", () => {
    const registry = createWaypointsEngineRegistry();
    const first = document.createElement("div");
    const second = document.createElement("div");
    const root = shallowRef<HTMLElement | null>(first);
    const scope = effectScope();
    scope.run(() => useWaypointsEngineRegistry(root, fakeWaypoints, registry));
    expect(registry.find(first)).toBe(fakeWaypoints);
    root.value = second;
    expect(registry.find(first)).toBeNull();
    expect(registry.find(second)).toBe(fakeWaypoints);
    scope.stop();
    expect(registry.find(second)).toBeNull();
  });
});
