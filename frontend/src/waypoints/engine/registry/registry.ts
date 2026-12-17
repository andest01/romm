import { watch, type Ref } from "vue";
import type { Waypoints } from "@/waypoints/waypoints.engine";
import { WAYPOINTS_ROOT_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export interface WaypointsEngineRegistry {
  find: (container: HTMLElement | null) => Waypoints<string> | null;
  register: (root: HTMLElement, waypoints: Waypoints<string>) => () => void;
}

const WAYPOINTS_ENGINE_ROOT = `[${WAYPOINTS_ROOT_ATTRIBUTE}]`;

export function createWaypointsEngineRegistry(): WaypointsEngineRegistry {
  const roots = new WeakMap<HTMLElement, Waypoints<string>>();
  return {
    find: (container) => {
      if (!container) return null;
      const marked = [
        container,
        ...container.querySelectorAll<HTMLElement>(WAYPOINTS_ENGINE_ROOT),
      ].find((element) => roots.has(element));
      return marked ? (roots.get(marked) ?? null) : null;
    },
    register: (root, waypoints) => {
      roots.set(root, waypoints);
      root.setAttribute(WAYPOINTS_ROOT_ATTRIBUTE, "");
      return () => {
        roots.delete(root);
        root.removeAttribute(WAYPOINTS_ROOT_ATTRIBUTE);
      };
    },
  };
}

export const WAYPOINTS_ENGINE_REGISTRY = createWaypointsEngineRegistry();

export function useWaypointsEngineRegistry<W extends string>(
  root: Readonly<Ref<HTMLElement | null>>,
  waypoints: Waypoints<W>,
  registry: WaypointsEngineRegistry = WAYPOINTS_ENGINE_REGISTRY,
): void {
  watch(
    root,
    (element, _previous, onCleanup) => {
      if (element) onCleanup(registry.register(element, waypoints));
    },
    { immediate: true, flush: "sync" },
  );
}
