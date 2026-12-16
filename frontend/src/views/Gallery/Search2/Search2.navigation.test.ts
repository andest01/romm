import { describe, expect, it } from "vitest";
import { SEARCH2_WAYPOINTS } from "./Search2.layout";
import layoutSource from "./Search2.layout.vue?raw";
import {
  SEARCH2_NAVIGATION_AREA_NAMES,
  SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED,
  SEARCH2_NAVIGATION_MATRIX_COVERED,
  SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED,
  SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED,
  SEARCH2_NAVIGATION_MATRIX_DOCKED,
  SEARCH2_NAVIGATION_MATRIX_HIDDEN,
  search2NavigationBackMove,
  search2NavigationBackPlace,
  search2NavigationBackStep,
  search2NavigationGridAreas,
  search2NavigationHeader,
  search2NavigationMatrixFor,
  search2NavigationNeighbor,
  search2NavigationNeighbors,
  search2NavigationOrder,
  search2NavigationPath,
  search2NavigationZoneMatrix,
  type Search2NavigationBackState,
} from "./Search2.navigation";

describe("Search2.navigation matrices", () => {
  it.each([
    ["none", false, false, SEARCH2_NAVIGATION_MATRIX_HIDDEN],
    ["none", true, false, SEARCH2_NAVIGATION_MATRIX_DOCKED],
    ["none", false, true, SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED],
    ["none", true, true, SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED],
    ["advancedSearch", true, false, SEARCH2_NAVIGATION_MATRIX_COVERED],
    ["details", false, true, SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED],
    ["details", true, true, SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED],
  ] as const)(
    "picks the matrix for cover %s, filters shown %s, details %s",
    (cover, advancedSearchShown, detailsRevealed, expected) => {
      expect(
        search2NavigationMatrixFor({
          cover,
          advancedSearchShown,
          detailsRevealed,
        }),
      ).toBe(expected);
    },
  );

  it("writes the grid areas the layout's CSS uses", () => {
    expect(search2NavigationGridAreas(SEARCH2_NAVIGATION_MATRIX_DOCKED)).toBe(
      '"advanced-search query" "advanced-search games"',
    );
    for (const matrix of [
      SEARCH2_NAVIGATION_MATRIX_DOCKED,
      SEARCH2_NAVIGATION_MATRIX_HIDDEN,
      SEARCH2_NAVIGATION_MATRIX_COVERED,
      SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED,
      SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED,
      SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED,
    ]) {
      for (const waypoint of search2NavigationOrder(
        matrix,
        SEARCH2_WAYPOINTS,
      )) {
        expect(layoutSource).toContain(
          `grid-area: ${SEARCH2_NAVIGATION_AREA_NAMES[waypoint]};`,
        );
      }
    }
  });

  it("puts details last, so F6 still runs query, filters, games, details", () => {
    expect(
      search2NavigationOrder(
        SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED,
        SEARCH2_WAYPOINTS,
      ),
    ).toEqual(["query", "advancedSearch", "games", "details"]);
  });

  it("orders waypoints by the waypoint list, not by where they sit", () => {
    expect(
      search2NavigationOrder(
        SEARCH2_NAVIGATION_MATRIX_DOCKED,
        SEARCH2_WAYPOINTS,
      ),
    ).toEqual(["query", "advancedSearch", "games"]);
    expect(
      search2NavigationOrder(
        SEARCH2_NAVIGATION_MATRIX_COVERED,
        SEARCH2_WAYPOINTS,
      ),
    ).toEqual(["query", "advancedSearch"]);
  });
});

describe("Search2.navigation neighbors", () => {
  const docked = SEARCH2_NAVIGATION_MATRIX_DOCKED;

  it("declares every docked neighbor and wall", () => {
    expect(search2NavigationNeighbors(docked, "query", "up")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "query", "down")).toEqual([
      "games",
    ]);
    expect(search2NavigationNeighbors(docked, "query", "left")).toEqual([
      "advancedSearch",
    ]);
    expect(search2NavigationNeighbors(docked, "query", "right")).toEqual([]);
    expect(search2NavigationNeighbors(docked, "advancedSearch", "up")).toEqual(
      [],
    );
    expect(
      search2NavigationNeighbors(docked, "advancedSearch", "right"),
    ).toEqual(["query", "games"]);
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

  it("mirrors the filters with details when both are docked", () => {
    const both = SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED;
    expect(search2NavigationNeighbors(both, "details", "left")).toEqual([
      "query",
      "games",
    ]);
    expect(search2NavigationNeighbors(both, "details", "up")).toEqual([]);
    expect(search2NavigationNeighbors(both, "query", "right")).toEqual([
      "details",
    ]);
    expect(search2NavigationNeighbors(both, "games", "right")).toEqual([
      "details",
    ]);
  });

  it("returns to the area it came from when that is a neighbor", () => {
    expect(search2NavigationNeighbor(docked, "advancedSearch", "right")).toBe(
      "query",
    );
    expect(
      search2NavigationNeighbor(docked, "advancedSearch", "right", "games"),
    ).toBe("games");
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

describe("Search2.navigation back table", () => {
  const base: Search2NavigationBackState = {
    waypoint: "games",
    inSearchField: false,
    queryText: "zelda",
    lastStep: "stay",
  };
  const inField: Search2NavigationBackState = {
    ...base,
    waypoint: "query",
    inSearchField: true,
  };

  it.each([
    ["advancedSearch", "closeAdvancedSearch"],
    ["details", "closeDetails"],
  ] as const)("closes the %s panel holding focus", (waypoint, step) => {
    expect(search2NavigationBackStep({ ...base, waypoint })).toBe(step);
  });

  it("walks to the search field from the games or outside", () => {
    expect(search2NavigationBackStep(base)).toBe("toQuery");
    expect(search2NavigationBackStep({ ...base, waypoint: null })).toBe(
      "toQuery",
    );
  });

  it("walks to the search field from another control in the query row", () => {
    expect(search2NavigationBackPlace({ ...base, waypoint: "query" })).toBe(
      "inQueryOffField",
    );
    expect(search2NavigationBackStep({ ...base, waypoint: "query" })).toBe(
      "toQuery",
    );
  });

  it("clears the search field before the last rung", () => {
    expect(search2NavigationBackStep(inField)).toBe("clearQuery");
  });

  it("ends on the chosen last rung", () => {
    const empty = { ...inField, queryText: "" };
    expect(search2NavigationBackStep(empty)).toBe("stay");
    expect(search2NavigationBackStep({ ...empty, lastStep: "leave" })).toBe(
      "leave",
    );
  });

  it("names the place each set of facts puts you in", () => {
    expect(
      search2NavigationBackPlace({ ...base, waypoint: "advancedSearch" }),
    ).toBe("inAdvancedSearch");
    expect(search2NavigationBackPlace({ ...base, waypoint: "details" })).toBe(
      "inDetails",
    );
    expect(search2NavigationBackPlace(base)).toBe("outsideQuery");
    expect(search2NavigationBackPlace(inField)).toBe("inQueryWithText");
    expect(search2NavigationBackPlace({ ...inField, queryText: "" })).toBe(
      "inQueryEmpty",
    );
  });

  it("lands on the place the facts give after each move", () => {
    const afterMove = (
      state: Search2NavigationBackState,
    ): Search2NavigationBackState => {
      const { step } = search2NavigationBackMove(state);
      if (step === "toQuery") {
        return { ...state, waypoint: "query", inSearchField: true };
      }
      if (step === "clearQuery") return { ...state, queryText: "" };
      return state;
    };
    const starts: Search2NavigationBackState[] = [
      base,
      { ...base, queryText: "" },
      { ...base, waypoint: "query" },
      { ...base, waypoint: "query", queryText: "" },
      inField,
      { ...inField, queryText: "" },
    ];
    for (const state of starts) {
      const { goesTo } = search2NavigationBackMove(state);
      if (goesTo === "leftPage" || goesTo === "whereItWas") continue;
      expect(search2NavigationBackPlace(afterMove(state))).toBe(goesTo);
    }
  });
});

describe("Search2.navigation zones", () => {
  it("stacks the header over the content", () => {
    const zones = search2NavigationZoneMatrix(true);
    expect(search2NavigationNeighbor(zones, "content", "up")).toBe("chrome");
    expect(search2NavigationNeighbor(zones, "chrome", "down")).toBe("content");
    expect(search2NavigationNeighbor(zones, "chrome", "up")).toBeNull();
    expect(search2NavigationNeighbor(zones, "content", "right")).toBeNull();
  });

  it("has only content when an area has no header", () => {
    expect(search2NavigationZoneMatrix(false)).toEqual([["content"]]);
  });

  it("names a zone by its path", () => {
    expect(search2NavigationPath("info", "chrome")).toBe("info.chrome");
    expect(search2NavigationPath("info")).toBe("info");
  });
});

describe("Search2.navigation header", () => {
  it("is a named group in the chrome zone", () => {
    expect(search2NavigationHeader("Filters header")).toEqual({
      role: "group",
      "aria-label": "Filters header",
      "data-search2-zone": "chrome",
    });
  });
});
