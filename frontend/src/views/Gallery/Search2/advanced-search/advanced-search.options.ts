import type { RomFiltersDict } from "@/__generated__/models/RomFiltersDict";
import {
  type FilterDrawerPanelItems,
  type FilterDrawerPanelOptions,
  type FilterDrawerPanelValue,
  filterDrawerPanelActiveCount,
} from "@/components/Gallery/FilterDrawer.panel";
import type { Platform } from "@/stores/platforms";
import type { Search2LoadingState } from "@/views/Gallery/Search2/Search2.interface";

export function search2AdvancedSearchOptionsItems(
  values: Partial<RomFiltersDict>,
  statuses: readonly string[],
): FilterDrawerPanelItems {
  return {
    genres: values.genres ?? [],
    franchises: values.franchises ?? [],
    collections: values.collections ?? [],
    companies: values.companies ?? [],
    publishers: values.publishers ?? [],
    developers: values.developers ?? [],
    ageRatings: values.age_ratings ?? [],
    regions: values.regions ?? [],
    languages: values.languages ?? [],
    tags: values.tags ?? [],
    releaseTypes: values.release_types ?? [],
    playerCounts: values.player_counts ?? [],
    statuses,
  };
}

export interface Search2AdvancedSearchOptionsInput {
  values: Partial<RomFiltersDict>;
  statuses: readonly string[];
  platforms: readonly Platform[];
  showOwnedOnSteam: boolean;
  loadingState: Search2LoadingState;
}

export function search2AdvancedSearchOptions({
  values,
  statuses,
  platforms,
  showOwnedOnSteam,
  loadingState,
}: Search2AdvancedSearchOptionsInput): FilterDrawerPanelOptions {
  const ids = new Set(values.platforms ?? []);
  return {
    items: search2AdvancedSearchOptionsItems(values, statuses),
    platforms: platforms.filter((p) => ids.has(p.id)),
    showPlatforms: true,
    showOwnedOnSteam,
    loading: loadingState === "loading",
  };
}

export interface Search2AdvancedSearchOptionsBar {
  count: number;
  showCount: boolean;
  resetDisabled: boolean;
}

export function search2AdvancedSearchOptionsBar(
  value: FilterDrawerPanelValue,
): Search2AdvancedSearchOptionsBar {
  const count = filterDrawerPanelActiveCount(value);
  return { count, showCount: count > 0, resetDisabled: count === 0 };
}
