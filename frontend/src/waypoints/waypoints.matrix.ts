import type { SpatialDirection } from "@/utils/spatialNav";
import type { WaypointsZone } from "@/waypoints/waypoints.entry";

export type WaypointsDirection = SpatialDirection;

export type WaypointsMatrix<W extends string> = readonly (readonly W[])[];

export const WAYPOINTS_ATTRIBUTE = "data-waypoint";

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

export function waypointsNeighbors<W extends string>(
  matrix: WaypointsMatrix<W>,
  from: W,
  direction: WaypointsDirection,
): W[] {
  const [rowStep, columnStep] = WAYPOINTS_STEPS[direction];
  const found: W[] = [];
  matrix.forEach((row, rowIndex) =>
    row.forEach((waypoint, columnIndex) => {
      if (waypoint !== from) return;
      let r = rowIndex + rowStep;
      let c = columnIndex + columnStep;
      while (matrix[r]?.[c] === from) {
        r += rowStep;
        c += columnStep;
      }
      const next = matrix[r]?.[c];
      if (next && !found.includes(next)) found.push(next);
    }),
  );
  return found;
}

export function waypointsNeighbor<W extends string>(
  matrix: WaypointsMatrix<W>,
  from: W,
  direction: WaypointsDirection,
  cameFrom: W | null = null,
): W | null {
  const neighbors = waypointsNeighbors(matrix, from, direction);
  if (cameFrom && neighbors.includes(cameFrom)) return cameFrom;
  return neighbors[0] ?? null;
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
