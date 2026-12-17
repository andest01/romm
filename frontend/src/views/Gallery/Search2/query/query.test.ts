import { describe, expect, it } from "vitest";
import {
  type Search2QueryInput,
  type Search2QueryTranslate,
  search2QueryCountMessage,
  search2QueryDisplays,
  search2QueryFilterCount,
  search2QueryText,
  search2QueryView,
} from "@/views/Gallery/Search2/query/query";

const translate: Search2QueryTranslate = ({ key, count }) =>
  count === undefined ? key : `${key}:${count}`;

const input = (over: Partial<Search2QueryInput> = {}): Search2QueryInput => ({
  queryText: "",
  advancedSearchDraftParams: {},
  advancedSearchStatus: "hidden",
  gamesDisplay: "grid",
  gamesLoadingState: "success",
  total: 12,
  ...over,
});

describe("search2QueryText", () => {
  it("keeps typed text and turns a cleared field into an empty string", () => {
    expect(search2QueryText("moss")).toBe("moss");
    expect(search2QueryText(null)).toBe("");
    expect(search2QueryText(undefined)).toBe("");
  });
});

describe("search2QueryFilterCount", () => {
  it("counts each active filter once", () => {
    expect(search2QueryFilterCount({})).toBe(0);
    expect(
      search2QueryFilterCount({ platformIds: [1, 2], filterFavorites: true }),
    ).toBe(2);
  });
});

describe("search2QueryCountMessage", () => {
  it("counts the games once the search succeeds", () => {
    expect(
      search2QueryCountMessage({ gamesLoadingState: "success", total: 3 }),
    ).toEqual({ key: "collection.games-count", count: 3 });
  });

  it("says the search failed", () => {
    expect(
      search2QueryCountMessage({ gamesLoadingState: "error", total: 3 }),
    ).toEqual({ key: "rom.search-failed" });
  });

  it("says it is loading before results or without a total", () => {
    for (const gamesLoadingState of ["uninitialized", "loading"] as const) {
      expect(search2QueryCountMessage({ gamesLoadingState, total: 3 })).toEqual(
        { key: "common.loading-ellipsis" },
      );
    }
    expect(
      search2QueryCountMessage({ gamesLoadingState: "success", total: null }),
    ).toEqual({ key: "common.loading-ellipsis" });
  });
});

describe("search2QueryDisplays", () => {
  it("offers small, grid and table in order, labelled", () => {
    expect(search2QueryDisplays(translate)).toEqual([
      {
        id: "tile",
        icon: "mdi-view-agenda-outline",
        ariaLabel: "gallery.view-tile",
        title: "gallery.view-tile",
      },
      {
        id: "grid",
        icon: "mdi-view-grid-outline",
        ariaLabel: "gallery.view-grid",
        title: "gallery.view-grid",
      },
      {
        id: "table",
        icon: "mdi-view-list",
        ariaLabel: "gallery.view-list",
        title: "gallery.view-list",
      },
    ]);
  });
});

describe("search2QueryView", () => {
  it("binds the text, labels, display and count", () => {
    const view = search2QueryView(
      input({ queryText: "moss", gamesDisplay: "table" }),
      translate,
    );
    expect(view.text).toBe("moss");
    expect(view.placeholder).toBe("common.search…");
    expect(view.searchLabel).toBe("gallery.search-games");
    expect(view.display).toBe("table");
    expect(view.displaysLabel).toBe("common.type");
    expect(view.count).toBe("collection.games-count:12");
  });

  it("hides the filter badge with no filters and shows it with some", () => {
    expect(search2QueryView(input(), translate).filter).toEqual({
      count: 0,
      badged: false,
      pressed: false,
      label: "gallery.filters",
    });
    expect(
      search2QueryView(
        input({ advancedSearchDraftParams: { platformIds: [4] } }),
        translate,
      ).filter,
    ).toMatchObject({ count: 1, badged: true });
  });

  it("presses the filter button while the advanced search is revealed", () => {
    expect(
      search2QueryView(input({ advancedSearchStatus: "revealed" }), translate)
        .filter.pressed,
    ).toBe(true);
  });
});
