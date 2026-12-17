import { describe, expect, it } from "vitest";
import {
  search2AdvancedSearchContainerSameScope,
  search2AdvancedSearchContainerScope,
} from "@/views/Gallery/Search2/advanced-search/advanced-search.container";

describe("search2AdvancedSearchContainerScope", () => {
  it("keeps only what the option lists depend on", () => {
    expect(
      search2AdvancedSearchContainerScope("  moss ", {
        platformIds: [1],
        selectedRegions: ["USA"],
      }),
    ).toEqual({ searchTerm: "moss", platformIds: [1], platformsLogic: null });
  });
});

describe("search2AdvancedSearchContainerSameScope", () => {
  it("ignores other filters and compares platforms by value", () => {
    const a = search2AdvancedSearchContainerScope("x", { platformIds: [1, 2] });
    const b = search2AdvancedSearchContainerScope("x", {
      platformIds: [1, 2],
      filterRA: true,
    });
    expect(search2AdvancedSearchContainerSameScope(a, b)).toBe(true);
    expect(
      search2AdvancedSearchContainerSameScope(
        a,
        search2AdvancedSearchContainerScope("y", { platformIds: [1, 2] }),
      ),
    ).toBe(false);
  });
});
