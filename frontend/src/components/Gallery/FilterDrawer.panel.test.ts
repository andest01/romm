import { describe, expect, it } from "vitest";
import {
  type FilterDrawerPanelValue,
  FILTER_DRAWER_PANEL_BOOL_IDS,
  FILTER_DRAWER_PANEL_PROVIDER_ITEMS,
  FILTER_DRAWER_PANEL_SECTION_IDS,
  filterDrawerPanelActiveCount,
  filterDrawerPanelBools,
  filterDrawerPanelItems,
  filterDrawerPanelLengthBound,
  filterDrawerPanelRecord,
  filterDrawerPanelTri,
  filterDrawerPanelTriBool,
} from "@/components/Gallery/FilterDrawer.panel";

const empty: FilterDrawerPanelValue = {
  bools: filterDrawerPanelRecord(FILTER_DRAWER_PANEL_BOOL_IDS, () => null),
  platformIds: [],
  platformsLogic: "any",
  selected: filterDrawerPanelRecord(FILTER_DRAWER_PANEL_SECTION_IDS, () => []),
  logic: filterDrawerPanelRecord(FILTER_DRAWER_PANEL_SECTION_IDS, () => "any"),
  lengthMinHours: null,
  lengthMaxHours: null,
};

describe("filterDrawerPanelActiveCount", () => {
  it("is zero for an empty value", () => {
    expect(filterDrawerPanelActiveCount(empty)).toBe(0);
  });

  it("counts each set bool, the platforms, each section and the length once", () => {
    const value: FilterDrawerPanelValue = {
      ...empty,
      bools: { ...empty.bools, filterMatched: true, filterRA: false },
      platformIds: [1, 2],
      selected: { ...empty.selected, genres: ["RPG"], tags: ["a", "b"] },
      lengthMaxHours: 10,
    };
    expect(filterDrawerPanelActiveCount(value)).toBe(6);
  });
});

describe("filterDrawerPanelBools", () => {
  it("lists owned on Steam last, only when shown", () => {
    expect(filterDrawerPanelBools(true).at(-1)?.id).toBe("filterOwnedOnSteam");
    expect(
      filterDrawerPanelBools(false).some((b) => b.id === "filterOwnedOnSteam"),
    ).toBe(false);
  });
});

describe("filterDrawerPanelItems", () => {
  it("serves the fixed provider registry and the caller's other lists", () => {
    expect(filterDrawerPanelItems("metadataProviders", {})).toBe(
      FILTER_DRAWER_PANEL_PROVIDER_ITEMS,
    );
    expect(filterDrawerPanelItems("genres", { genres: ["RPG"] })).toEqual([
      "RPG",
    ]);
    expect(filterDrawerPanelItems("tags", {})).toEqual([]);
  });
});

describe("filterDrawerPanelTri", () => {
  it("round-trips boolean | null through the segmented ids", () => {
    for (const v of [true, false, null]) {
      expect(filterDrawerPanelTriBool(filterDrawerPanelTri(v))).toBe(v);
    }
  });
});

describe("filterDrawerPanelLengthBound", () => {
  it("parses non-negative hours and drops blanks and junk", () => {
    expect(filterDrawerPanelLengthBound(" 12.5 ")).toBe(12.5);
    expect(filterDrawerPanelLengthBound("")).toBeNull();
    expect(filterDrawerPanelLengthBound("-1")).toBeNull();
    expect(filterDrawerPanelLengthBound("abc")).toBeNull();
  });
});
