import { describe, expect, it } from "vitest";
import type { Search2Params } from "@/views/Gallery/Search2/Search2.interface";
import {
  search2AdvancedSearchCleared,
  search2AdvancedSearchValue,
  search2AdvancedSearchWithBool,
  search2AdvancedSearchWithLength,
  search2AdvancedSearchWithLogic,
  search2AdvancedSearchWithPlatformIds,
  search2AdvancedSearchWithSelected,
} from "@/views/Gallery/Search2/advanced-search/advanced-search";

describe("search2AdvancedSearchValue", () => {
  it("reads an empty draft as every filter off", () => {
    const value = search2AdvancedSearchValue({});
    expect(value.bools.filterMatched).toBeNull();
    expect(value.platformIds).toEqual([]);
    expect(value.platformsLogic).toBe("any");
    expect(value.selected.regions).toEqual([]);
    expect(value.logic.regions).toBe("any");
    expect(value.lengthMinHours).toBeNull();
  });

  it("reads a draft the With helpers wrote", () => {
    let draft: Search2Params = { searchTerm: "moss" };
    draft = search2AdvancedSearchWithBool(draft, "filterFavorites", false);
    draft = search2AdvancedSearchWithSelected(draft, "regions", ["Japan"]);
    draft = search2AdvancedSearchWithLogic(draft, "regions", "none");
    draft = search2AdvancedSearchWithPlatformIds(draft, [2]);
    draft = search2AdvancedSearchWithLength(draft, 1.5, null);

    const value = search2AdvancedSearchValue(draft);

    expect(draft.selectedRegions).toEqual(["Japan"]);
    expect(draft.regionsLogic).toBe("none");
    expect(draft.hltbMainStoryMin).toBe(5400);
    expect(value.bools.filterFavorites).toBe(false);
    expect(value.selected.regions).toEqual(["Japan"]);
    expect(value.logic.regions).toBe("none");
    expect(value.platformIds).toEqual([2]);
    expect(value.lengthMinHours).toBe(1.5);
    expect(value.lengthMaxHours).toBeNull();
  });

  it("sends an emptied list as null, the way the API leaves it unset", () => {
    const draft = search2AdvancedSearchWithSelected({}, "tags", []);
    expect(draft.selectedTags).toBeNull();
  });
});

describe("search2AdvancedSearchCleared", () => {
  it("drops every filter and keeps the rest of the draft", () => {
    const draft: Search2Params = {
      searchTerm: "moss",
      orderBy: "name",
      filterRA: true,
      selectedGenres: ["RPG"],
      genresLogic: "all",
      platformIds: [1],
      platformsLogic: "none",
      hltbMainStoryMax: 3600,
    };
    expect(search2AdvancedSearchCleared(draft)).toEqual({
      searchTerm: "moss",
      orderBy: "name",
    });
  });
});
