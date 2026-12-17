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
import { WAYPOINTS_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export interface Search2LayoutViewBreakpoints {
  readonly xs: boolean;
  readonly smAndDown: boolean;
}

export type Search2LayoutViewStatuses = Pick<
  Search2LayoutProps,
  "advancedSearchStatus" | "detailsStatus"
>;

export interface Search2LayoutView {
  readonly advancedSearchRevealed: boolean;
  readonly advancedSearchShown: boolean;
  readonly advancedSearchHidden: boolean;
  readonly detailsRevealed: boolean;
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
  detailsStatus: Search2LayoutStatus,
): readonly string[] {
  return [
    `search2-layout--advanced-search-${statusOf(advancedSearchShown)}`,
    `search2-layout--details-${detailsStatus}`,
  ];
}

export function search2LayoutView(
  { advancedSearchStatus, detailsStatus }: Readonly<Search2LayoutViewStatuses>,
  { xs, smAndDown }: Search2LayoutViewBreakpoints,
): Search2LayoutView {
  const detailsRevealed = revealed(detailsStatus);
  const advancedSearchRevealed = revealed(advancedSearchStatus);
  const detailsCovers = smAndDown && detailsRevealed;
  const advancedSearchShown = advancedSearchRevealed && !detailsCovers;
  const covers = {
    advancedSearch: xs && advancedSearchShown,
    details: detailsCovers,
  };
  const cover = search2LayoutViewCover(covers);
  return {
    advancedSearchRevealed,
    advancedSearchShown,
    advancedSearchHidden: !advancedSearchShown,
    detailsRevealed,
    covers,
    cover,
    home: cover === "none" ? "games" : cover,
    classes: search2LayoutViewClasses(advancedSearchShown, detailsStatus),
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
