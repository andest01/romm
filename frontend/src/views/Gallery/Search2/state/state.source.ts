import type { CustomLimitOffsetPage_SimpleRomSchema_ as GetRomsResponse } from "@/__generated__/models/CustomLimitOffsetPage_SimpleRomSchema_";
import type { RomFiltersDict } from "@/__generated__/models/RomFiltersDict";
import romApi from "@/services/api/rom";
import type { Search2Params } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";

export const SEARCH2_STATE_SOURCE_WINDOW_SIZE = 72;

export interface Search2StateSourcePage extends Pick<
  GetRomsResponse,
  "total" | "char_index" | "rom_id_index"
> {
  items: readonly Search2RomModel[];
}

export interface Search2StateSource {
  search(
    params: Search2Params,
    signal: AbortSignal,
  ): Promise<Search2StateSourcePage>;
  roms(
    ids: readonly Search2RomModel["id"][],
    signal: AbortSignal,
  ): Promise<readonly Search2RomModel[]>;
  filterValues(
    params: Search2Params,
    signal: AbortSignal,
  ): Promise<Partial<RomFiltersDict>>;
}

export const search2StateApiSource: Search2StateSource = {
  search: (params, signal) =>
    romApi
      .getRoms({
        ...params,
        offset: 0,
        limit: SEARCH2_STATE_SOURCE_WINDOW_SIZE,
        withRomIdIndex: true,
        signal,
      })
      .then(({ data }) => data),
  roms: (ids, signal) =>
    romApi
      .getRoms({
        romIds: [...ids],
        limit: ids.length,
        withCharIndex: false,
        withRomIdIndex: false,
        withTotal: false,
        signal,
      })
      .then(({ data }) => data.items),
  filterValues: ({ searchTerm, platformIds, platformsLogic }, signal) =>
    romApi
      .getFilterValues({
        searchTerm: searchTerm ?? null,
        platformIds: platformIds ?? null,
        platformsLogic: platformsLogic ?? null,
        signal,
      })
      .then(({ data }) => data),
};
