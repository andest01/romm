import {
  type Search2LayoutCover,
  type Search2LayoutPanel,
  type Search2LayoutProps,
  type Search2LayoutStatus,
  type Search2Waypoint,
} from "@/views/Gallery/Search2/Search2.layout";
import {
  type Search2NavigationMatrix,
  search2NavigationMatrixFor,
} from "@/views/Gallery/Search2/Search2.navigation";
import {
  SEARCH2_DETAILS_VIEW_OPTIONS,
  SEARCH2_DETAILS_VIEWS,
  type Search2DetailsView,
  type Search2DetailsViewOption,
} from "@/views/Gallery/Search2/details/details";
import { WAYPOINTS_KEYSHORTCUTS } from "@/waypoints/waypoints.engine";
import type {
  WaypointsPanel,
  WaypointsReveal,
} from "@/waypoints/waypoints.events";
import { WAYPOINTS_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export interface Search2LayoutViewBreakpoints {
  readonly xs: boolean;
  readonly smAndDown: boolean;
}

export type Search2LayoutViewStatuses = Pick<
  Search2LayoutProps,
  "advancedSearchStatus" | "detailsStatus"
> & {
  readonly [Focus in "advancedSearchFocus" | "detailsFocus"]?:
    WaypointsReveal["focus"] | undefined;
};

export interface Search2LayoutView {
  readonly advancedSearchRevealed: boolean;
  readonly advancedSearchShown: boolean;
  readonly advancedSearchHidden: boolean;
  readonly detailsRevealed: boolean;
  readonly panels: Readonly<Record<Search2LayoutPanel, WaypointsPanel>>;
  readonly covers: Readonly<Record<Search2LayoutPanel, boolean>>;
  readonly cover: Search2LayoutCover;
  readonly home: Search2Waypoint;
  readonly classes: readonly string[];
  readonly matrix: Search2NavigationMatrix;
}

export interface Search2LayoutViewWaypointAttrs {
  readonly [WAYPOINTS_ATTRIBUTE]: Search2Waypoint;
  readonly tabindex: -1;
  readonly "aria-keyshortcuts": string;
}

const waypointAttrs = (
  waypoint: Search2Waypoint,
): Search2LayoutViewWaypointAttrs => ({
  [WAYPOINTS_ATTRIBUTE]: waypoint,
  tabindex: -1,
  "aria-keyshortcuts": WAYPOINTS_KEYSHORTCUTS,
});

export const SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS = {
  query: waypointAttrs("query"),
  advancedSearch: waypointAttrs("advancedSearch"),
  games: waypointAttrs("games"),
  details: waypointAttrs("details"),
} as const satisfies Record<Search2Waypoint, Search2LayoutViewWaypointAttrs>;

const revealed = (status: Search2LayoutStatus): boolean =>
  status === "revealed";

const statusOf = (shown: boolean): Search2LayoutStatus =>
  shown ? "revealed" : "hidden";

function search2LayoutViewCover(
  covers: Readonly<Record<Search2LayoutPanel, boolean>>,
): Search2LayoutCover {
  if (covers.details) return "details";
  if (covers.advancedSearch) return "advancedSearch";
  return "none";
}

function search2LayoutViewClasses(
  advancedSearchShown: boolean,
  detailsRevealed: boolean,
): readonly string[] {
  return [
    `search2-layout--advanced-search-${statusOf(advancedSearchShown)}`,
    `search2-layout--details-${statusOf(detailsRevealed)}`,
  ];
}

function search2LayoutViewPanels({
  advancedSearchStatus,
  advancedSearchFocus = "follow",
  detailsStatus,
  detailsFocus = "follow",
}: Readonly<Search2LayoutViewStatuses>): Search2LayoutView["panels"] {
  return {
    advancedSearch: {
      revealed: revealed(advancedSearchStatus),
      focus: advancedSearchFocus,
    },
    details: { revealed: revealed(detailsStatus), focus: detailsFocus },
  };
}

export function search2LayoutView(
  statuses: Readonly<Search2LayoutViewStatuses>,
  { xs, smAndDown }: Search2LayoutViewBreakpoints,
): Search2LayoutView {
  const panels = search2LayoutViewPanels(statuses);
  const detailsRevealed = panels.details.revealed;
  const detailsCovers = smAndDown && detailsRevealed;
  const advancedSearchShown = panels.advancedSearch.revealed && !detailsCovers;
  const covers = {
    advancedSearch: xs && advancedSearchShown,
    details: detailsCovers,
  };
  const cover = search2LayoutViewCover(covers);
  return {
    advancedSearchRevealed: panels.advancedSearch.revealed,
    advancedSearchShown,
    advancedSearchHidden: !advancedSearchShown,
    detailsRevealed,
    panels,
    covers,
    cover,
    home: cover === "none" ? "games" : cover,
    classes: search2LayoutViewClasses(advancedSearchShown, detailsRevealed),
    matrix: search2NavigationMatrixFor({
      cover,
      advancedSearchShown,
      detailsRevealed,
    }),
  };
}

export interface Search2LayoutViewDetailsSwapItem extends Search2DetailsViewOption {
  readonly active: boolean;
}

export function search2LayoutViewDetailsSwap(
  selected: Search2DetailsView,
): readonly Search2LayoutViewDetailsSwapItem[] {
  return SEARCH2_DETAILS_VIEWS.map((id) => ({
    ...SEARCH2_DETAILS_VIEW_OPTIONS[id],
    active: id === selected,
  }));
}

export function search2LayoutViewDetailsHidden(
  selected: Search2DetailsView,
): Readonly<Record<Search2DetailsView, boolean>> {
  return {
    gameDetails: selected !== "gameDetails",
    collectionDetails: selected !== "collectionDetails",
  };
}
