import { useEventListener, useMutationObserver } from "@vueuse/core";
import {
  computed,
  nextTick,
  onMounted,
  onScopeDispose,
  watch,
  type Ref,
} from "vue";
import { isPadEvent } from "@/composables/useGamepad";
import { useInputModality } from "@/composables/useInputModality";
import {
  isTextField,
  moveFocus,
  ownsArrowKeys,
} from "@/composables/useSpatialNav";
import {
  hasOpenEscapable,
  topEscapablePanel,
} from "@/lib/overlays/RDialog/escapeStack";
import { focusFromInput } from "@/utils/autofocus";
import {
  ARROW_DIRECTIONS,
  FOCUS_KEY_ATTRIBUTE,
  FOCUSABLE_SELECTOR,
} from "@/utils/spatialNav";
import {
  WAYPOINTS_ENTRY_ATTRIBUTE,
  WAYPOINTS_ENTRY_LADDER,
  type WaypointsEntryRung,
  type WaypointsZone,
} from "@/waypoints/waypoints.entry";
import {
  waypointsEmit,
  type WaypointsInput,
  type WaypointsStep,
} from "@/waypoints/waypoints.events";
import {
  WAYPOINTS_ATTRIBUTE,
  WAYPOINTS_ZONE_ATTRIBUTE,
  waypointsNeighbor,
  waypointsNeighbors,
  waypointsOrder,
  waypointsPath,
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
  panels: Readonly<Partial<Record<W, Readonly<Ref<boolean>>>>>;
  home: () => W;
}

interface WaypointsMemory {
  element: HTMLElement;
  key: string | null;
}

export interface WaypointsEntry {
  element: HTMLElement;
  rung: WaypointsEntryRung;
  zone: WaypointsZone | null;
}

export type WaypointsEvent<W extends string> =
  | { kind: "arrived"; waypoint: W }
  | {
      kind: "entered";
      waypoint: W;
      rung: WaypointsEntryRung;
      zone: WaypointsZone | null;
    };

export interface Waypoints<W extends string> {
  readonly matrix: Readonly<Ref<WaypointsMatrix<W>>>;
  zonesOf(waypoint: W): WaypointsMatrix<WaypointsZone>;
  observe(listener: (event: WaypointsEvent<W>) => void): () => void;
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
  transition(input: WaypointsInput, run: () => void): Promise<void>;
}

const WAYPOINTS_ROOTS = new Map<HTMLElement, Waypoints<string>>();

export function waypointsIn(
  container: HTMLElement | null,
): Waypoints<string> | null {
  if (!container) return null;
  for (const [root, waypoints] of WAYPOINTS_ROOTS) {
    if (container.contains(root)) return waypoints;
  }
  return null;
}

function isShown(element: HTMLElement): boolean {
  return (
    typeof element.checkVisibility !== "function" || element.checkVisibility()
  );
}

function canFocus(element: HTMLElement): boolean {
  return (
    element.isConnected && !element.matches(":disabled") && isShown(element)
  );
}

function focusIsLost(): boolean {
  return !document.activeElement || document.activeElement === document.body;
}

function focusedElement(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body
    ? active
    : null;
}

function focusKeyOf(element: HTMLElement, area: HTMLElement): string | null {
  const keyed = element.closest(`[${FOCUS_KEY_ATTRIBUTE}]`);
  return keyed && area.contains(keyed)
    ? keyed.getAttribute(FOCUS_KEY_ATTRIBUTE)
    : null;
}

function caretAtEdge(
  field: HTMLInputElement | HTMLTextAreaElement,
  direction: WaypointsDirection,
): boolean {
  let start: number | null;
  let end: number | null;
  try {
    ({ selectionStart: start, selectionEnd: end } = field);
  } catch {
    return true;
  }
  if (start === null || end === null) return true;
  if (start !== end) return false;
  return direction === "left" ? start === 0 : end === field.value.length;
}

const WAYPOINTS_CHROME = `[${WAYPOINTS_ZONE_ATTRIBUTE}="chrome"]`;

function firstFocusable(
  area: HTMLElement,
  accept: (element: HTMLElement) => boolean = () => true,
): HTMLElement | null {
  return (
    Array.from(area.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).find(
      (element) => isShown(element) && accept(element),
    ) ?? null
  );
}

const inChrome = (element: HTMLElement) =>
  element.closest(WAYPOINTS_CHROME) !== null;

const zoneOf = (element: HTMLElement): WaypointsZone =>
  inChrome(element) ? "chrome" : "content";

const inZone =
  (zone: WaypointsZone) =>
  (element: HTMLElement): boolean =>
    zoneOf(element) === zone;

function markedIn(area: HTMLElement): HTMLElement | null {
  const marked = Array.from(
    area.querySelectorAll<HTMLElement>(`[${WAYPOINTS_ENTRY_ATTRIBUTE}]`),
  ).find(canFocus);
  if (!marked) return null;
  return marked.matches(FOCUSABLE_SELECTOR) ? marked : firstFocusable(marked);
}

export function useWaypoints<W extends string>(
  root: Readonly<Ref<HTMLElement | null>>,
  matrix: Readonly<Ref<WaypointsMatrix<W>>>,
  { order, arrive, entered, panels, home }: WaypointsOptions<W>,
): Waypoints<W> {
  const reachable = computed(() => waypointsOrder(matrix.value, order));
  const { modality } = useInputModality();
  const memory = new Map<W, WaypointsMemory>();
  const zoneMemory = new Map<string, WaypointsMemory>();
  let lastFocused: { waypoint: W; element: HTMLElement } | null = null;
  let cameFrom: W | null = null;
  let pressRung: WaypointsEntryRung | null = null;
  const listeners = new Set<(event: WaypointsEvent<W>) => void>();

  function observe(listener: (event: WaypointsEvent<W>) => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function announceArrived(waypoint: W): void {
    arrive(waypoint);
    for (const listener of listeners) listener({ kind: "arrived", waypoint });
  }

  function announceEntered(
    waypoint: W,
    rung: WaypointsEntryRung,
    zone?: WaypointsZone,
  ): void {
    pressRung = rung;
    entered?.(waypoint, rung, zone);
    const event: WaypointsEvent<W> = {
      kind: "entered",
      waypoint,
      rung,
      zone: zone ?? null,
    };
    for (const listener of listeners) listener(event);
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
    announceArrived(waypoint);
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

  function rememberedIn(
    remembered: WaypointsMemory | undefined,
    area: HTMLElement,
  ): HTMLElement | null {
    if (!remembered) return null;
    const { element, key } = remembered;
    if (area.contains(element) && canFocus(element)) return element;
    if (key === null) return null;
    const keyed = area.querySelector<HTMLElement>(
      `[${FOCUS_KEY_ATTRIBUTE}="${CSS.escape(key)}"]`,
    );
    if (!keyed || !canFocus(keyed)) return null;
    return keyed.matches(FOCUSABLE_SELECTOR) ? keyed : firstFocusable(keyed);
  }

  function entryOf(
    area: HTMLElement,
    element: HTMLElement,
    rung: WaypointsEntryRung,
  ): WaypointsEntry {
    return {
      element,
      rung,
      zone: element === area ? null : zoneOf(element),
    };
  }

  function peek(
    waypoint: W,
    { remembered: useMemory = true }: { remembered?: boolean } = {},
  ): WaypointsEntry | null {
    const area = elementOf(waypoint);
    if (!area || !reachable.value.includes(waypoint)) return null;
    const rungs: Record<WaypointsEntryRung, () => HTMLElement | null> = {
      remembered: () =>
        useMemory ? rememberedIn(memory.get(waypoint), area) : null,
      marked: () => markedIn(area),
      content: () => firstFocusable(area, inZone("content")),
      chrome: () => firstFocusable(area, inZone("chrome")),
      area: () => area,
    };
    for (const rung of WAYPOINTS_ENTRY_LADDER) {
      const found = rungs[rung]();
      if (found) return entryOf(area, found, rung);
    }
    return entryOf(area, area, "area");
  }

  function enter(waypoint: W, options: { remembered?: boolean } = {}): void {
    const entry = peek(waypoint, options);
    if (!entry) return;
    cameFrom = current();
    focusFromInput(entry.element);
    announceArrived(waypoint);
    announceEntered(waypoint, entry.rung);
  }

  function rememberedInZone(
    waypoint: W,
    zone: WaypointsZone,
  ): HTMLElement | null {
    const area = elementOf(waypoint);
    if (!area) return null;
    const remembered = rememberedIn(
      zoneMemory.get(waypointsPath(waypoint, zone)),
      area,
    );
    return remembered && inZone(zone)(remembered) ? remembered : null;
  }

  function peekZone(waypoint: W, zone: WaypointsZone): WaypointsEntry | null {
    const area = elementOf(waypoint);
    if (!area) return null;
    const marked = markedIn(area);
    const rungs: [WaypointsEntryRung, HTMLElement | null][] = [
      ["remembered", rememberedInZone(waypoint, zone)],
      ["marked", marked && inZone(zone)(marked) ? marked : null],
      [zone, firstFocusable(area, inZone(zone))],
    ];
    for (const [rung, element] of rungs) {
      if (element) return entryOf(area, element, rung);
    }
    return null;
  }

  function zoneElement(
    area: HTMLElement,
    zone: WaypointsZone,
  ): HTMLElement | null {
    return area.querySelector<HTMLElement>(
      `[${WAYPOINTS_ZONE_ATTRIBUTE}="${zone}"]`,
    );
  }

  function zonesOf(waypoint: W): WaypointsMatrix<WaypointsZone> {
    const area = elementOf(waypoint);
    return waypointsZoneMatrix(
      area !== null && zoneElement(area, "chrome") !== null,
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
    return element === elementOf(at) ? at : waypointsPath(at, zoneOf(element));
  }

  function alignedNeighbor(
    from: HTMLElement,
    at: W,
    direction: WaypointsDirection,
  ): W | null {
    const across = direction === "left" || direction === "right";
    const box = from.getBoundingClientRect();
    const centre = across
      ? (box.top + box.bottom) / 2
      : (box.left + box.right) / 2;
    const distance = (waypoint: W) => {
      const area = elementOf(waypoint)?.getBoundingClientRect();
      if (!area) return Infinity;
      const [low, high] = across
        ? [area.top, area.bottom]
        : [area.left, area.right];
      return Math.max(0, low - centre, centre - high);
    };
    const neighbors = waypointsNeighbors(matrix.value, at, direction);
    let best: W | null = null;
    for (const waypoint of neighbors) {
      if (best === null || distance(waypoint) < distance(best)) best = waypoint;
    }
    return best;
  }

  function onArrow(event: KeyboardEvent): void {
    const direction = ARROW_DIRECTIONS[event.key];
    if (!direction || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return;
    const at = waypointOf(active);
    const area = at === null ? null : elementOf(at);
    if (at === null || !area) return;
    if (isTextField(active)) {
      const vertical = direction === "up" || direction === "down";
      if (vertical && active instanceof HTMLTextAreaElement) return;
      if (!vertical && !isPadEvent(event) && !caretAtEdge(active, direction)) {
        return;
      }
    } else if (ownsArrowKeys(active)) {
      return;
    }
    if (event.isTrusted && active.closest("[focusgroup]")) return;
    if (hasOpenEscapable() && !topEscapablePanel()?.contains(active)) return;
    event.preventDefault();
    void transition({ kind: "arrow", direction }, () =>
      moveFrom(active, at, area, direction),
    );
  }

  function moveFrom(
    active: HTMLElement,
    at: W,
    area: HTMLElement,
    direction: WaypointsDirection,
  ): void {
    if (active !== area) {
      const zone = zoneOf(active);
      const scope = zoneElement(area, zone) ?? area;
      if (moveFocus(active, direction, scope, { diagonals: false })) return;
      const nextZone = waypointsNeighbor(zonesOf(at), zone, direction);
      if (nextZone && enterZone(at, nextZone)) return;
    }
    const next =
      active === area
        ? waypointsNeighbor(matrix.value, at, direction, cameFrom)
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
    const next = waypointsNeighbor(matrix.value, at, direction, cameFrom);
    if (next) resume(next);
  }

  async function transition(
    input: WaypointsInput,
    run: () => void,
  ): Promise<void> {
    const before = focusedElement();
    pressRung = null;
    run();
    await new Promise((settled) => setTimeout(settled));
    const after = focusedElement();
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
    event.preventDefault();
    step(event.shiftKey ? -1 : 1);
  });

  useEventListener(window, "gamepad:rightstick", (event) =>
    jump(event.detail.direction),
  );

  useEventListener(window, "keydown", onArrow);

  useEventListener(root, "focusin", (event: FocusEvent) => {
    const target = event.target;
    const at = waypointOf(target instanceof Element ? target : null);
    if (at === null || !(target instanceof HTMLElement)) return;
    lastFocused = { waypoint: at, element: target };
    const area = elementOf(at);
    if (area && target !== area) {
      const remembered = { element: target, key: focusKeyOf(target, area) };
      memory.set(at, remembered);
      zoneMemory.set(waypointsPath(at, zoneOf(target)), remembered);
    }
  });

  useMutationObserver(
    root,
    () => {
      const last = lastFocused;
      if (!last || canFocus(last.element)) return;
      if (!focusIsLost() && document.activeElement !== last.element) return;
      if (!elementOf(last.waypoint)) return;
      lastFocused = null;
      enter(last.waypoint);
    },
    {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled"],
    },
  );

  function restoreFocus(target: HTMLElement | null): void {
    const stillThere =
      target?.isConnected &&
      (!root.value?.contains(target) || waypointOf(target) !== null);
    if (target && stillThere) {
      focusFromInput(target);
      return;
    }
    goTo(home());
  }

  const focusBeforePanel = new Map<W, HTMLElement | null>();

  for (const panel of order) {
    const revealed = panels[panel];
    if (!revealed) continue;
    watch(revealed, async (isRevealed) => {
      if (isRevealed) {
        focusBeforePanel.set(panel, focusedElement());
        await nextTick();
        goTo(panel);
        return;
      }
      const before = focusBeforePanel.get(panel) ?? null;
      focusBeforePanel.delete(panel);
      await nextTick();
      if (focusIsLost()) restoreFocus(before);
    });
  }

  function landPadFocus(): void {
    if (modality.value === "pad" && focusIsLost()) enter(home());
  }

  watch(modality, landPadFocus);
  onMounted(() => requestAnimationFrame(landPadFocus));

  const waypoints: Waypoints<W> = {
    matrix,
    zonesOf,
    observe,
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
    transition,
  };

  watch(
    root,
    (element, previous) => {
      if (previous) WAYPOINTS_ROOTS.delete(previous);
      if (element) WAYPOINTS_ROOTS.set(element, waypoints);
    },
    { immediate: true, flush: "sync" },
  );
  onScopeDispose(() => {
    if (root.value) WAYPOINTS_ROOTS.delete(root.value);
  });

  return waypoints;
}
