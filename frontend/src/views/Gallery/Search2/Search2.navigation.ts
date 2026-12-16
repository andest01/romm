import type { WaypointsMatrix } from "@/waypoints/waypoints.matrix";
import type { Search2LayoutCover, Search2Waypoint } from "./Search2.layout";

export type Search2NavigationMatrix = WaypointsMatrix<Search2Waypoint>;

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

export type Search2NavigationLastStep = "leave" | "stay";

export const SEARCH2_NAVIGATION_LAST_STEP: Search2NavigationLastStep = "leave";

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
  lastStep: Search2NavigationLastStep;
}

export type Search2NavigationBackPlace =
  | "inAdvancedSearch"
  | "inDetails"
  | "outsideQuery"
  | "inQueryOffField"
  | "inQueryWithText"
  | "inQueryEmpty";

export type Search2NavigationBackCheck = "queryHasText" | "leaveOnLastStep";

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

export const SEARCH2_NAVIGATION_BACK_TABLE = {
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
      check: "leaveOnLastStep",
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
  leaveOnLastStep: (state) => state.lastStep === "leave",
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
    SEARCH2_NAVIGATION_BACK_TABLE[search2NavigationBackPlace(state)];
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
