import type { SpatialDirection } from "@/utils/spatialNav";
import type { WaypointsZone } from "@/waypoints/waypoints.entry";

export type WaypointsDirection = SpatialDirection;

export type WaypointsMatrix<W extends string> = readonly (readonly W[])[];

export const WAYPOINTS_ATTRIBUTE = "data-waypoint";

export const WAYPOINTS_ROOT_ATTRIBUTE = "data-waypoints-root";

export const WAYPOINTS_ZONE_ATTRIBUTE = "data-waypoint-zone";

const WAYPOINTS_STEPS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
} as const satisfies Record<WaypointsDirection, readonly [number, number]>;

export function waypointsOrder<W extends string>(
  matrix: WaypointsMatrix<W>,
  order: readonly W[],
): W[] {
  const present = new Set(matrix.flat());
  return order.filter((waypoint) => present.has(waypoint));
}

interface WaypointsWalk<W extends string> {
  readonly matrix: WaypointsMatrix<W>;
  readonly from: W;
  readonly step: readonly [number, number];
}

function waypointsBeyond<W extends string>(
  walk: WaypointsWalk<W>,
  row: number,
  column: number,
): W | undefined {
  const at = walk.matrix[row]?.[column];
  return at === walk.from
    ? waypointsBeyond(walk, row + walk.step[0], column + walk.step[1])
    : at;
}

export function waypointsNeighbors<W extends string>(
  matrix: WaypointsMatrix<W>,
  from: W,
  direction: WaypointsDirection,
): W[] {
  const step = WAYPOINTS_STEPS[direction];
  const walk = { matrix, from, step };
  const beyond = matrix.flatMap((row, rowIndex) =>
    row.flatMap((waypoint, columnIndex) =>
      waypoint === from
        ? [waypointsBeyond(walk, rowIndex + step[0], columnIndex + step[1])]
        : [],
    ),
  );
  return [...new Set(beyond.filter((next): next is W => next !== undefined))];
}

export function waypointsPrefer<W extends string>(
  neighbors: readonly W[],
  cameFrom: W | null,
): W | null {
  return cameFrom !== null && neighbors.includes(cameFrom)
    ? cameFrom
    : (neighbors[0] ?? null);
}

export function waypointsNeighbor<W extends string>(
  matrix: WaypointsMatrix<W>,
  from: W,
  direction: WaypointsDirection,
): W | null {
  return waypointsPrefer(waypointsNeighbors(matrix, from, direction), null);
}

export const WAYPOINTS_ZONE_MATRIX = [
  ["chrome"],
  ["content"],
] as const satisfies WaypointsMatrix<WaypointsZone>;

export function waypointsZoneMatrix(
  hasChrome: boolean,
): WaypointsMatrix<WaypointsZone> {
  return WAYPOINTS_ZONE_MATRIX.filter(
    ([zone]) => hasChrome || zone !== "chrome",
  );
}

export function waypointsPath(waypoint: string, zone?: WaypointsZone): string {
  return zone ? `${waypoint}.${zone}` : waypoint;
}

export interface WaypointsHeader {
  role: "group";
  "aria-label": string;
  [WAYPOINTS_ZONE_ATTRIBUTE]: Extract<WaypointsZone, "chrome">;
}

export function waypointsHeader(label: string): WaypointsHeader {
  return {
    role: "group",
    "aria-label": label,
    [WAYPOINTS_ZONE_ATTRIBUTE]: "chrome",
  };
}
