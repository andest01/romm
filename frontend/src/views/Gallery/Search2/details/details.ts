export type Search2DetailsView = "gameDetails" | "collectionDetails";

export const SEARCH2_DETAILS_VIEWS = [
  "gameDetails",
  "collectionDetails",
] as const satisfies readonly Search2DetailsView[];
