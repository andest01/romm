import type { CustomLimitOffsetPage_SimpleRomSchema_ as GetRomsResponse } from "@/__generated__/models/CustomLimitOffsetPage_SimpleRomSchema_";
import type { GetRomsParams } from "@/services/api/rom";
import type {
  Search2LayoutStatus,
  Search2LayoutProps,
} from "@/views/Gallery/Search2/Search2.layout";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2DetailsView } from "@/views/Gallery/Search2/details/details";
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

export interface Search2QueryState {
  queryText: string;
}

export interface Search2DetailsState {
  detailsStatus: Search2LayoutStatus;
  selectedDetail: Search2DetailsView;
}

export interface Search2AdvancedSearchState {
  advancedSearchChoice: Search2LayoutStatus | "auto";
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

export interface Search2State<TRomModel extends Search2RomModel> {
  query: Search2QueryState;
  advancedSearch: Search2AdvancedSearchState;
  games: Search2GamesState<TRomModel>;
  details: Search2DetailsState;
}

export interface Search2Summary
  extends
    Pick<Search2LayoutProps, "advancedSearchStatus">,
    Pick<
      Search2GamesState<Search2RomModel>,
      "gamesDisplay" | "gamesLoadingState"
    > {
  total: Search2ResultSet["total"];
}

export interface Search2QueryActions {
  setQueryText(text: string): void;
  clearQuery(): void;
}

export interface Search2AdvancedSearchGetters {
  readonly advancedSearchStatus: Search2LayoutStatus;
}

export interface Search2AdvancedSearchActions {
  setAdvancedSearchChoice(
    choice: Search2AdvancedSearchState["advancedSearchChoice"],
  ): void;
  setAdvancedSearchDraftParams(params: Search2Params): void;
}

export interface Search2GamesGetters<TRomModel extends Search2RomModel> {
  readonly hasResults: boolean;
  readonly activeRom: TRomModel | null;
  romAt(position: Search2Position): TRomModel | null;
  isSelected(id: TRomModel["id"]): boolean;
}

export interface Search2GamesActions<TRomModel extends Search2RomModel> {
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
  setSelected(id: TRomModel["id"], selected: boolean): void;
  clearSelection(): void;
}

export interface Search2DetailsActions {
  setDetailsStatus(status: Search2LayoutStatus): void;
  selectDetail(view: Search2DetailsView): void;
}

export interface Search2Store<TRomModel extends Search2RomModel> {
  query: Search2QueryState & Search2QueryActions;
  advancedSearch: Search2AdvancedSearchState &
    Search2AdvancedSearchGetters &
    Search2AdvancedSearchActions;
  games: Search2GamesState<TRomModel> &
    Search2GamesGetters<TRomModel> &
    Search2GamesActions<TRomModel>;
  details: Search2DetailsState & Search2DetailsActions;
  readonly summary: Search2Summary;
  openGame(id: TRomModel["id"]): void;
}
