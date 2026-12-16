import { onBeforeUnmount, onMounted, type Ref } from "vue";
import type { Waypoints } from "@/waypoints/waypoints.engine";
import type { WaypointsBackStep } from "@/waypoints/waypoints.events";

export interface WaypointsBackOptions<
  W extends string,
  S extends WaypointsBackStep,
> {
  stepFor: (active: Element | null, waypoint: W) => S | null;
  steps: Readonly<Record<S, () => void>>;
}

export function useWaypointsBack<W extends string, S extends WaypointsBackStep>(
  root: Readonly<Ref<HTMLElement | null>>,
  waypoints: Waypoints<W>,
  { stepFor, steps }: WaypointsBackOptions<W, S>,
): void {
  function onBack(event: KeyboardEvent): void {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const active = document.activeElement;
    const waypoint = waypoints.waypointOf(active);
    if (waypoint === null) return;
    const step = stepFor(active, waypoint);
    if (step === null) return;
    event.preventDefault();
    void waypoints.transition({ kind: "back", step }, steps[step]);
  }

  onMounted(() => root.value?.addEventListener("keydown", onBack));
  onBeforeUnmount(() => root.value?.removeEventListener("keydown", onBack));
}
