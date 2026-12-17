import type { ComputedRef, Ref, ShallowRef } from "vue";
import type {
  Search2LoadingState,
  Search2Params,
  Search2Position,
  Search2ResultSet,
  Search2RomWindows,
  Search2WindowStatus,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2GamesDisplay } from "@/views/Gallery/Search2/games/games";
import type { Search2StateSource } from "@/views/Gallery/Search2/state/state.source";

export interface WindowedSearchStore<
  TParams,
  TItem extends { id: unknown },
  TResultSet = Search2ResultSet,
  TSource = Search2StateSource,
  TWindows = {
    epoch: number;
    windows: ReadonlyMap<number, Search2WindowStatus>;
    byPosition: ReadonlyMap<Search2Position, TItem>;
  },
> {
  source: ShallowRef<TSource>;
  gamesDisplay: Ref<Search2GamesDisplay>;
  gamesLoadingState: Ref<Search2LoadingState>;
  gamesError: Ref<string | null>;
  results: ShallowRef<TResultSet | null>;
  romWindows: ComputedRef<TWindows>;
  hasResults: ComputedRef<boolean>;

  romAt: (position: Search2Position) => TItem | null;
  positionOf: (id: TItem["id"]) => Search2Position | null;

  setSource: (next: TSource) => void;
  setGamesDisplay: (display: Search2GamesDisplay) => void;

  startSearch: (params: TParams) => number;
  receiveResults: (next: TResultSet) => void;
  failResults: (at: number, error: string) => void;
  requestWindows: (positions: Iterable<Search2Position>) => void;
  receiveWindow: (at: number, offset: number, items: readonly TItem[]) => void;
  failWindow: (at: number, offset: number) => void;
}

export type Search2StateGamesStore = WindowedSearchStore<
  Search2Params,
  Search2RomModel,
  Search2ResultSet,
  Search2StateSource,
  Search2RomWindows<Search2RomModel>
>;
