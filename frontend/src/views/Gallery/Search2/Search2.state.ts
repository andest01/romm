import { computed } from "vue";
import type {
  Search2Store,
  Search2Summary,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import { useSearch2StateAdvancedSearch } from "@/views/Gallery/Search2/state/state.advancedSearch";
import { useSearch2StateCollections } from "@/views/Gallery/Search2/state/state.collections";
import { useSearch2StateDetails } from "@/views/Gallery/Search2/state/state.details";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";
import { useSearch2StateQuery } from "@/views/Gallery/Search2/state/state.query";

export function useSearch2State(): Search2Store<Search2RomModel> {
  const query = useSearch2StateQuery();
  const advancedSearch = useSearch2StateAdvancedSearch();
  const games = useSearch2StateGames();
  const details = useSearch2StateDetails();
  const collections = useSearch2StateCollections();

  const summary = computed<Search2Summary>(() => ({
    advancedSearchStatus: advancedSearch.advancedSearchStatus,
    gamesDisplay: games.gamesDisplay,
    gamesLoadingState: games.gamesLoadingState,
    total: games.results?.total ?? null,
  }));

  return {
    query,
    advancedSearch,
    games,
    details,
    collections,
    get summary() {
      return summary.value;
    },
    openGame(id) {
      games.setActiveRom(id);
      details.selectDetail("gameDetails");
      details.setDetailsStatus("revealed");
    },
  };
}
