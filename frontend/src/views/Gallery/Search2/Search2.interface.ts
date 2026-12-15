import type { CustomLimitOffsetPage_SimpleRomSchema_ as GetRomsResponse } from "@/__generated__/models/CustomLimitOffsetPage_SimpleRomSchema_";
import type { GetRomsParams } from "@/services/api/rom";
import type {
  Search2AdvancedSearchStatus,
  Search2LayoutProps,
} from "@/views/Gallery/Search2/Search2.layout";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2GamesDisplay } from "@/views/Gallery/Search2/games/games";

export type Search2Params = Omit<GetRomsParams, "signal">;

export type Search2Position = number;

export interface Search2ResultSet extends Pick<
  GetRomsResponse,
  "total" | "char_index" | "rom_id_index"
> {
  readonly epoch: number;
  readonly params: Search2Params;
}

export type Search2WindowStatus = "pending" | "loaded" | "failed";

export interface Search2RomWindows<TRomModel extends Search2RomModel> {
  readonly epoch: number;
  readonly windows: ReadonlyMap<GetRomsResponse["offset"], Search2WindowStatus>;
  readonly byPosition: ReadonlyMap<Search2Position, TRomModel>;
}

export type Search2LoadingState =
  "uninitialized" | "loading" | "error" | "success";

export interface Search2AdvancedSearchState {
  advancedSearchChoice: Search2AdvancedSearchStatus | "auto";
  advancedSearchDraftParams: Search2Params;
  advancedSearchLoadingState: Search2LoadingState;
}

export interface Search2GamesState<TRomModel extends Search2RomModel> {
  gamesDisplay: Search2GamesDisplay;
  gamesLoadingState: Search2LoadingState;
  gamesError: string | null;
  results: Search2ResultSet | null;
  romWindows: Search2RomWindows<TRomModel>;
  activeRomId: TRomModel["id"] | null;
  selectedRomIds: ReadonlySet<TRomModel["id"]>;
}

export type Search2State<TRomModel extends Search2RomModel> =
  Search2AdvancedSearchState & Search2GamesState<TRomModel>;

export interface Search2Summary
  extends
    Pick<Search2LayoutProps, "advancedSearchStatus">,
    Pick<
      Search2GamesState<Search2RomModel>,
      "gamesDisplay" | "gamesLoadingState"
    > {
  total: Search2ResultSet["total"];
}

export interface Search2Getters<TRomModel extends Search2RomModel> {
  readonly advancedSearchStatus: Search2AdvancedSearchStatus;
  readonly summary: Search2Summary;
  readonly hasResults: boolean;
  readonly activeRom: TRomModel | null;
  romAt(position: Search2Position): TRomModel | null;
  isSelected(id: TRomModel["id"]): boolean;
}

export interface Search2Actions<TRomModel extends Search2RomModel> {
  setAdvancedSearchChoice(
    choice: Search2AdvancedSearchState["advancedSearchChoice"],
  ): void;
  toggleAdvancedSearch(): void;
  setAdvancedSearchDraftParams(params: Search2Params): void;
  setGamesDisplay(display: Search2GamesState<TRomModel>["gamesDisplay"]): void;

  startSearch(params: Search2Params): Search2ResultSet["epoch"];
  receiveResults(results: Search2ResultSet): void;
  failResults(epoch: Search2ResultSet["epoch"], error: string): void;

  requestWindows(positions: Iterable<Search2Position>): void;
  receiveWindow(
    epoch: Search2ResultSet["epoch"],
    offset: GetRomsResponse["offset"],
    roms: readonly TRomModel[],
  ): void;
  failWindow(
    epoch: Search2ResultSet["epoch"],
    offset: GetRomsResponse["offset"],
  ): void;

  setActiveRom(id: TRomModel["id"] | null): void;
  toggleSelected(id: TRomModel["id"]): void;
  clearSelection(): void;
}

export type Search2Store<TRomModel extends Search2RomModel> =
  Search2State<TRomModel> &
    Search2Getters<TRomModel> &
    Search2Actions<TRomModel>;
