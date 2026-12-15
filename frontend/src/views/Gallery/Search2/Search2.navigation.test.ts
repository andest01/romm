import { describe, expect, it } from "vitest";
import layoutSource from "./Search2.layout.vue?raw";
import {
  SEARCH2_NAVIGATION_MATRIX_COVERED,
  SEARCH2_NAVIGATION_MATRIX_DOCKED,
  SEARCH2_NAVIGATION_MATRIX_HIDDEN,
  search2NavigationBackStep,
  search2NavigationGridAreas,
  search2NavigationMatrixFor,
  search2NavigationNeighbor,
  search2NavigationNeighbors,
  search2NavigationOrder,
  type Search2NavigationBackState,
} from "./Search2.navigation";

describe("Search2.navigation matrices", () => {
  it("picks the matrix for each advanced search state", () => {
    expect(search2NavigationMatrixFor("revealed", false)).toBe(
      SEARCH2_NAVIGATION_MATRIX_DOCKED,
    );
    expect(search2NavigationMatrixFor("revealed", true)).toBe(
      SEARCH2_NAVIGATION_MATRIX_COVERED,
    );
    expect(search2NavigationMatrixFor("hidden", false)).toBe(
      SEARCH2_NAVIGATION_MATRIX_HIDDEN,
    );
    expect(search2NavigationMatrixFor("hidden", true)).toBe(
      SEARCH2_NAVIGATION_MATRIX_HIDDEN,
    );
  });

  it("writes the grid areas the layout's CSS uses", () => {
    expect(search2NavigationGridAreas(SEARCH2_NAVIGATION_MATRIX_DOCKED)).toBe(
      '"query query" "advanced-search games"',
    );
    for (const matrix of [
      SEARCH2_NAVIGATION_MATRIX_DOCKED,
      SEARCH2_NAVIGATION_MATRIX_HIDDEN,
    ]) {
      for (const row of search2NavigationGridAreas(matrix).split('" "')) {
        expect(layoutSource).toContain(`"${row.replaceAll('"', "")}"`);
      }
    }
  });

  it("orders waypoints by reading order", () => {
    expect(search2NavigationOrder(SEARCH2_NAVIGATION_MATRIX_DOCKED)).toEqual([
      "query",
      "advancedSearch",
      "games",
    ]);
    expect(search2NavigationOrder(SEARCH2_NAVIGATION_MATRIX_COVERED)).toEqual([
      "query",
      "advancedSearch",
    ]);
  });
});

describe("Search2.navigation neighbors", () => {
  const docked = SEARCH2_NAVIGATION_MATRIX_DOCKED;

  it("declares every docked neighbor and wall", () => {
    expect(search2NavigationNeighbors(docked, "query", "up")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "query", "down")).toEqual([
      "advancedSearch",
      "games",
    ]);
    expect(search2NavigationNeighbors(docked, "query", "left")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "query", "right")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "advancedSearch", "up")).toEqual([
      "query",
    ]);
    expect(
      search2NavigationNeighbors(docked, "advancedSearch", "right"),
    ).toEqual(["games"]);
    expect(
      search2NavigationNeighbors(docked, "advancedSearch", "left"),
    ).toEqual([]);
    expect(
      search2NavigationNeighbors(docked, "advancedSearch", "down"),
    ).toEqual([]);
    expect(search2NavigationNeighbors(docked, "games", "left")).toEqual([
      "advancedSearch",
    ]);
    expect(search2NavigationNeighbors(docked, "games", "up")).toEqual([
      "query",
    ]);
    expect(search2NavigationNeighbors(docked, "games", "right")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "games", "down")).toEqual([]);
  });

  it("returns to the area it came from when that is a neighbor", () => {
    expect(search2NavigationNeighbor(docked, "query", "down")).toBe(
      "advancedSearch",
    );
    expect(search2NavigationNeighbor(docked, "query", "down", "games")).toBe(
      "games",
    );
    expect(
      search2NavigationNeighbor(docked, "games", "up", "advancedSearch"),
    ).toBe("query");
  });

  it("walls off what the hidden and covered matrices leave out", () => {
    expect(
      search2NavigationNeighbor(
        SEARCH2_NAVIGATION_MATRIX_HIDDEN,
        "games",
        "left",
      ),
    ).toBeNull();
    expect(
      search2NavigationNeighbor(
        SEARCH2_NAVIGATION_MATRIX_HIDDEN,
        "query",
        "down",
      ),
    ).toBe("games");
    expect(
      search2NavigationNeighbor(
        SEARCH2_NAVIGATION_MATRIX_COVERED,
        "query",
        "down",
      ),
    ).toBe("advancedSearch");
    expect(
      search2NavigationNeighbor(
        SEARCH2_NAVIGATION_MATRIX_COVERED,
        "advancedSearch",
        "right",
      ),
    ).toBeNull();
  });
});

describe("Search2.navigation back ladder", () => {
  const base: Search2NavigationBackState = {
    advancedSearchCoversGames: false,
    waypoint: "games",
    queryText: "zelda",
    lastRung: "stay",
  };

  it("closes a covering advanced search first", () => {
    expect(
      search2NavigationBackStep({ ...base, advancedSearchCoversGames: true }),
    ).toBe("closeAdvancedSearch");
  });

  it("walks to the query from any other area", () => {
    expect(search2NavigationBackStep(base)).toBe("toQuery");
    expect(
      search2NavigationBackStep({ ...base, waypoint: "advancedSearch" }),
    ).toBe("toQuery");
    expect(search2NavigationBackStep({ ...base, waypoint: null })).toBe(
      "toQuery",
    );
  });

  it("clears the query before the last rung", () => {
    expect(search2NavigationBackStep({ ...base, waypoint: "query" })).toBe(
      "clearQuery",
    );
  });

  it("ends on the chosen last rung", () => {
    const empty = { ...base, waypoint: "query" as const, queryText: "" };
    expect(search2NavigationBackStep(empty)).toBe("stay");
    expect(search2NavigationBackStep({ ...empty, lastRung: "leave" })).toBe(
      "leave",
    );
  });
});
