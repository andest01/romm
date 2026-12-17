import { describe, expect, it } from "vitest";
import { platformFixture } from "@/utils/platform.fixtures";
import {
  search2AdvancedSearchValue,
  search2AdvancedSearchWithSelected,
} from "@/views/Gallery/Search2/advanced-search/advanced-search";
import {
  search2AdvancedSearchOptions,
  search2AdvancedSearchOptionsBar,
  search2AdvancedSearchOptionsItems,
} from "@/views/Gallery/Search2/advanced-search/advanced-search.options";

describe("search2AdvancedSearchOptionsItems", () => {
  it("maps the API's snake_case lists onto the panel's sections", () => {
    const items = search2AdvancedSearchOptionsItems(
      { age_ratings: ["E"], release_types: ["remake"], regions: ["USA"] },
      ["finished"],
    );
    expect(items.ageRatings).toEqual(["E"]);
    expect(items.releaseTypes).toEqual(["remake"]);
    expect(items.regions).toEqual(["USA"]);
    expect(items.statuses).toEqual(["finished"]);
    expect(items.genres).toEqual([]);
  });
});

describe("search2AdvancedSearchOptions", () => {
  it("offers only the platforms the filter values list", () => {
    const options = search2AdvancedSearchOptions({
      values: { platforms: [2] },
      statuses: [],
      platforms: [platformFixture({ id: 1 }), platformFixture({ id: 2 })],
      showOwnedOnSteam: false,
      loadingState: "success",
    });
    expect(options.platforms.map((p) => p.id)).toEqual([2]);
    expect(options.showPlatforms).toBe(true);
    expect(options.loading).toBe(false);
  });

  it("reports loading only while filter values load", () => {
    const input = {
      values: {},
      statuses: [],
      platforms: [],
      showOwnedOnSteam: false,
    };
    expect(
      search2AdvancedSearchOptions({ ...input, loadingState: "loading" })
        .loading,
    ).toBe(true);
    expect(
      search2AdvancedSearchOptions({ ...input, loadingState: "error" }).loading,
    ).toBe(false);
  });
});

describe("search2AdvancedSearchOptionsBar", () => {
  it("hides the count and disables reset until a filter is set", () => {
    expect(
      search2AdvancedSearchOptionsBar(search2AdvancedSearchValue({})),
    ).toEqual({ count: 0, showCount: false, resetDisabled: true });
    const draft = search2AdvancedSearchWithSelected({}, "regions", ["USA"]);
    expect(
      search2AdvancedSearchOptionsBar(search2AdvancedSearchValue(draft)),
    ).toEqual({ count: 1, showCount: true, resetDisabled: false });
  });
});
