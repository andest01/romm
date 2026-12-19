import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { h } from "vue";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  parseSearch2GamesDisplay,
  SEARCH2_GAMES_DEFAULT_DISPLAY,
  SEARCH2_GAMES_DISPLAY_ORDER,
  SEARCH2_GAMES_DISPLAYS,
  search2GamesDisplayGame,
  search2GamesGameAttrs,
  search2GamesShown,
} from "./games";
import Search2Games from "./games.vue";

describe("search2GamesShown", () => {
  const grid = { name: "Grid" };
  const fallback = { name: "Fallback" };

  it("shows the chosen display", () => {
    expect(
      search2GamesShown({ display: "grid", displays: { grid }, fallback }),
    ).toBe(grid);
  });

  it("falls back when the display has no component", () => {
    expect(
      search2GamesShown({ display: "table", displays: {}, fallback }),
    ).toBe(fallback);
  });
});

describe("search2GamesDisplayGame", () => {
  it("marks the current game and the selected ones", () => {
    const roms = [1, 2, 3].map((id) => search2FixturesRom(id));
    const listing = {
      romAt: (position: number) => roms[position] ?? null,
      activeRomId: 2,
      selectedRomIds: new Set([1, 2]),
    };

    const games = [0, 1, 2].map((position) =>
      search2GamesDisplayGame({ ...listing, position }),
    );

    expect(
      games.map((game) => [game?.rom.id, game?.current, game?.selected]),
    ).toEqual([
      [1, false, true],
      [2, true, true],
      [3, false, false],
    ]);
  });

  it("marks nothing current when no game is active", () => {
    const rom = search2FixturesRom(1);

    const game = search2GamesDisplayGame({
      position: 0,
      romAt: () => rom,
      activeRomId: null,
      selectedRomIds: new Set(),
    });

    expect(game?.current).toBe(false);
  });

  it("has no game until its rom loads", () => {
    const game = search2GamesDisplayGame({
      position: 0,
      romAt: () => null,
      activeRomId: null,
      selectedRomIds: new Set(),
    });

    expect(game).toBeNull();
  });
});

describe("search2GamesGameAttrs", () => {
  it("sets nothing for a plain game", () => {
    expect(search2GamesGameAttrs({})).toEqual({
      root: {},
      open: { tabindex: -1 },
    });
  });

  it("marks a current, selected game on the root and the open button", () => {
    expect(search2GamesGameAttrs({ current: true, selected: true })).toEqual({
      root: { "data-current": "", "data-selected": "" },
      open: { tabindex: -1, "aria-current": "true" },
    });
  });
});

const grid = () => h("p", { class: "probe-grid" }, "grid");
const table = () => h("p", { class: "probe-table" }, "table");
const fallback = () => h("p", { class: "probe-fallback" }, "none");

describe("Search2 games displays", () => {
  it("lists every described display in the switch, once", () => {
    expect([...SEARCH2_GAMES_DISPLAY_ORDER].sort()).toEqual(
      Object.keys(SEARCH2_GAMES_DISPLAYS).sort(),
    );
  });

  it("defaults to a described display", () => {
    expect(SEARCH2_GAMES_DISPLAYS[SEARCH2_GAMES_DEFAULT_DISPLAY]).toBeDefined();
  });

  it("reads known displays from the URL and drops the rest", () => {
    expect(parseSearch2GamesDisplay("table")).toBe("table");
    expect(parseSearch2GamesDisplay("tile")).toBe("tile");
    expect(parseSearch2GamesDisplay("list")).toBeNull();
    expect(parseSearch2GamesDisplay("toString")).toBeNull();
    expect(parseSearch2GamesDisplay(["grid"])).toBeNull();
    expect(parseSearch2GamesDisplay(undefined)).toBeNull();
  });
});

describe("Search2 games", () => {
  it("shows only the active display", () => {
    const wrapper = mount(Search2Games, {
      props: { display: "table", displays: { grid, table } },
    });

    expect(wrapper.find(".probe-table").exists()).toBe(true);
    expect(wrapper.find(".probe-grid").exists()).toBe(false);
    expect(wrapper.attributes("data-display")).toBe("table");
  });

  it("swaps when the display changes", async () => {
    const wrapper = mount(Search2Games, {
      props: { display: "grid", displays: { grid, table } },
    });

    await wrapper.setProps({ display: "table" });

    expect(wrapper.find(".probe-grid").exists()).toBe(false);
    expect(wrapper.find(".probe-table").exists()).toBe(true);
  });

  it("falls back when the active display has no component", () => {
    const wrapper = mount(Search2Games, {
      props: { display: "tile", displays: { grid }, fallback },
    });

    expect(wrapper.find(".probe-fallback").exists()).toBe(true);
  });

  it("renders nothing without a component or fallback", () => {
    const wrapper = mount(Search2Games, {
      props: { display: "tile", displays: { grid } },
    });

    expect(wrapper.element.children).toHaveLength(0);
  });
});
