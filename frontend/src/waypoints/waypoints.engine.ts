import { useEventListener } from "@vueuse/core";
import { computed, onMounted, watch, type Ref } from "vue";
import { useInputModality } from "@/composables/useInputModality";
import { moveFocus } from "@/composables/useSpatialNav";
import { focusFromInput } from "@/utils/autofocus";
import {
  waypointsEngineAligned,
  waypointsEngineClaimsArrow,
} from "@/waypoints/engine/arrows/arrows";
import {
  waypointsEngineEntryOf,
  waypointsEngineFirstFocusable,
  waypointsEngineFocused,
  waypointsEngineFocusIsFor,
  waypointsEngineFocusIsLost,
  waypointsEngineInZone,
  waypointsEngineMarkedIn,
  waypointsEngineRememberedIn,
  waypointsEngineZoneElement,
  waypointsEngineZoneOf,
} from "@/waypoints/engine/dom/dom";
import { useWaypointsEngineMemory } from "@/waypoints/engine/memory/memory";
import { useWaypointsEnginePanels } from "@/waypoints/engine/panels/panels";
import { useWaypointsEngineRegistry } from "@/waypoints/engine/registry/registry";
import {
  WAYPOINTS_ENTRY_LADDER,
  type WaypointsEntry,
  type WaypointsEntryRung,
  type WaypointsZone,
} from "@/waypoints/waypoints.entry";
import {
  waypointsEmit,
  type WaypointsInput,
  type WaypointsPanel,
  type WaypointsStep,
} from "@/waypoints/waypoints.events";
import {
  WAYPOINTS_ATTRIBUTE,
  waypointsNeighbor,
  waypointsNeighbors,
  waypointsOrder,
  waypointsPath,
  waypointsPrefer,
  waypointsZoneMatrix,
  type WaypointsDirection,
  type WaypointsMatrix,
} from "@/waypoints/waypoints.matrix";

export const WAYPOINTS_KEY = "F6";

export const WAYPOINTS_KEYSHORTCUTS = `${WAYPOINTS_KEY} Shift+${WAYPOINTS_KEY}`;

export interface WaypointsOptions<W extends string> {
  order: readonly W[];
  arrive: (waypoint: W) => void;
  entered?: (
    waypoint: W,
    rung: WaypointsEntryRung,
    zone?: WaypointsZone,
  ) => void;
  panels: Readonly<Partial<Record<W, Readonly<Ref<WaypointsPanel>>>>>;
  home: () => W;
}

export interface Waypoints<W extends string> {
  readonly matrix: Readonly<Ref<WaypointsMatrix<W>>>;
  zonesOf(waypoint: W): WaypointsMatrix<WaypointsZone>;
  elementOf(waypoint: W): HTMLElement | null;
  waypointOf(element: Element | null): W | null;
  pathOf(element: Element | null): string | null;
  peek(waypoint: W): WaypointsEntry | null;
  peekZone(waypoint: W, zone: WaypointsZone): WaypointsEntry | null;
  rememberedInZone(waypoint: W, zone: WaypointsZone): HTMLElement | null;
  current(): W | null;
  goTo(waypoint: W): void;
  enter(waypoint: W, options?: { remembered?: boolean }): void;
  step(step: WaypointsStep): void;
  jump(direction: WaypointsDirection): void;
  arrow(from: HTMLElement, direction: WaypointsDirection): boolean;
  transition(input: WaypointsInput, run: () => void): Promise<void>;
}

export function useWaypoints<W extends string>(
  root: Readonly<Ref<HTMLElement | null>>,
  matrix: Readonly<Ref<WaypointsMatrix<W>>>,
  { order, arrive, entered, panels, home }: WaypointsOptions<W>,
): Waypoints<W> {
  const reachable = computed(() => waypointsOrder(matrix.value, order));
  const { modality } = useInputModality();
  let cameFrom: W | null = null;
  let pressRung: WaypointsEntryRung | null = null;
  const memory = useWaypointsEngineMemory(root, {
    waypointOf,
    elementOf,
    lost: (waypoint) => enter(waypoint),
  });

  function announceEntered(
    waypoint: W,
    rung: WaypointsEntryRung,
    zone?: WaypointsZone,
  ): void {
    pressRung = rung;
    entered?.(waypoint, rung, zone);
  }

  function elementOf(waypoint: W): HTMLElement | null {
    return (
      root.value?.querySelector<HTMLElement>(
        `[${WAYPOINTS_ATTRIBUTE}="${waypoint}"]`,
      ) ?? null
    );
  }

  function waypointOf(element: Element | null): W | null {
    if (!(element instanceof HTMLElement) || !root.value?.contains(element)) {
      return null;
    }
    const at = element
      .closest(`[${WAYPOINTS_ATTRIBUTE}]`)
      ?.getAttribute(WAYPOINTS_ATTRIBUTE);
    return reachable.value.find((waypoint) => waypoint === at) ?? null;
  }

  function current(): W | null {
    return waypointOf(document.activeElement);
  }

  function goTo(waypoint: W): void {
    const target = elementOf(waypoint);
    if (!target || !reachable.value.includes(waypoint)) return;
    cameFrom = current();
    focusFromInput(target);
    pressRung = "area";
    arrive(waypoint);
  }

  function stepTo(by: WaypointsStep): void {
    const list = reachable.value;
    if (list.length === 0) return;
    const at = current();
    const from = at === null ? (by === 1 ? -1 : 0) : list.indexOf(at);
    const next = list[(from + by + list.length) % list.length];
    if (next) resume(next);
  }

  function resume(waypoint: W): void {
    (peek(waypoint)?.rung === "remembered" ? enter : goTo)(waypoint);
  }

  function peek(
    waypoint: W,
    { remembered: useMemory = true }: { remembered?: boolean } = {},
  ): WaypointsEntry | null {
    const area = elementOf(waypoint);
    if (!area || !reachable.value.includes(waypoint)) return null;
    const rungs: Record<WaypointsEntryRung, () => HTMLElement | null> = {
      remembered: () =>
        useMemory
          ? waypointsEngineRememberedIn(memory.recall(waypoint), area)
          : null,
      marked: () => waypointsEngineMarkedIn(area),
      content: () =>
        waypointsEngineFirstFocusable(area, waypointsEngineInZone("content")),
      chrome: () =>
        waypointsEngineFirstFocusable(area, waypointsEngineInZone("chrome")),
      area: () => area,
    };
    for (const rung of WAYPOINTS_ENTRY_LADDER) {
      const found = rungs[rung]();
      if (found) return waypointsEngineEntryOf(area, found, rung);
    }
    return waypointsEngineEntryOf(area, area, "area");
  }

  function enter(waypoint: W, options: { remembered?: boolean } = {}): void {
    const entry = peek(waypoint, options);
    if (!entry) return;
    cameFrom = current();
    focusFromInput(entry.element);
    arrive(waypoint);
    announceEntered(waypoint, entry.rung);
  }

  function rememberedInZone(
    waypoint: W,
    zone: WaypointsZone,
  ): HTMLElement | null {
    const area = elementOf(waypoint);
    if (!area) return null;
    const remembered = waypointsEngineRememberedIn(
      memory.recall(waypointsPath(waypoint, zone)),
      area,
    );
    return remembered && waypointsEngineInZone(zone)(remembered)
      ? remembered
      : null;
  }

  function peekZone(waypoint: W, zone: WaypointsZone): WaypointsEntry | null {
    const area = elementOf(waypoint);
    if (!area) return null;
    const marked = waypointsEngineMarkedIn(area);
    const inZone = waypointsEngineInZone(zone);
    const rungs: [WaypointsEntryRung, HTMLElement | null][] = [
      ["remembered", rememberedInZone(waypoint, zone)],
      ["marked", marked && inZone(marked) ? marked : null],
      [zone, waypointsEngineFirstFocusable(area, inZone)],
    ];
    for (const [rung, element] of rungs) {
      if (element) return waypointsEngineEntryOf(area, element, rung);
    }
    return null;
  }

  function zonesOf(waypoint: W): WaypointsMatrix<WaypointsZone> {
    const area = elementOf(waypoint);
    return waypointsZoneMatrix(
      area !== null && waypointsEngineZoneElement(area, "chrome") !== null,
    );
  }

  function enterZone(waypoint: W, zone: WaypointsZone): boolean {
    const entry = peekZone(waypoint, zone);
    if (!entry) return false;
    focusFromInput(entry.element);
    announceEntered(waypoint, entry.rung, zone);
    return true;
  }

  function pathOf(element: Element | null): string | null {
    const at = waypointOf(element);
    if (at === null || !(element instanceof HTMLElement)) return null;
    return element === elementOf(at)
      ? at
      : waypointsPath(at, waypointsEngineZoneOf(element));
  }

  function alignedNeighbor(
    from: HTMLElement,
    at: W,
    direction: WaypointsDirection,
  ): W | null {
    const candidates = waypointsNeighbors(matrix.value, at, direction).map(
      (waypoint) => ({
        waypoint,
        rect: elementOf(waypoint)?.getBoundingClientRect() ?? null,
      }),
    );
    return waypointsEngineAligned(
      from.getBoundingClientRect(),
      direction,
      candidates,
    );
  }

  function arrow(from: HTMLElement, direction: WaypointsDirection): boolean {
    const at = waypointOf(from);
    const area = at === null ? null : elementOf(at);
    if (at === null || !area) return false;
    void transition({ kind: "arrow", direction }, () =>
      moveFrom(from, at, area, direction),
    );
    return true;
  }

  function onArrow(event: KeyboardEvent): void {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return;
    const direction = waypointsEngineClaimsArrow(event, active);
    if (direction === null) return;
    if (arrow(active, direction)) event.preventDefault();
  }

  function moveFrom(
    active: HTMLElement,
    at: W,
    area: HTMLElement,
    direction: WaypointsDirection,
  ): void {
    if (active !== area) {
      const zone = waypointsEngineZoneOf(active);
      const scope = waypointsEngineZoneElement(area, zone) ?? area;
      if (moveFocus(active, direction, scope, { diagonals: false })) return;
      const nextZone = waypointsNeighbor(zonesOf(at), zone, direction);
      if (nextZone && enterZone(at, nextZone)) return;
    }
    const next =
      active === area
        ? waypointsPrefer(
            waypointsNeighbors(matrix.value, at, direction),
            cameFrom,
          )
        : alignedNeighbor(active, at, direction);
    if (next) enter(next);
    else if (active === area) enter(at);
  }

  function jumpTo(direction: WaypointsDirection): void {
    const at = current();
    if (at === null) {
      stepTo(1);
      return;
    }
    const next = waypointsPrefer(
      waypointsNeighbors(matrix.value, at, direction),
      cameFrom,
    );
    if (next) resume(next);
  }

  async function transition(
    input: WaypointsInput,
    run: () => void,
  ): Promise<void> {
    const before = waypointsEngineFocused();
    pressRung = null;
    run();
    await new Promise((settled) => setTimeout(settled));
    const after = waypointsEngineFocused();
    const target = after ?? before ?? root.value;
    if (!target) return;
    waypointsEmit(target, {
      from: { path: pathOf(before), element: before },
      to: { path: pathOf(after), element: after },
      input,
      rung: pressRung,
    });
  }

  function step(by: WaypointsStep): void {
    void transition({ kind: "step", by }, () => stepTo(by));
  }

  function jump(direction: WaypointsDirection): void {
    void transition({ kind: "jump", direction }, () => jumpTo(direction));
  }

  useEventListener(document, "keydown", (event: KeyboardEvent) => {
    if (event.key !== WAYPOINTS_KEY || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!waypointsEngineFocusIsFor(root.value)) return;
    event.preventDefault();
    step(event.shiftKey ? -1 : 1);
  });

  useEventListener(window, "gamepad:rightstick", (event) => {
    if (waypointsEngineFocusIsFor(root.value)) jump(event.detail.direction);
  });

  useEventListener(window, "keydown", onArrow);

  useWaypointsEnginePanels({ root, order, panels, waypointOf, goTo, home });

  function landPadFocus(): void {
    if (modality.value === "pad" && waypointsEngineFocusIsLost()) enter(home());
  }

  watch(modality, landPadFocus);
  onMounted(() => requestAnimationFrame(landPadFocus));

  const waypoints: Waypoints<W> = {
    matrix,
    zonesOf,
    elementOf,
    waypointOf,
    pathOf,
    peek,
    peekZone,
    rememberedInZone,
    current,
    goTo,
    enter,
    step,
    jump,
    arrow,
    transition,
  };

  useWaypointsEngineRegistry(root, waypoints);

  return waypoints;
}
