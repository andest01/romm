import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";

describe("useSearch2State", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("keeps each slice under its own key", () => {
    const search2 = useSearch2State();
    search2.query.setQueryText("moss");
    search2.advancedSearch.setAdvancedSearchChoice("revealed");
    expect(search2.query.queryText).toBe("moss");
    expect(search2.advancedSearch.advancedSearchStatus).toBe("revealed");
    expect(search2.details.detailsStatus).toBe("hidden");
    search2.query.clearQuery();
    search2.advancedSearch.setAdvancedSearchChoice("hidden");
    expect(search2.query.queryText).toBe("");
    expect(search2.advancedSearch.advancedSearchStatus).toBe("hidden");
  });

  it("resolves an auto advanced search to hidden", () => {
    const search2 = useSearch2State();
    expect(search2.advancedSearch.advancedSearchChoice).toBe("auto");
    expect(search2.advancedSearch.advancedSearchStatus).toBe("hidden");
  });

  it("opens a game into the details panel, again and again", () => {
    const search2 = useSearch2State();
    search2.details.selectDetail("collectionDetails");
    search2.openGame(7);
    search2.openGame(7);
    expect(search2.games.activeRomId).toBe(7);
    expect(search2.details.selectedDetail).toBe("gameDetails");
    expect(search2.details.detailsStatus).toBe("revealed");
  });

  it("summarises across slices", () => {
    const search2 = useSearch2State();
    search2.advancedSearch.setAdvancedSearchChoice("revealed");
    expect(search2.summary).toEqual({
      advancedSearchStatus: "revealed",
      gamesDisplay: "grid",
      gamesLoadingState: "uninitialized",
      total: null,
    });
  });
});
