import {
  type FilterDrawerPanelBoolId,
  type FilterDrawerPanelValue,
  FILTER_DRAWER_PANEL_BOOL_IDS,
  FILTER_DRAWER_PANEL_SECTION_IDS,
  filterDrawerPanelRecord,
} from "@/components/Gallery/FilterDrawer.panel";
import type {
  FilterLogicOperator,
  FilterType,
  PlatformFilterLogic,
} from "@/stores/galleryFilter";
import { playtimeHoursToSeconds, playtimeSecondsToHours } from "@/utils/time";
import type { Search2Params } from "@/views/Gallery/Search2/Search2.interface";

type Search2AdvancedSearchSelectedKey = {
  [K in keyof Search2Params]-?: NonNullable<Search2Params[K]> extends string[]
    ? K
    : never;
}[keyof Search2Params];

type Search2AdvancedSearchLogicKey = `${FilterType}Logic` & keyof Search2Params;

export const SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS: Readonly<
  Record<
    FilterType,
    {
      readonly selected: Search2AdvancedSearchSelectedKey;
      readonly logic: Search2AdvancedSearchLogicKey;
    }
  >
> = {
  genres: { selected: "selectedGenres", logic: "genresLogic" },
  franchises: { selected: "selectedFranchises", logic: "franchisesLogic" },
  collections: { selected: "selectedCollections", logic: "collectionsLogic" },
  companies: { selected: "selectedCompanies", logic: "companiesLogic" },
  publishers: { selected: "selectedPublishers", logic: "publishersLogic" },
  developers: { selected: "selectedDevelopers", logic: "developersLogic" },
  ageRatings: { selected: "selectedAgeRatings", logic: "ageRatingsLogic" },
  regions: { selected: "selectedRegions", logic: "regionsLogic" },
  languages: { selected: "selectedLanguages", logic: "languagesLogic" },
  tags: { selected: "selectedTags", logic: "tagsLogic" },
  releaseTypes: {
    selected: "selectedReleaseTypes",
    logic: "releaseTypesLogic",
  },
  playerCounts: {
    selected: "selectedPlayerCounts",
    logic: "playerCountsLogic",
  },
  metadataProviders: {
    selected: "selectedMetadataProviders",
    logic: "metadataProvidersLogic",
  },
  statuses: { selected: "selectedStatuses", logic: "statusesLogic" },
};

function search2AdvancedSearchLogic(
  value: string | null | undefined,
): FilterLogicOperator {
  return value === "all" || value === "none" ? value : "any";
}

export function search2AdvancedSearchValue(
  params: Search2Params,
): FilterDrawerPanelValue {
  return {
    bools: filterDrawerPanelRecord(
      FILTER_DRAWER_PANEL_BOOL_IDS,
      (id) => params[id] ?? null,
    ),
    platformIds: params.platformIds ?? [],
    platformsLogic: params.platformsLogic ?? "any",
    selected: filterDrawerPanelRecord(
      FILTER_DRAWER_PANEL_SECTION_IDS,
      (id) => params[SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS[id].selected] ?? [],
    ),
    logic: filterDrawerPanelRecord(FILTER_DRAWER_PANEL_SECTION_IDS, (id) =>
      search2AdvancedSearchLogic(
        params[SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS[id].logic],
      ),
    ),
    lengthMinHours: playtimeSecondsToHours(params.hltbMainStoryMin),
    lengthMaxHours: playtimeSecondsToHours(params.hltbMainStoryMax),
  };
}

function search2AdvancedSearchList<T>(values: T[]): T[] | null {
  return values.length > 0 ? values : null;
}

export function search2AdvancedSearchWithBool(
  params: Search2Params,
  id: FilterDrawerPanelBoolId,
  value: boolean | null,
): Search2Params {
  return { ...params, [id]: value };
}

export function search2AdvancedSearchWithPlatformIds(
  params: Search2Params,
  ids: number[],
): Search2Params {
  return { ...params, platformIds: search2AdvancedSearchList(ids) };
}

export function search2AdvancedSearchWithPlatformsLogic(
  params: Search2Params,
  logic: PlatformFilterLogic,
): Search2Params {
  return { ...params, platformsLogic: logic };
}

export function search2AdvancedSearchWithSelected(
  params: Search2Params,
  id: FilterType,
  values: string[],
): Search2Params {
  return {
    ...params,
    [SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS[id].selected]:
      search2AdvancedSearchList(values),
  };
}

export function search2AdvancedSearchWithLogic(
  params: Search2Params,
  id: FilterType,
  logic: FilterLogicOperator,
): Search2Params {
  return {
    ...params,
    [SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS[id].logic]: logic,
  };
}

export function search2AdvancedSearchWithLength(
  params: Search2Params,
  min: number | null,
  max: number | null,
): Search2Params {
  return {
    ...params,
    hltbMainStoryMin: playtimeHoursToSeconds(min),
    hltbMainStoryMax: playtimeHoursToSeconds(max),
  };
}

export const SEARCH2_ADVANCED_SEARCH_FILTER_KEYS: ReadonlySet<string> = new Set(
  [
    ...FILTER_DRAWER_PANEL_BOOL_IDS,
    ...Object.values(SEARCH2_ADVANCED_SEARCH_SECTION_PARAMS).flatMap(
      ({ selected, logic }) => [selected, logic],
    ),
    "platformIds",
    "platformsLogic",
    "hltbMainStoryMin",
    "hltbMainStoryMax",
  ],
);

export function search2AdvancedSearchCleared(
  params: Search2Params,
): Search2Params {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([key]) => !SEARCH2_ADVANCED_SEARCH_FILTER_KEYS.has(key),
    ),
  );
}
