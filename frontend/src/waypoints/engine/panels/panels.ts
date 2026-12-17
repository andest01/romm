import { nextTick, watch, type Ref } from "vue";
import { focusFromInput } from "@/utils/autofocus";
import {
  waypointsEngineFocused,
  waypointsEngineFocusIsLost,
} from "@/waypoints/engine/dom/dom";
import type { WaypointsPanel } from "@/waypoints/waypoints.events";

export interface WaypointsEnginePanelsOptions<W extends string> {
  root: Readonly<Ref<HTMLElement | null>>;
  order: readonly W[];
  panels: Readonly<Partial<Record<W, Readonly<Ref<WaypointsPanel>>>>>;
  waypointOf: (element: Element | null) => W | null;
  goTo: (waypoint: W) => void;
  home: () => W;
}

export function useWaypointsEnginePanels<W extends string>({
  root,
  order,
  panels,
  waypointOf,
  goTo,
  home,
}: WaypointsEnginePanelsOptions<W>): void {
  function stillThere(target: HTMLElement): boolean {
    if (!target.isConnected) return false;
    return root.value?.contains(target) !== true || waypointOf(target) !== null;
  }

  function restore(target: HTMLElement | null): void {
    if (target !== null && stillThere(target)) focusFromInput(target);
    else goTo(home());
  }

  function follow(panel: W, state: Readonly<Ref<WaypointsPanel>>): void {
    let before: HTMLElement | null = null;
    watch(
      () => state.value.revealed,
      async (isRevealed) => {
        if (isRevealed) {
          before = waypointsEngineFocused();
          if (state.value.focus === "stay") return;
          await nextTick();
          goTo(panel);
          return;
        }
        const target = before;
        before = null;
        await nextTick();
        if (waypointsEngineFocusIsLost()) restore(target);
      },
    );
  }

  order.forEach((panel) => {
    const state = panels[panel];
    if (state) follow(panel, state);
  });
}
