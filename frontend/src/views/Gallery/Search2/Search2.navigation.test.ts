import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  waypointsNeighbor,
  waypointsNeighbors,
  waypointsOrder,
  waypointsPrefer,
} from "@/waypoints/waypoints.matrix";
import { SEARCH2_WAYPOINTS } from "./Search2.layout";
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
  search2NavigationMatrixFor,
  type Search2NavigationBackState,
} from "./Search2.navigation";

const layoutSource = readFileSync(
  resolve(import.meta.dirname, "Search2.layout.css"),
  "utf8",
);

describe("Search2.navigation matrices", () => {
  it.each([
    [
      { cover: "none", advancedSearchShown: false, detailsRevealed: false },
      SEARCH2_NAVIGATION_MATRIX_HIDDEN,
    ],
    [
      { cover: "none", advancedSearchShown: true, detailsRevealed: false },
      SEARCH2_NAVIGATION_MATRIX_DOCKED,
    ],
    [
      { cover: "none", advancedSearchShown: false, detailsRevealed: true },
      SEARCH2_NAVIGATION_MATRIX_DETAILS_DOCKED,
    ],
    [
      { cover: "none", advancedSearchShown: true, detailsRevealed: true },
      SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED,
    ],
    [
      {
        cover: "advancedSearch",
        advancedSearchShown: true,
        detailsRevealed: false,
      },
      SEARCH2_NAVIGATION_MATRIX_COVERED,
    ],
    [
      { cover: "details", advancedSearchShown: false, detailsRevealed: true },
      SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED,
    ],
    [
      { cover: "details", advancedSearchShown: true, detailsRevealed: true },
      SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED,
    ],
  ] as const)("picks the matrix for %o", (layout, expected) => {
    expect(search2NavigationMatrixFor(layout)).toBe(expected);
  });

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
      for (const waypoint of waypointsOrder(matrix, SEARCH2_WAYPOINTS)) {
        expect(layoutSource).toContain(
          `grid-area: ${SEARCH2_NAVIGATION_AREA_NAMES[waypoint]};`,
        );
      }
    }
  });

  it("puts details last, so F6 still runs query, filters, games, details", () => {
    expect(
      waypointsOrder(SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED, SEARCH2_WAYPOINTS),
    ).toEqual(["query", "advancedSearch", "games", "details"]);
  });

  it("orders waypoints by the waypoint list, not by where they sit", () => {
    expect(
      waypointsOrder(SEARCH2_NAVIGATION_MATRIX_DOCKED, SEARCH2_WAYPOINTS),
    ).toEqual(["query", "advancedSearch", "games"]);
    expect(
      waypointsOrder(SEARCH2_NAVIGATION_MATRIX_COVERED, SEARCH2_WAYPOINTS),
    ).toEqual(["query", "advancedSearch"]);
  });
});

describe("Search2.navigation neighbors", () => {
  const docked = SEARCH2_NAVIGATION_MATRIX_DOCKED;

  it("declares every docked neighbor and wall", () => {
    expect(waypointsNeighbors(docked, "query", "up")).toEqual([]);
    expect(waypointsNeighbors(docked, "query", "down")).toEqual(["games"]);
    expect(waypointsNeighbors(docked, "query", "left")).toEqual([
      "advancedSearch",
    ]);
    expect(waypointsNeighbors(docked, "query", "right")).toEqual([]);
    expect(waypointsNeighbors(docked, "advancedSearch", "up")).toEqual([]);
    expect(waypointsNeighbors(docked, "advancedSearch", "right")).toEqual([
      "query",
      "games",
    ]);
    expect(waypointsNeighbors(docked, "advancedSearch", "left")).toEqual([]);
    expect(waypointsNeighbors(docked, "advancedSearch", "down")).toEqual([]);
    expect(waypointsNeighbors(docked, "games", "left")).toEqual([
      "advancedSearch",
    ]);
    expect(waypointsNeighbors(docked, "games", "up")).toEqual(["query"]);
    expect(waypointsNeighbors(docked, "games", "right")).toEqual([]);
    expect(waypointsNeighbors(docked, "games", "down")).toEqual([]);
  });

  it("mirrors the filters with details when both are docked", () => {
    const both = SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED;
    expect(waypointsNeighbors(both, "details", "left")).toEqual([
      "query",
      "games",
    ]);
    expect(waypointsNeighbors(both, "details", "up")).toEqual([]);
    expect(waypointsNeighbors(both, "query", "right")).toEqual(["details"]);
    expect(waypointsNeighbors(both, "games", "right")).toEqual(["details"]);
  });

  it("returns to the area it came from when that is a neighbor", () => {
    expect(waypointsNeighbor(docked, "advancedSearch", "right")).toBe("query");
    expect(
      waypointsPrefer(
        waypointsNeighbors(docked, "advancedSearch", "right"),
        "games",
      ),
    ).toBe("games");
    expect(
      waypointsPrefer(
        waypointsNeighbors(docked, "games", "up"),
        "advancedSearch",
      ),
    ).toBe("query");
  });

  it("walls off what the hidden and covered matrices leave out", () => {
    expect(
      waypointsNeighbor(SEARCH2_NAVIGATION_MATRIX_HIDDEN, "games", "left"),
    ).toBeNull();
    expect(
      waypointsNeighbor(SEARCH2_NAVIGATION_MATRIX_HIDDEN, "query", "down"),
    ).toBe("games");
    expect(
      waypointsNeighbor(SEARCH2_NAVIGATION_MATRIX_COVERED, "query", "down"),
    ).toBe("advancedSearch");
    expect(
      waypointsNeighbor(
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
