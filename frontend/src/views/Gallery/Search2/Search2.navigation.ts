import type { SpatialDirection } from "@/utils/spatialNav";
import {
  SEARCH2_WAYPOINTS,
  type Search2LayoutCover,
  type Search2Waypoint,
} from "./Search2.layout";

export type Search2NavigationDirection = SpatialDirection;

export type Search2NavigationMatrix<W extends string = Search2Waypoint> =
  readonly (readonly W[])[];

export const SEARCH2_NAVIGATION_MATRIX_DOCKED = [
  ["advancedSearch", "query"],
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

export const SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED = [
  ["advancedSearch", "query", "details"],
  ["advancedSearch", "games", "details"],
] as const satisfies Search2NavigationMatrix;

export const SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED = [
  ["query", "details"],
  ["games", "details"],
] as const satisfies Search2NavigationMatrix;

export const SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED = [
  ["query"],
  ["details"],
] as const satisfies Search2NavigationMatrix;

export interface Search2NavigationLayout {
  cover: Search2LayoutCover;
  advancedSearchShown: boolean;
  detailsRevealed: boolean;
}

export const SEARCH2_NAVIGATION_AREA_NAMES = {
  query: "query",
  advancedSearch: "advanced-search",
  games: "games",
  details: "details",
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

export function search2NavigationMatrixFor({
  cover,
  advancedSearchShown,
  detailsRevealed,
}: Search2NavigationLayout): Search2NavigationMatrix {
  if (cover === "details") return SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED;
  if (cover === "advancedSearch") return SEARCH2_NAVIGATION_MATRIX_COVERED;
  if (advancedSearchShown && detailsRevealed)
    return SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED;
  if (advancedSearchShown) return SEARCH2_NAVIGATION_MATRIX_DOCKED;
  if (detailsRevealed) return SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED;
  return SEARCH2_NAVIGATION_MATRIX_HIDDEN;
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
): Search2Waypoint[];
export function search2NavigationOrder<W extends string>(
  matrix: Search2NavigationMatrix<W>,
  order: readonly W[],
): W[];
export function search2NavigationOrder(
  matrix: Search2NavigationMatrix<string>,
  order: readonly string[] = SEARCH2_WAYPOINTS,
): string[] {
  const present = new Set(matrix.flat());
  return order.filter((waypoint) => present.has(waypoint));
}

export function search2NavigationNeighbors<W extends string>(
  matrix: Search2NavigationMatrix<W>,
  from: W,
  direction: Search2NavigationDirection,
): W[] {
  const [rowStep, columnStep] = SEARCH2_NAVIGATION_STEPS[direction];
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

export function search2NavigationNeighbor<W extends string>(
  matrix: Search2NavigationMatrix<W>,
  from: W,
  direction: Search2NavigationDirection,
  cameFrom: W | null = null,
): W | null {
  const neighbors = search2NavigationNeighbors(matrix, from, direction);
  if (cameFrom && neighbors.includes(cameFrom)) return cameFrom;
  return neighbors[0] ?? null;
}

export type Search2NavigationEntryRung =
  "remembered" | "marked" | "content" | "chrome" | "area";

export const SEARCH2_NAVIGATION_ENTRY_LADDER = [
  "remembered",
  "marked",
  "content",
  "chrome",
  "area",
] as const satisfies readonly Search2NavigationEntryRung[];

export const SEARCH2_NAVIGATION_ZONE_ATTRIBUTE = "data-search2-zone";

export type Search2NavigationZone = "chrome" | "content";

export const SEARCH2_NAVIGATION_ZONE_MATRIX = [
  ["chrome"],
  ["content"],
] as const satisfies Search2NavigationMatrix<Search2NavigationZone>;

export function search2NavigationZoneMatrix(
  hasChrome: boolean,
): Search2NavigationMatrix<Search2NavigationZone> {
  return SEARCH2_NAVIGATION_ZONE_MATRIX.filter(
    ([zone]) => hasChrome || zone !== "chrome",
  );
}

export function search2NavigationPath(
  waypoint: string,
  zone?: Search2NavigationZone,
): string {
  return zone ? `${waypoint}.${zone}` : waypoint;
}

export interface Search2NavigationHeader {
  role: "group";
  "aria-label": string;
  [SEARCH2_NAVIGATION_ZONE_ATTRIBUTE]: Extract<Search2NavigationZone, "chrome">;
}

export function search2NavigationHeader(
  label: string,
): Search2NavigationHeader {
  return {
    role: "group",
    "aria-label": label,
    [SEARCH2_NAVIGATION_ZONE_ATTRIBUTE]: "chrome",
  };
}

export const SEARCH2_NAVIGATION_ENTRY_ATTRIBUTE = "data-search2-entry";

export type Search2NavigationLastRung = "leave" | "stay";

export const SEARCH2_NAVIGATION_LAST_RUNG: Search2NavigationLastRung = "leave";

export type Search2NavigationBackStep =
  | "closeAdvancedSearch"
  | "closeDetails"
  | "toQuery"
  | "clearQuery"
  | "leave"
  | "stay";

export interface Search2NavigationBackState {
  waypoint: Search2Waypoint | null;
  inSearchField: boolean;
  queryText: string;
  lastRung: Search2NavigationLastRung;
}

export type Search2NavigationBackPlace =
  | "inAdvancedSearch"
  | "inDetails"
  | "outsideQuery"
  | "inQueryOffField"
  | "inQueryWithText"
  | "inQueryEmpty";

export type Search2NavigationBackCheck = "queryHasText" | "leaveOnLastRung";

export interface Search2NavigationBackMove {
  step: Search2NavigationBackStep;
  goesTo: Search2NavigationBackPlace | "whereItWas" | "leftPage";
}

export interface Search2NavigationBackRule {
  if?: { check: Search2NavigationBackCheck; then: Search2NavigationBackMove };
  otherwise: Search2NavigationBackMove;
}

const TO_QUERY = {
  if: {
    check: "queryHasText",
    then: { step: "toQuery", goesTo: "inQueryWithText" },
  },
  otherwise: { step: "toQuery", goesTo: "inQueryEmpty" },
} as const satisfies Search2NavigationBackRule;

export const SEARCH2_NAVIGATION_BACK_LADDER = {
  inAdvancedSearch: {
    otherwise: { step: "closeAdvancedSearch", goesTo: "whereItWas" },
  },
  inDetails: {
    otherwise: { step: "closeDetails", goesTo: "whereItWas" },
  },
  outsideQuery: TO_QUERY,
  inQueryOffField: TO_QUERY,
  inQueryWithText: {
    otherwise: { step: "clearQuery", goesTo: "inQueryEmpty" },
  },
  inQueryEmpty: {
    if: {
      check: "leaveOnLastRung",
      then: { step: "leave", goesTo: "leftPage" },
    },
    otherwise: { step: "stay", goesTo: "inQueryEmpty" },
  },
} as const satisfies Record<
  Search2NavigationBackPlace,
  Search2NavigationBackRule
>;

const SEARCH2_NAVIGATION_BACK_CHECKS = {
  queryHasText: (state) => state.queryText !== "",
  leaveOnLastRung: (state) => state.lastRung === "leave",
} as const satisfies Record<
  Search2NavigationBackCheck,
  (state: Search2NavigationBackState) => boolean
>;

export function search2NavigationBackPlace(
  state: Search2NavigationBackState,
): Search2NavigationBackPlace {
  if (state.waypoint === "advancedSearch") return "inAdvancedSearch";
  if (state.waypoint === "details") return "inDetails";
  if (state.waypoint !== "query") return "outsideQuery";
  if (!state.inSearchField) return "inQueryOffField";
  if (state.queryText !== "") return "inQueryWithText";
  return "inQueryEmpty";
}

export function search2NavigationBackMove(
  state: Search2NavigationBackState,
): Search2NavigationBackMove {
  const rule: Search2NavigationBackRule =
    SEARCH2_NAVIGATION_BACK_LADDER[search2NavigationBackPlace(state)];
  if (rule.if && SEARCH2_NAVIGATION_BACK_CHECKS[rule.if.check](state)) {
    return rule.if.then;
  }
  return rule.otherwise;
}

export function search2NavigationBackStep(
  state: Search2NavigationBackState,
): Search2NavigationBackStep {
  return search2NavigationBackMove(state).step;
}
