import type { SpatialDirection } from "@/utils/spatialNav";
import type {
  Search2AdvancedSearchStatus,
  Search2Waypoint,
} from "./Search2.layout";

export type Search2NavigationDirection = SpatialDirection;

export type Search2NavigationMatrix = readonly (readonly Search2Waypoint[])[];

export const SEARCH2_NAVIGATION_MATRIX_DOCKED = [
  ["query", "query"],
  ["advancedSearch", "games"],
] as const satisfies Search2NavigationMatrix;

export const SEARCH2_NAVIGATION_MATRIX_HIDDEN = [
  ["query"],
  ["games"],
] as const satisfies Search2NavigationMatrix;

export const SEARCH2_NAVIGATION_MATRIX_COVERED = [
  ["query"],
  ["advancedSearch"],
] as const satisfies Search2NavigationMatrix;

export const SEARCH2_NAVIGATION_AREA_NAMES = {
  query: "query",
  advancedSearch: "advanced-search",
  games: "games",
} as const satisfies Record<Search2Waypoint, string>;

const SEARCH2_NAVIGATION_STEPS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
} as const satisfies Record<
  Search2NavigationDirection,
  readonly [number, number]
>;

export function search2NavigationMatrixFor(
  advancedSearchStatus: Search2AdvancedSearchStatus,
  advancedSearchCoversGames: boolean,
): Search2NavigationMatrix {
  if (advancedSearchStatus === "hidden")
    return SEARCH2_NAVIGATION_MATRIX_HIDDEN;
  return advancedSearchCoversGames
    ? SEARCH2_NAVIGATION_MATRIX_COVERED
    : SEARCH2_NAVIGATION_MATRIX_DOCKED;
}

export function search2NavigationGridAreas(
  matrix: Search2NavigationMatrix,
): string {
  return matrix
    .map(
      (row) =>
        `"${row.map((waypoint) => SEARCH2_NAVIGATION_AREA_NAMES[waypoint]).join(" ")}"`,
    )
    .join(" ");
}

export function search2NavigationOrder(
  matrix: Search2NavigationMatrix,
): Search2Waypoint[] {
  return [...new Set(matrix.flat())];
}

export function search2NavigationNeighbors(
  matrix: Search2NavigationMatrix,
  from: Search2Waypoint,
  direction: Search2NavigationDirection,
): Search2Waypoint[] {
  const [rowStep, columnStep] = SEARCH2_NAVIGATION_STEPS[direction];
  const found: Search2Waypoint[] = [];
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

export function search2NavigationNeighbor(
  matrix: Search2NavigationMatrix,
  from: Search2Waypoint,
  direction: Search2NavigationDirection,
  cameFrom: Search2Waypoint | null = null,
): Search2Waypoint | null {
  const neighbors = search2NavigationNeighbors(matrix, from, direction);
  if (cameFrom && neighbors.includes(cameFrom)) return cameFrom;
  return neighbors[0] ?? null;
}

export type Search2NavigationLastRung = "leave" | "stay";

export type Search2NavigationBackStep =
  "closeAdvancedSearch" | "toQuery" | "clearQuery" | "leave" | "stay";

export interface Search2NavigationBackState {
  advancedSearchCoversGames: boolean;
  waypoint: Search2Waypoint | null;
  queryText: string;
  lastRung: Search2NavigationLastRung;
}

export function search2NavigationBackStep(
  state: Search2NavigationBackState,
): Search2NavigationBackStep {
  if (state.advancedSearchCoversGames) return "closeAdvancedSearch";
  if (state.waypoint !== "query") return "toQuery";
  if (state.queryText !== "") return "clearQuery";
  return state.lastRung;
}
