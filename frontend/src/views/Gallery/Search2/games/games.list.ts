import type { ItemRange } from "@/lib/structural/RVirtualScroller";
import { focusFromInput } from "@/utils/autofocus";
import { ARROW_DIRECTIONS } from "@/utils/spatialNav";
import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2GamesDisplayRowProps } from "@/views/Gallery/Search2/games/games";
import { WAYPOINTS_ENGINE_REGISTRY } from "@/waypoints/engine/registry/registry";
import { WAYPOINTS_ENTRY_ATTRIBUTE } from "@/waypoints/waypoints.entry";
import { WAYPOINTS_ROOT_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export const SEARCH2_GAMES_LIST_ATTRIBUTE = "data-search2-games-list";

export const SEARCH2_GAMES_LINE_ATTRS: Readonly<{ role: "row" }> = {
  role: "row",
};

export interface Search2GamesListAttrs {
  readonly tabindex: 0;
  readonly [SEARCH2_GAMES_LIST_ATTRIBUTE]: "";
  readonly [WAYPOINTS_ENTRY_ATTRIBUTE]: "";
  readonly "aria-activedescendant"?: string;
  readonly keepMounted?: number | undefined;
}

export function search2GamesItemId(position: Search2Position): string {
  return `search2-games-item-${position}`;
}

export function search2GamesListAttrs(
  keyPosition: Search2Position | null,
  rendered: ItemRange,
): Search2GamesListAttrs {
  const mounted =
    keyPosition !== null &&
    keyPosition >= rendered.first &&
    keyPosition <= rendered.last;
  return {
    tabindex: 0,
    [SEARCH2_GAMES_LIST_ATTRIBUTE]: "",
    [WAYPOINTS_ENTRY_ATTRIBUTE]: "",
    ...(mounted && {
      "aria-activedescendant": search2GamesItemId(keyPosition),
    }),
  };
}

export function search2GamesListOf(event: KeyboardEvent): HTMLElement | null {
  const { target } = event;
  return target instanceof HTMLElement
    ? target.closest<HTMLElement>(`[${SEARCH2_GAMES_LIST_ATTRIBUTE}]`)
    : null;
}

export function search2GamesRefocusList(list: HTMLElement): void {
  if (document.activeElement !== list) {
    focusFromInput(list, { preventScroll: true });
  }
}

export function search2GamesLeaveList(list: HTMLElement, key: string): boolean {
  const direction = ARROW_DIRECTIONS[key];
  const root = list.closest<HTMLElement>(`[${WAYPOINTS_ROOT_ATTRIBUTE}]`);
  if (direction === undefined || root === null) return false;
  return WAYPOINTS_ENGINE_REGISTRY.find(root)?.arrow(list, direction) ?? false;
}

export interface Search2GamesCellAttrs {
  id: string;
  "aria-selected": boolean;
  "data-key-position"?: "";
}

export function search2GamesCellAttrs({
  position,
  keyPosition,
  romAt,
  selectedRomIds,
}: Search2GamesDisplayRowProps): Search2GamesCellAttrs {
  const rom = romAt(position);
  return {
    id: search2GamesItemId(position),
    "aria-selected": rom !== null && selectedRomIds.has(rom.id),
    ...(position === keyPosition && { "data-key-position": "" }),
  };
}
