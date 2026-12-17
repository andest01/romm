import { nextTick, watch, type Ref } from "vue";
import { focusFromInput } from "@/utils/autofocus";
import {
  waypointsEngineFocused,
  waypointsEngineFocusIsLost,
} from "@/waypoints/engine/dom/dom";

export interface WaypointsEnginePanelsOptions<W extends string> {
  root: Readonly<Ref<HTMLElement | null>>;
  order: readonly W[];
  panels: Readonly<Partial<Record<W, Readonly<Ref<boolean>>>>>;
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

  function follow(panel: W, revealed: Readonly<Ref<boolean>>): void {
    let before: HTMLElement | null = null;
    watch(revealed, async (isRevealed) => {
      if (isRevealed) {
        before = waypointsEngineFocused();
        await nextTick();
        goTo(panel);
        return;
      }
      const target = before;
      before = null;
      await nextTick();
      if (waypointsEngineFocusIsLost()) restore(target);
    });
  }

  order.forEach((panel) => {
    const revealed = panels[panel];
    if (revealed) follow(panel, revealed);
  });
}
