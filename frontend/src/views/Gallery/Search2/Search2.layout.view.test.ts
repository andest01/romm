import { describe, expect, it } from "vitest";
import {
  SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS,
  search2LayoutView,
  search2LayoutViewDetailsHidden,
  search2LayoutViewDetailsSwap,
} from "./Search2.layout.view";
import {
  SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED,
  SEARCH2_NAVIGATION_MATRIX_COVERED,
  SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED,
  SEARCH2_NAVIGATION_MATRIX_HIDDEN,
} from "./Search2.navigation";

const desktop = { xs: false, smAndDown: false };
const tablet = { xs: false, smAndDown: true };
const phone = { xs: true, smAndDown: true };

describe("search2LayoutView", () => {
  it("docks both panels on desktop and lands on games", () => {
    const view = search2LayoutView(
      { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
      desktop,
    );
    expect(view).toMatchObject({
      advancedSearchShown: true,
      advancedSearchHidden: false,
      cover: "none",
      home: "games",
      classes: [
        "search2-layout--advanced-search-revealed",
        "search2-layout--details-revealed",
      ],
    });
    expect(view.matrix).toBe(SEARCH2_NAVIGATION_MATRIX_BOTH_DOCKED);
  });

  it("lets details cover games on a tablet and hides advanced search", () => {
    const view = search2LayoutView(
      { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
      tablet,
    );
    expect(view).toMatchObject({
      advancedSearchRevealed: true,
      advancedSearchShown: false,
      covers: { advancedSearch: false, details: true },
      cover: "details",
      home: "details",
    });
    expect(view.matrix).toBe(SEARCH2_NAVIGATION_MATRIX_DETAILS_COVERED);
  });

  it("lets advanced search cover games on a phone", () => {
    const view = search2LayoutView(
      { advancedSearchStatus: "revealed", detailsStatus: "hidden" },
      phone,
    );
    expect(view).toMatchObject({
      cover: "advancedSearch",
      home: "advancedSearch",
    });
    expect(view.matrix).toBe(SEARCH2_NAVIGATION_MATRIX_COVERED);
  });

  it("hands each panel its revealed flag and a follow focus by default", () => {
    const view = search2LayoutView(
      { advancedSearchStatus: "hidden", detailsStatus: "revealed" },
      desktop,
    );
    expect(view.panels).toEqual({
      advancedSearch: { revealed: false, focus: "follow" },
      details: { revealed: true, focus: "follow" },
    });
  });

  it("hands each panel the focus its caller pushed", () => {
    const view = search2LayoutView(
      {
        advancedSearchStatus: "revealed",
        advancedSearchFocus: "follow",
        detailsStatus: "revealed",
        detailsFocus: "stay",
      },
      desktop,
    );
    expect(view.panels).toEqual({
      advancedSearch: { revealed: true, focus: "follow" },
      details: { revealed: true, focus: "stay" },
    });
  });

  it("shows only query and games with both panels hidden", () => {
    const view = search2LayoutView(
      { advancedSearchStatus: "hidden", detailsStatus: "hidden" },
      phone,
    );
    expect(view.classes).toContain("search2-layout--advanced-search-hidden");
    expect(view.matrix).toBe(SEARCH2_NAVIGATION_MATRIX_HIDDEN);
  });
});

describe("search2LayoutViewDetailsHidden", () => {
  it("hides every details view but the selected one", () => {
    expect(search2LayoutViewDetailsHidden("gameDetails")).toEqual({
      gameDetails: false,
      collectionDetails: true,
    });
  });
});

describe("search2LayoutViewDetailsSwap", () => {
  it("lists every details view in order and marks the selected one", () => {
    expect(
      search2LayoutViewDetailsSwap("collectionDetails").map(
        ({ id, active }) => [id, active],
      ),
    ).toEqual([
      ["gameDetails", false],
      ["collectionDetails", true],
    ]);
  });
});

describe("SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS", () => {
  it("makes each waypoint a programmatic focus target", () => {
    expect(SEARCH2_LAYOUT_VIEW_WAYPOINT_ATTRS.games).toMatchObject({
      tabindex: -1,
    });
  });
});
