import type { Component } from "vue";

export type Search2Waypoint = "query" | "advancedSearch" | "games";

export const SEARCH2_WAYPOINTS = [
  "query",
  "advancedSearch",
  "games",
] as const satisfies readonly Search2Waypoint[];

export type Search2AdvancedSearchStatus = "revealed" | "hidden";

export type Search2LayoutProps = {
  [Waypoint in Search2Waypoint]: Component;
} & {
  advancedSearchStatus: Search2AdvancedSearchStatus;
};

export interface Search2LayoutEmits {
  waypoint: [waypoint: Search2Waypoint];
  closeAdvancedSearch: [];
}
