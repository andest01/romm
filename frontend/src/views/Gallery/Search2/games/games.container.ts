import { type ShallowRef, shallowRef, watch } from "vue";
import type { ItemRange } from "@/lib/structural/RVirtualScroller";
import type {
  Search2Position,
  Search2ResultSet,
} from "@/views/Gallery/Search2/Search2.interface";
import type {
  Search2GamesDisplayHandle,
  Search2GamesProps,
} from "@/views/Gallery/Search2/games/games";
import Search2GamesGrid from "@/views/Gallery/Search2/games/grid/grid.vue";
import Search2GamesTable from "@/views/Gallery/Search2/games/table/table.vue";
import Search2GamesTile from "@/views/Gallery/Search2/games/tile/tile.vue";

export const SEARCH2_GAMES_CONTAINER_DISPLAYS: Search2GamesProps["displays"] = {
  tile: Search2GamesTile,
  grid: Search2GamesGrid,
  table: Search2GamesTable,
};

export function search2GamesContainerPositions(romCount: number): number[] {
  return Array.from({ length: romCount }, (_, position) => position);
}

export function search2GamesContainerRenderedPositions(
  rendered: ItemRange,
  romCount: number,
): number[] {
  const last = Math.min(romCount - 1, rendered.last);
  return Array.from(
    { length: Math.max(0, last - rendered.first + 1) },
    (_, offset) => rendered.first + offset,
  );
}

export function useSearch2GamesContainerRevealEdge(
  games: Readonly<ShallowRef<Search2GamesDisplayHandle | null>>,
  romCount: () => number,
): (edge: "first" | "last") => void {
  return (edge) =>
    games.value?.scrollToPosition(edge === "first" ? 0 : romCount() - 1);
}

export interface Search2GamesContainerWindows {
  readonly results: Search2ResultSet | null;
  requestWindows(positions: Iterable<Search2Position>): void;
}

export function useSearch2GamesContainerRenderedWindows(
  games: Search2GamesContainerWindows,
  romCount: () => number,
): (rendered: ItemRange) => void {
  const lastRendered = shallowRef<ItemRange>({ first: 0, last: -1 });
  const request = () =>
    games.requestWindows(
      search2GamesContainerRenderedPositions(lastRendered.value, romCount()),
    );
  watch(() => games.results, request);
  return (rendered) => {
    lastRendered.value = rendered;
    request();
  };
}
