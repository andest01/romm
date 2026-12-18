export type Search2DetailsView = "gameDetails" | "collectionDetails";

export const SEARCH2_DETAILS_VIEWS = [
  "gameDetails",
  "collectionDetails",
] as const satisfies readonly Search2DetailsView[];

export type Search2DetailsIcon =
  "mdi-information-outline" | "mdi-bookmark-multiple-outline";

export interface Search2DetailsViewOption {
  readonly id: Search2DetailsView;
  readonly icon: Search2DetailsIcon;
  readonly labelKey: string;
}

export const SEARCH2_DETAILS_VIEW_OPTIONS = {
  gameDetails: {
    id: "gameDetails",
    icon: "mdi-information-outline",
    labelKey: "common.details",
  },
  collectionDetails: {
    id: "collectionDetails",
    icon: "mdi-bookmark-multiple-outline",
    labelKey: "common.collections",
  },
} as const satisfies Record<Search2DetailsView, Search2DetailsViewOption>;
