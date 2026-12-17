import type { Component } from "vue";
import type { Search2DetailsView } from "@/views/Gallery/Search2/details/details";
import type { WaypointsReveal } from "@/waypoints/waypoints.events";

export type Search2Waypoint = "query" | "advancedSearch" | "games" | "details";

export const SEARCH2_WAYPOINTS = [
  "query",
  "advancedSearch",
  "games",
  "details",
] as const satisfies readonly Search2Waypoint[];

export type Search2LayoutStatus = "revealed" | "hidden";

export type Search2LayoutPanel = "advancedSearch" | "details";

export type Search2LayoutCover = "none" | Search2LayoutPanel;

// export type Search2LayoutProps = {
//   [Waypoint in Search2Waypoint]: Component;
// } & {
//   advancedSearchStatus: Search2AdvancedSearchStatus;
// };

export type Search2LayoutProps = {
  [Waypoint in Exclude<Search2Waypoint, "details">]: Component;
} & {
  details: { [View in Search2DetailsView]: Component };
  selectedDetail: Search2DetailsView;
  advancedSearchStatus: Search2LayoutStatus;
  advancedSearchFocus?: WaypointsReveal["focus"];
  detailsStatus: Search2LayoutStatus;
  detailsFocus?: WaypointsReveal["focus"];
  queryText: string;
};

export interface Search2LayoutEmits {
  waypoint: [waypoint: Search2Waypoint];
  clearQuery: [];
  closeAdvancedSearch: [];
  closeDetails: [];
  toggleAdvancedSearch: [];
  toggleDetails: [];
  selectDetail: [view: Search2DetailsView];
}
