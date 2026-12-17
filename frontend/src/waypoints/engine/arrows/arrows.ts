import { isPadEvent } from "@/composables/useGamepad";
import { isTextField, ownsArrowKeys } from "@/composables/useSpatialNav";
import {
  hasOpenEscapable,
  topEscapablePanel,
} from "@/lib/overlays/RDialog/escapeStack";
import { ARROW_DIRECTIONS } from "@/utils/spatialNav";
import type { WaypointsDirection } from "@/waypoints/waypoints.matrix";

export type WaypointsEngineRect = Pick<
  DOMRectReadOnly,
  "top" | "bottom" | "left" | "right"
>;

export interface WaypointsEngineCandidate<W extends string> {
  waypoint: W;
  rect: WaypointsEngineRect | null;
}

type WaypointsEngineCaret = Pick<
  HTMLInputElement,
  "selectionStart" | "selectionEnd"
>;

function caretOf(
  field: HTMLInputElement | HTMLTextAreaElement,
): WaypointsEngineCaret | null {
  try {
    return {
      selectionStart: field.selectionStart,
      selectionEnd: field.selectionEnd,
    };
  } catch {
    return null;
  }
}

export function waypointsEngineCaretAtEdge(
  field: HTMLInputElement | HTMLTextAreaElement,
  direction: WaypointsDirection,
): boolean {
  const caret = caretOf(field);
  if (caret === null) return true;
  const { selectionStart: start, selectionEnd: end } = caret;
  if (start === null || end === null) return true;
  if (start !== end) return false;
  return direction === "left" ? start === 0 : end === field.value.length;
}

export type WaypointsEngineArrowKept =
  | "notArrow"
  | "claimedElsewhere"
  | "modified"
  | "caret"
  | "multiline"
  | "widget"
  | "focusgroup"
  | "overlay";

export type WaypointsEngineArrowVerdict =
  | { claimed: true; direction: WaypointsDirection }
  | { claimed: false; kept: WaypointsEngineArrowKept };

function keptByControl(
  event: KeyboardEvent,
  active: HTMLElement,
  direction: WaypointsDirection,
): WaypointsEngineArrowKept | null {
  if (!isTextField(active)) return ownsArrowKeys(active) ? "widget" : null;
  if (direction === "up" || direction === "down") {
    return active instanceof HTMLTextAreaElement ? "multiline" : null;
  }
  if (isPadEvent(event) || waypointsEngineCaretAtEdge(active, direction)) {
    return null;
  }
  return "caret";
}

function isModified(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

function belowOverlay(active: HTMLElement): boolean {
  return hasOpenEscapable() && topEscapablePanel()?.contains(active) !== true;
}

function keptBy(
  event: KeyboardEvent,
  active: HTMLElement,
  direction: WaypointsDirection,
): WaypointsEngineArrowKept | null {
  if (isModified(event)) return "modified";
  const control = keptByControl(event, active, direction);
  if (control !== null) return control;
  if (event.isTrusted && active.closest("[focusgroup]") !== null) {
    return "focusgroup";
  }
  return belowOverlay(active) ? "overlay" : null;
}

export function waypointsEngineArrowVerdict(
  event: KeyboardEvent,
  active: HTMLElement,
): WaypointsEngineArrowVerdict {
  const direction = ARROW_DIRECTIONS[event.key];
  if (direction === undefined) return { claimed: false, kept: "notArrow" };
  if (event.defaultPrevented) {
    return { claimed: false, kept: "claimedElsewhere" };
  }
  const kept = keptBy(event, active, direction);
  return kept === null
    ? { claimed: true, direction }
    : { claimed: false, kept };
}

export function waypointsEngineClaimsArrow(
  event: KeyboardEvent,
  active: HTMLElement,
): WaypointsDirection | null {
  const verdict = waypointsEngineArrowVerdict(event, active);
  return verdict.claimed ? verdict.direction : null;
}

export function waypointsEngineDistance(
  from: WaypointsEngineRect,
  direction: WaypointsDirection,
  rect: WaypointsEngineRect | null,
): number {
  if (rect === null) return Infinity;
  const across = direction === "left" || direction === "right";
  const centre = across
    ? (from.top + from.bottom) / 2
    : (from.left + from.right) / 2;
  const [low, high] = across
    ? [rect.top, rect.bottom]
    : [rect.left, rect.right];
  return Math.max(0, low - centre, centre - high);
}

export function waypointsEngineAligned<W extends string>(
  from: WaypointsEngineRect,
  direction: WaypointsDirection,
  candidates: readonly WaypointsEngineCandidate<W>[],
): W | null {
  const distance = ({ rect }: WaypointsEngineCandidate<W>) =>
    waypointsEngineDistance(from, direction, rect);
  const best = candidates.reduce<WaypointsEngineCandidate<W> | null>(
    (closest, candidate) =>
      closest === null || distance(candidate) < distance(closest)
        ? candidate
        : closest,
    null,
  );
  return best?.waypoint ?? null;
}
