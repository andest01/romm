export type WaypointsZone = "chrome" | "content";

export type WaypointsEntryRung =
  "remembered" | "marked" | WaypointsZone | "area";

export const WAYPOINTS_ENTRY_LADDER = [
  "remembered",
  "marked",
  "content",
  "chrome",
  "area",
] as const satisfies readonly WaypointsEntryRung[];

export const WAYPOINTS_ENTRY_ATTRIBUTE = "data-waypoint-entry";

export interface WaypointsEntry {
  element: HTMLElement;
  rung: WaypointsEntryRung;
  zone: WaypointsZone | null;
}
