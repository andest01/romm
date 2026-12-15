import type { Component } from "vue";
import type { LocationQueryValue } from "vue-router";

export type Search2GamesDisplay = "tile" | "grid" | "table";

export interface Search2GamesDisplayOption<
  Id extends Search2GamesDisplay = Search2GamesDisplay,
> {
  readonly id: Id;
  readonly icon: `mdi-${string}`;
}

type Search2GamesDisplayRegistry = {
  readonly [Id in Search2GamesDisplay]: Search2GamesDisplayOption<Id>;
};

export const SEARCH2_GAMES_DISPLAYS: Search2GamesDisplayRegistry = {
  tile: { id: "tile", icon: "mdi-view-agenda-outline" },
  grid: { id: "grid", icon: "mdi-view-grid-outline" },
  table: { id: "table", icon: "mdi-view-list" },
};

type Search2GamesCoversEveryDisplay<T extends readonly Search2GamesDisplay[]> =
  [Search2GamesDisplay] extends [T[number]]
    ? T
    : readonly ["missing a display", Exclude<Search2GamesDisplay, T[number]>];

function search2GamesDisplayOrder<
  const T extends readonly Search2GamesDisplay[],
>(ids: T & Search2GamesCoversEveryDisplay<T>): T {
  return ids;
}

export const SEARCH2_GAMES_DISPLAY_ORDER = search2GamesDisplayOrder([
  "tile",
  "grid",
  "table",
]);

export const SEARCH2_GAMES_DEFAULT_DISPLAY =
  "grid" satisfies Search2GamesDisplay;

export type Search2GamesQueryValue =
  LocationQueryValue | LocationQueryValue[] | undefined;

export function isSearch2GamesDisplay(
  value: unknown,
): value is Search2GamesDisplay {
  return (
    typeof value === "string" && Object.hasOwn(SEARCH2_GAMES_DISPLAYS, value)
  );
}

export function parseSearch2GamesDisplay(
  value: Search2GamesQueryValue,
): Search2GamesDisplay | null {
  return isSearch2GamesDisplay(value) ? value : null;
}

export interface Search2GamesProps {
  display: Search2GamesDisplay;
  displays: { readonly [Id in Search2GamesDisplay]?: Component };
  fallback?: Component;
}
