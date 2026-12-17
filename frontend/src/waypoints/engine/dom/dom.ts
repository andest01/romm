import { FOCUS_KEY_ATTRIBUTE, FOCUSABLE_SELECTOR } from "@/utils/spatialNav";
import {
  WAYPOINTS_ENTRY_ATTRIBUTE,
  type WaypointsEntry,
  type WaypointsEntryRung,
  type WaypointsZone,
} from "@/waypoints/waypoints.entry";
import { WAYPOINTS_ZONE_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export interface WaypointsEngineMemory {
  element: HTMLElement;
  key: string | null;
}

const WAYPOINTS_ENGINE_CHROME = `[${WAYPOINTS_ZONE_ATTRIBUTE}="chrome"]`;

function isShown(element: HTMLElement): boolean {
  return (
    typeof element.checkVisibility !== "function" || element.checkVisibility()
  );
}

export function waypointsEngineCanFocus(element: HTMLElement): boolean {
  return (
    element.isConnected && !element.matches(":disabled") && isShown(element)
  );
}

export function waypointsEngineFocused(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body
    ? active
    : null;
}

export function waypointsEngineFocusIsLost(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body;
}

export function waypointsEngineFocusIsFor(root: HTMLElement | null): boolean {
  if (!root) return false;
  return waypointsEngineFocusIsLost() || root.contains(document.activeElement);
}

export function waypointsEngineFocusKeyOf(
  element: HTMLElement,
  area: HTMLElement,
): string | null {
  const keyed = element.closest(`[${FOCUS_KEY_ATTRIBUTE}]`);
  return keyed && area.contains(keyed)
    ? keyed.getAttribute(FOCUS_KEY_ATTRIBUTE)
    : null;
}

export function waypointsEngineFirstFocusable(
  area: HTMLElement,
  accept: (element: HTMLElement) => boolean = () => true,
): HTMLElement | null {
  return (
    Array.from(area.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).find(
      (element) => isShown(element) && accept(element),
    ) ?? null
  );
}

export function waypointsEngineZoneOf(element: HTMLElement): WaypointsZone {
  return element.closest(WAYPOINTS_ENGINE_CHROME) === null
    ? "content"
    : "chrome";
}

export function waypointsEngineInZone(
  zone: WaypointsZone,
): (element: HTMLElement) => boolean {
  return (element) => waypointsEngineZoneOf(element) === zone;
}

export function waypointsEngineZoneElement(
  area: HTMLElement,
  zone: WaypointsZone,
): HTMLElement | null {
  return area.querySelector<HTMLElement>(
    `[${WAYPOINTS_ZONE_ATTRIBUTE}="${zone}"]`,
  );
}

function focusableAt(element: HTMLElement): HTMLElement | null {
  return element.matches(FOCUSABLE_SELECTOR)
    ? element
    : waypointsEngineFirstFocusable(element);
}

export function waypointsEngineMarkedIn(area: HTMLElement): HTMLElement | null {
  const marked = Array.from(
    area.querySelectorAll<HTMLElement>(`[${WAYPOINTS_ENTRY_ATTRIBUTE}]`),
  ).find(waypointsEngineCanFocus);
  return marked ? focusableAt(marked) : null;
}

export function waypointsEngineRememberedIn(
  remembered: WaypointsEngineMemory | undefined,
  area: HTMLElement,
): HTMLElement | null {
  if (!remembered) return null;
  const { element, key } = remembered;
  if (area.contains(element) && waypointsEngineCanFocus(element)) {
    return element;
  }
  if (key === null) return null;
  const keyed = area.querySelector<HTMLElement>(
    `[${FOCUS_KEY_ATTRIBUTE}="${CSS.escape(key)}"]`,
  );
  return keyed && waypointsEngineCanFocus(keyed) ? focusableAt(keyed) : null;
}

export function waypointsEngineEntryOf(
  area: HTMLElement,
  element: HTMLElement,
  rung: WaypointsEntryRung,
): WaypointsEntry {
  return {
    element,
    rung,
    zone: element === area ? null : waypointsEngineZoneOf(element),
  };
}
