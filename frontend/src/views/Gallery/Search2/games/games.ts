import type { Component } from "vue";
import type { LocationQueryValue } from "vue-router";
import type { Search2GamesState } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";

export interface Search2GamesGameProps {
  rom: Search2RomModel;
  current?: boolean;
  selected?: boolean;
}

export interface Search2GamesGameEmits {
  open: [id: Search2RomModel["id"]];
}

export interface Search2GamesDisplayProps extends Pick<
  Search2GamesState<Search2RomModel>,
  "activeRomId" | "selectedRomIds"
> {
  roms: readonly Search2RomModel[];
}

export type Search2GamesDisplayItem = Required<Search2GamesGameProps>;

export function search2GamesDisplayItems({
  roms,
  activeRomId,
  selectedRomIds,
}: Search2GamesDisplayProps): readonly Search2GamesDisplayItem[] {
  return roms.map((rom) => ({
    rom,
    current: rom.id === activeRomId,
    selected: selectedRomIds.has(rom.id),
  }));
}

export interface Search2GamesGameAttrs {
  root: { "data-current"?: ""; "data-selected"?: "" };
  open: { "aria-current"?: "true" };
}

export function search2GamesGameAttrs({
  current = false,
  selected = false,
}: Pick<Search2GamesGameProps, "current" | "selected">): Search2GamesGameAttrs {
  return {
    root: {
      ...(current && { "data-current": "" }),
      ...(selected && { "data-selected": "" }),
    },
    open: { ...(current && { "aria-current": "true" }) },
  };
}

export type Search2GamesDisplay = "tile" | "grid" | "table";

export type Search2GamesDisplayIcon =
  "mdi-view-agenda-outline" | "mdi-view-grid-outline" | "mdi-view-list";

export interface Search2GamesDisplayOption<
  Id extends Search2GamesDisplay = Search2GamesDisplay,
> {
  readonly id: Id;
  readonly icon: Search2GamesDisplayIcon;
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
  fallback?: Component | undefined;
  listing?: Search2GamesDisplayProps | undefined;
}

export function search2GamesShown({
  display,
  displays,
  fallback,
}: Readonly<Search2GamesProps>): Component | undefined {
  return displays[display] ?? fallback;
}
