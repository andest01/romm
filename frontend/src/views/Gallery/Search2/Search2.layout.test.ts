import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";
import { useInputModality } from "@/composables/useInputModality";
import {
  WAYPOINTS_TRANSITION,
  type WaypointsTransition,
} from "@/waypoints/waypoints.events";
import type { Search2LayoutStatus } from "./Search2.layout";
import Search2Layout from "./Search2.layout.vue";

vi.mock("vue-i18n");

const xs = ref(false);
const smAndDown = ref(false);
vi.mock("@/composables/useBreakpoint", () => ({
  useBreakpoint: () => ({ xs, smAndDown }),
}));

const query = () => h("input", { class: "probe-query" });
const advancedSearch = () =>
  h("button", { class: "probe-advanced-search" }, "advanced search");
const games = () => h("button", { class: "probe-games" }, "games");
const details = {
  gameDetails: () => h("button", { class: "probe-game-details" }, "game"),
  collectionDetails: () =>
    h("button", { class: "probe-collection-details" }, "collection"),
};

const mounted: { unmount: () => void }[] = [];

function mountLayout(
  advancedSearchStatus: Search2LayoutStatus,
  detailsStatus: Search2LayoutStatus = "hidden",
  queryText = "",
) {
  const wrapper = mount(Search2Layout, {
    props: {
      query,
      advancedSearch,
      games,
      details,
      selectedDetail: "gameDetails",
      advancedSearchStatus,
      detailsStatus,
      queryText,
    },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
}

function press(key: string, init: KeyboardEventInit = {}) {
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, ...init }),
  );
}

function padButton(name: string) {
  window.dispatchEvent(
    new CustomEvent("gamepad:buttondown", { detail: { index: 0, name } }),
  );
}

function focusedWaypoint(): string | null {
  return document.activeElement?.getAttribute("data-waypoint") ?? null;
}

function viewOf(wrapper: ReturnType<typeof mountLayout>, view: string) {
  return wrapper.get(`[data-search2-details-view="${view}"]`);
}

function escape() {
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
  );
}

beforeEach(() => {
  xs.value = false;
  smAndDown.value = false;
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
});

describe("Search2.layout areas", () => {
  it("puts each part in its own landmark", () => {
    const wrapper = mountLayout("revealed");

    expect(wrapper.find('[role="search"] .probe-query').exists()).toBe(true);
    expect(wrapper.get("aside").attributes("aria-label")).toBe(
      "gallery.advanced-search",
    );
    expect(wrapper.find("aside .probe-advanced-search").exists()).toBe(true);
    expect(wrapper.get("section").attributes("aria-label")).toBe(
      "common.games",
    );
    expect(wrapper.find("section .probe-games").exists()).toBe(true);
  });

  it("names the advanced search's grid state after its status", () => {
    expect(mountLayout("revealed").classes()).toContain(
      "search2-layout--advanced-search-revealed",
    );
    expect(mountLayout("hidden").classes()).toContain(
      "search2-layout--advanced-search-hidden",
    );
  });

  it("leaves the advanced search out when hidden", () => {
    const wrapper = mountLayout("hidden");

    expect(wrapper.find("aside").exists()).toBe(false);
    expect(wrapper.find(".probe-games").exists()).toBe(true);
  });

  it("lands call-site attributes on its root", () => {
    const wrapper = mount(Search2Layout, {
      props: {
        query,
        advancedSearch,
        games,
        details,
        selectedDetail: "gameDetails",
        advancedSearchStatus: "revealed",
        detailsStatus: "hidden",
        queryText: "",
      },
      attrs: { class: "probe-root", "data-probe": "1" },
    });
    mounted.push(wrapper);

    expect(wrapper.classes()).toContain("probe-root");
    expect(wrapper.attributes("data-probe")).toBe("1");
  });
});

describe("Search2.layout waypoints", () => {
  it("announces the waypoint keys on every area", () => {
    const wrapper = mountLayout("revealed");
    const areas = wrapper.findAll("[data-waypoint]");

    expect(areas).toHaveLength(3);
    areas.forEach((area) =>
      expect(area.attributes("aria-keyshortcuts")).toBe("F6 Shift+F6"),
    );
  });

  it("steps query, advanced search, games and round again on F6", () => {
    const wrapper = mountLayout("revealed");

    press("F6");
    expect(focusedWaypoint()).toBe("query");
    press("F6");
    expect(focusedWaypoint()).toBe("advancedSearch");
    press("F6");
    expect(focusedWaypoint()).toBe("games");
    press("F6");
    expect(focusedWaypoint()).toBe("query");

    expect(wrapper.emitted("waypoint")).toEqual([
      ["query"],
      ["advancedSearch"],
      ["games"],
      ["query"],
    ]);
  });

  it("steps backwards on Shift+F6", () => {
    mountLayout("revealed");

    press("F6", { shiftKey: true });
    expect(focusedWaypoint()).toBe("games");
    press("F6", { shiftKey: true });
    expect(focusedWaypoint()).toBe("advancedSearch");
  });

  it("skips a hidden advanced search", () => {
    mountLayout("hidden");

    press("F6");
    press("F6");

    expect(focusedWaypoint()).toBe("games");
  });

  it("knows the waypoint from focus inside it", () => {
    const wrapper = mountLayout("revealed");
    (wrapper.get(".probe-advanced-search").element as HTMLElement).focus();

    press("F6");

    expect(focusedWaypoint()).toBe("games");
  });

  it("asks to toggle the filters on LT and the details on RT", () => {
    const wrapper = mountLayout("revealed");

    padButton("lt");
    padButton("rt");
    padButton("rt");

    expect(wrapper.emitted("toggleAdvancedSearch")).toHaveLength(1);
    expect(wrapper.emitted("toggleDetails")).toHaveLength(2);
    expect(focusedWaypoint()).toBeNull();
  });

  it("leaves F6 with a modifier alone", () => {
    const wrapper = mountLayout("revealed");

    press("F6", { ctrlKey: true });

    expect(wrapper.emitted("waypoint")).toBeUndefined();
  });

  it("closes from its header and ignores Escape from outside beside the games", async () => {
    const wrapper = mountLayout("revealed");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(wrapper.emitted("closeAdvancedSearch")).toBeUndefined();

    await wrapper
      .get(
        '[aria-label="gallery.advanced-search"] header [aria-label="common.close"]',
      )
      .trigger("click");
    expect(wrapper.emitted("closeAdvancedSearch")).toHaveLength(1);
  });
});

describe("Search2.layout details on desktop", () => {
  it("docks both panels beside the games", () => {
    const wrapper = mountLayout("revealed", "revealed");

    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        "search2-layout--advanced-search-revealed",
        "search2-layout--details-revealed",
      ]),
    );
    expect(wrapper.get('[aria-label="common.details"]').element.tagName).toBe(
      "ASIDE",
    );
    for (const panel of ["gallery.advanced-search", "common.details"]) {
      expect(
        wrapper
          .find(`[aria-label="${panel}"] header [aria-label="common.close"]`)
          .exists(),
      ).toBe(true);
    }
  });

  it("steps through all four areas on F6", () => {
    mountLayout("revealed", "revealed");

    const visited = [1, 2, 3, 4].map(() => {
      press("F6");
      return focusedWaypoint();
    });

    expect(visited).toEqual(["query", "advancedSearch", "games", "details"]);
  });

  it("renders both details views and shows only the selected one", async () => {
    const wrapper = mountLayout("hidden", "revealed");

    expect(viewOf(wrapper, "gameDetails").attributes("hidden")).toBeUndefined();
    expect(viewOf(wrapper, "collectionDetails").attributes()).toHaveProperty(
      "hidden",
    );

    await wrapper.setProps({ selectedDetail: "collectionDetails" });

    expect(viewOf(wrapper, "gameDetails").attributes()).toHaveProperty(
      "hidden",
    );
    expect(
      viewOf(wrapper, "collectionDetails").attributes("hidden"),
    ).toBeUndefined();
  });

  it.each([
    ["advancedSearchStatus", "advancedSearch"],
    ["detailsStatus", "details"],
  ] as const)(
    "moves focus into a docked panel when %s opens, and back when it closes",
    async (status, waypoint) => {
      const wrapper = mountLayout("hidden", "hidden");
      const field = wrapper.get(".probe-query").element as HTMLInputElement;
      field.focus();

      await wrapper.setProps({ [status]: "revealed" });
      await nextTick();
      expect(focusedWaypoint()).toBe(waypoint);

      await wrapper.setProps({ [status]: "hidden" });
      await nextTick();
      expect(document.activeElement).toBe(field);
    },
  );

  it("returns each panel's focus to where it was before that panel opened", async () => {
    const wrapper = mountLayout("hidden", "hidden");
    const field = wrapper.get(".probe-query").element as HTMLInputElement;
    field.focus();

    await wrapper.setProps({ advancedSearchStatus: "revealed" });
    await nextTick();
    const filter = wrapper.get(".probe-advanced-search")
      .element as HTMLButtonElement;
    filter.focus();
    await wrapper.setProps({ detailsStatus: "revealed" });
    await nextTick();
    expect(focusedWaypoint()).toBe("details");

    await wrapper.setProps({ detailsStatus: "hidden" });
    await nextTick();
    expect(document.activeElement).toBe(filter);

    await wrapper.setProps({ advancedSearchStatus: "hidden" });
    await nextTick();
    expect(document.activeElement).toBe(field);
  });

  it("leaves focus alone when a panel closes while you are elsewhere", async () => {
    const wrapper = mountLayout("hidden", "hidden");
    await wrapper.setProps({ detailsStatus: "revealed" });
    await nextTick();
    const field = wrapper.get(".probe-query").element as HTMLInputElement;
    field.focus();

    await wrapper.setProps({ detailsStatus: "hidden" });
    await nextTick();

    expect(document.activeElement).toBe(field);
  });

  it("sends Escape from the games up to the search", () => {
    mountLayout("hidden");
    const tile = document.querySelector<HTMLElement>(
      '[data-waypoint="games"] button',
    );
    if (!tile) throw new Error("the games probe did not render");
    tile.focus();

    const key = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    tile.dispatchEvent(key);

    expect(key.defaultPrevented).toBe(true);
    expect(
      document.activeElement?.closest('[data-waypoint="query"]'),
    ).not.toBeNull();
  });

  it("asks to clear a filled search on Escape and leaves an empty one alone", async () => {
    const wrapper = mountLayout("hidden", "hidden", "moss");
    const field = document.querySelector<HTMLInputElement>(".probe-query");
    if (!field) throw new Error("the query probe did not render");
    field.focus();
    const press = () => {
      const key = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      field.dispatchEvent(key);
      return key;
    };

    expect(press().defaultPrevented).toBe(true);
    expect(wrapper.emitted("clearQuery")).toHaveLength(1);
    await wrapper.setProps({ queryText: "" });
    expect(press().defaultPrevented).toBe(false);
    expect(wrapper.emitted("clearQuery")).toHaveLength(1);
  });

  it("sends Escape from another control in the query row to the search field", () => {
    mountLayout("hidden");
    const field = document.querySelector<HTMLInputElement>(".probe-query");
    if (!field) throw new Error("the query probe did not render");
    const button = document.createElement("button");
    field.after(button);
    button.focus();

    const key = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(key);

    expect(key.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(field);
    button.remove();
  });

  it("ignores Escape while focus is outside the docked panels", () => {
    const wrapper = mountLayout("revealed", "revealed");

    escape();

    expect(wrapper.emitted("closeDetails")).toBeUndefined();
    expect(wrapper.emitted("closeAdvancedSearch")).toBeUndefined();
  });

  it.each([
    ["advancedSearch", "closeAdvancedSearch"],
    ["details", "closeDetails"],
  ] as const)(
    "closes the docked %s on Escape from inside it",
    (waypoint, event) => {
      const wrapper = mountLayout("revealed", "revealed");
      const control = wrapper
        .get(`[data-waypoint="${waypoint}"]`)
        .find("button");
      control.element.focus();

      const key = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      control.element.dispatchEvent(key);

      expect(wrapper.emitted(event)).toHaveLength(1);
      expect(key.defaultPrevented).toBe(true);
    },
  );
});

describe("Search2.layout focus ownership", () => {
  const tiles = ref(["a", "b", "c"]);
  const keyedGames = () =>
    h(
      "div",
      tiles.value.map((key) =>
        h("button", { key, "data-focus-key": key, class: "probe-tile" }, key),
      ),
    );

  function mountKeyed() {
    const wrapper = mount(Search2Layout, {
      props: {
        query,
        advancedSearch,
        games: keyedGames,
        details,
        selectedDetail: "gameDetails",
        advancedSearchStatus: "hidden",
        detailsStatus: "hidden",
        queryText: "",
      },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    return wrapper;
  }

  function tile(key: string): HTMLElement {
    const el = document.querySelector<HTMLElement>(`[data-focus-key="${key}"]`);
    if (!el) throw new Error(`tile ${key} did not render`);
    return el;
  }

  const settle = () => new Promise((done) => setTimeout(done, 0));

  afterEach(() => {
    tiles.value = ["a", "b", "c"];
    useInputModality().setModality("mouse");
  });

  it("puts focus back in its area when the focused control goes away", async () => {
    mountKeyed();
    await nextTick();
    tile("b").focus();

    tiles.value = ["a", "c"];
    await nextTick();
    await settle();

    expect(document.activeElement).toBe(tile("a"));
  });

  it("finds a remembered control by its focus key once it re-renders", async () => {
    mountKeyed();
    await nextTick();
    tile("b").focus();
    const original = tile("b");
    press("F6");

    tiles.value = [];
    await nextTick();
    tiles.value = ["a", "b", "c"];
    await nextTick();
    press("ArrowDown");

    expect(tile("b")).not.toBe(original);
    expect(document.activeElement).toBe(tile("b"));
  });

  it("lands pad focus on the games when nothing has focus", async () => {
    mountKeyed();
    (document.activeElement as HTMLElement | null)?.blur();

    useInputModality().setModality("pad");
    await nextTick();

    expect(document.activeElement).toBe(tile("a"));
  });
});

describe("Search2.layout panel entry prefers content to the header", () => {
  const clearDisabled = ref(false);
  const filters = () =>
    h("div", [
      h("button", { class: "probe-filter" }, "Nintendo 64"),
      h("button", { class: "probe-filter" }, "PlayStation"),
      h(
        "button",
        { class: "probe-clear", disabled: clearDisabled.value },
        "Clear filters",
      ),
    ]);

  function mountPanels(
    advancedSearchStatus: Search2LayoutStatus,
    detailsStatus: Search2LayoutStatus,
  ) {
    const wrapper = mount(Search2Layout, {
      props: {
        query,
        advancedSearch: filters,
        games,
        details,
        selectedDetail: "gameDetails",
        advancedSearchStatus,
        detailsStatus,
        queryText: "",
      },
      attachTo: document.body,
    });
    mounted.push(wrapper);
    return wrapper;
  }

  function button(name: string): HTMLElement {
    const found = Array.from(
      document.querySelectorAll<HTMLElement>("button"),
    ).find((el) => el.textContent?.trim() === name);
    if (!found) throw new Error(`button ${name} did not render`);
    return found;
  }

  function panel(label: string): HTMLElement {
    const found = document.querySelector<HTMLElement>(
      `[aria-label="${label}"]`,
    );
    if (!found) throw new Error(`panel ${label} did not render`);
    return found;
  }

  const settle = () => new Promise((done) => setTimeout(done, 0));

  afterEach(() => {
    clearDisabled.value = false;
    useInputModality().setModality("mouse");
  });

  it("goes down from the filters panel onto the first filter", async () => {
    mountPanels("revealed", "hidden");
    await nextTick();
    panel("gallery.advanced-search").focus();

    press("ArrowDown");

    expect(document.activeElement).toBe(button("Nintendo 64"));
  });

  it("goes down from the details panel onto its content", async () => {
    mountPanels("hidden", "revealed");
    await nextTick();
    panel("common.details").focus();

    press("ArrowDown");

    expect(document.activeElement).toBe(button("game"));
  });

  it("crosses from the games into the filters onto a filter", async () => {
    mountPanels("revealed", "hidden");
    await nextTick();
    button("games").focus();

    press("ArrowLeft");

    expect(document.activeElement).toBe(button("Nintendo 64"));
  });

  it("crosses from the games into details onto its content", async () => {
    mountPanels("hidden", "revealed");
    await nextTick();
    button("games").focus();

    press("ArrowRight");

    expect(document.activeElement).toBe(button("game"));
  });

  it("recovers onto a filter when the focused clear button disables itself", async () => {
    mountPanels("revealed", "hidden");
    await nextTick();
    button("Clear filters").focus();

    clearDisabled.value = true;
    await nextTick();
    await settle();

    expect(document.activeElement).toBe(button("Nintendo 64"));
  });

  it("lands pad focus on a filter when the filters cover the games", async () => {
    xs.value = true;
    smAndDown.value = true;
    mountPanels("revealed", "hidden");
    await nextTick();
    (document.activeElement as HTMLElement | null)?.blur();

    useInputModality().setModality("pad");
    await nextTick();

    expect(document.activeElement).toBe(button("Nintendo 64"));
  });
});

describe("Search2.layout right stick", () => {
  function flick(direction: "up" | "down" | "left" | "right") {
    window.dispatchEvent(
      new CustomEvent("gamepad:rightstick", {
        detail: { index: 0, direction },
      }),
    );
  }

  it("enters at the query when focus is outside the layout", () => {
    mountLayout("revealed", "revealed");

    flick("down");

    expect(focusedWaypoint()).toBe("query");
  });

  it("jumps to the area in the direction pushed", () => {
    const wrapper = mountLayout("revealed", "revealed");
    press("F6");
    press("F6");

    flick("right");
    expect(focusedWaypoint()).toBe("query");
    flick("down");
    expect(focusedWaypoint()).toBe("games");
    flick("right");
    expect(focusedWaypoint()).toBe("details");

    expect(wrapper.emitted("waypoint")?.slice(-3)).toEqual([
      ["query"],
      ["games"],
      ["details"],
    ]);
  });

  it("jumps back to the area it came from across a full-height panel", () => {
    mountLayout("revealed", "revealed");
    press("F6", { shiftKey: true });
    press("F6", { shiftKey: true });
    expect(focusedWaypoint()).toBe("games");

    flick("right");
    expect(focusedWaypoint()).toBe("details");
    flick("left");

    expect(focusedWaypoint()).toBe("games");
  });

  it("treats the top of a full-height panel as a wall", () => {
    mountLayout("revealed", "revealed");
    press("F6", { shiftKey: true });

    flick("up");

    expect(focusedWaypoint()).toBe("details");
  });

  it("stays put at a wall", () => {
    mountLayout("revealed", "revealed");
    press("F6");
    press("F6");

    flick("left");

    expect(focusedWaypoint()).toBe("advancedSearch");
  });

  describe("resuming where you left off", () => {
    const gamesButton = () => {
      const el = document.querySelector<HTMLElement>(".probe-games");
      if (!el) throw new Error("games did not render");
      return el;
    };
    const settle = () => new Promise((done) => setTimeout(done, 0));

    it("lands on the remembered control when it jumps back into an area", async () => {
      mountLayout("hidden");
      await nextTick();
      gamesButton().focus();

      flick("up");
      expect(focusedWaypoint()).toBe("query");
      flick("down");

      expect(document.activeElement).toBe(gamesButton());
    });

    it("resumes the same way with F6 as with the stick", async () => {
      mountLayout("hidden");
      await nextTick();
      gamesButton().focus();

      press("F6");
      expect(focusedWaypoint()).toBe("query");
      press("F6");

      expect(document.activeElement).toBe(gamesButton());
    });

    it("lands on the area itself when the area remembers nothing", () => {
      mountLayout("hidden");
      press("F6");
      expect(focusedWaypoint()).toBe("query");

      flick("down");

      expect(focusedWaypoint()).toBe("games");
    });

    it("reports the resume as the remembered rung of a jump", async () => {
      mountLayout("hidden");
      await nextTick();
      gamesButton().focus();
      flick("up");
      await settle();
      const seen: WaypointsTransition[] = [];
      const listen = (event: CustomEvent<WaypointsTransition>) =>
        seen.push(event.detail);
      document.addEventListener(WAYPOINTS_TRANSITION, listen);

      flick("down");
      await settle();
      document.removeEventListener(WAYPOINTS_TRANSITION, listen);

      expect(seen).toHaveLength(1);
      expect(seen[0]?.input).toEqual({ kind: "jump", direction: "down" });
      expect(seen[0]?.rung).toBe("remembered");
      expect(seen[0]?.to.element).toBe(gamesButton());
    });
  });

  it("jumps into the cover on a phone", () => {
    xs.value = true;
    smAndDown.value = true;
    mountLayout("revealed");
    press("F6");
    expect(focusedWaypoint()).toBe("query");

    flick("down");

    expect(focusedWaypoint()).toBe("advancedSearch");
  });
});

describe("Search2.layout details on tablets", () => {
  beforeEach(() => {
    smAndDown.value = true;
  });

  it("covers the games with details and hides the advanced search under it", () => {
    const wrapper = mountLayout("revealed", "revealed");

    expect(wrapper.classes()).toContain(
      "search2-layout--advanced-search-hidden",
    );
    expect(
      wrapper.get('[aria-label="gallery.advanced-search"]').attributes(),
    ).toHaveProperty("hidden");
  });

  it("keeps the advanced search docked while details is closed", () => {
    const wrapper = mountLayout("revealed", "hidden");

    expect(wrapper.classes()).toContain(
      "search2-layout--advanced-search-revealed",
    );
    expect(
      wrapper
        .find(
          '[aria-label="gallery.advanced-search"] header [aria-label="common.close"]',
        )
        .exists(),
    ).toBe(true);
  });

  it("steps between the query and details only", () => {
    mountLayout("revealed", "revealed");

    press("F6");
    press("F6");
    expect(focusedWaypoint()).toBe("details");
    press("F6");
    expect(focusedWaypoint()).toBe("query");
  });

  it("closes details from its close button and on Escape", async () => {
    const wrapper = mountLayout("revealed", "revealed");

    await wrapper
      .get('[aria-label="common.details"] [aria-label="common.close"]')
      .trigger("click");
    escape();

    expect(wrapper.emitted("closeDetails")).toHaveLength(2);
    expect(wrapper.emitted("closeAdvancedSearch")).toBeUndefined();
  });

  it("moves focus in when details opens, and back when it closes", async () => {
    const wrapper = mountLayout("hidden", "hidden");
    const field = wrapper.get(".probe-query").element as HTMLInputElement;
    field.focus();

    await wrapper.setProps({ detailsStatus: "revealed" });
    await nextTick();
    expect(focusedWaypoint()).toBe("details");

    await wrapper.setProps({ detailsStatus: "hidden" });
    await nextTick();
    expect(document.activeElement).toBe(field);
  });
});

describe("Search2.layout on phones", () => {
  beforeEach(() => {
    xs.value = true;
    smAndDown.value = true;
  });

  it("lands on whatever covers the spot it would return to", async () => {
    const wrapper = mountLayout("hidden", "hidden");
    (wrapper.get(".probe-games").element as HTMLButtonElement).focus();

    await wrapper.setProps({ detailsStatus: "revealed" });
    await nextTick();
    await wrapper.setProps({ advancedSearchStatus: "revealed" });
    await nextTick();
    expect(focusedWaypoint()).toBe("details");

    await wrapper.setProps({ detailsStatus: "hidden" });
    await nextTick();
    expect(focusedWaypoint()).toBe("advancedSearch");

    await wrapper.setProps({ advancedSearchStatus: "hidden" });
    await nextTick();
    expect(focusedWaypoint()).toBe("games");
  });

  it("puts details over an open advanced search, and peels back one at a time", async () => {
    const wrapper = mountLayout("hidden", "hidden");
    const field = wrapper.get(".probe-query").element as HTMLInputElement;
    field.focus();

    await wrapper.setProps({ advancedSearchStatus: "revealed" });
    await nextTick();
    await wrapper.setProps({ detailsStatus: "revealed" });
    await nextTick();
    expect(focusedWaypoint()).toBe("details");

    await wrapper.setProps({ detailsStatus: "hidden" });
    await nextTick();
    expect(focusedWaypoint()).toBe("advancedSearch");

    await wrapper.setProps({ advancedSearchStatus: "hidden" });
    await nextTick();
    expect(document.activeElement).toBe(field);
  });

  it("closes the advanced search from its close button", async () => {
    const wrapper = mountLayout("revealed");

    await wrapper.get('[aria-label="common.close"]').trigger("click");

    expect(wrapper.emitted("closeAdvancedSearch")).toHaveLength(1);
  });

  it("closes the advanced search on Escape", () => {
    const wrapper = mountLayout("revealed");

    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
    );

    expect(wrapper.emitted("closeAdvancedSearch")).toHaveLength(1);
  });

  it("moves focus in when the advanced search opens, and back when it closes", async () => {
    const wrapper = mountLayout("hidden");
    const field = wrapper.get(".probe-query").element as HTMLInputElement;
    field.focus();

    await wrapper.setProps({ advancedSearchStatus: "revealed" });
    await nextTick();
    expect(focusedWaypoint()).toBe("advancedSearch");

    await wrapper.setProps({ advancedSearchStatus: "hidden" });
    await nextTick();
    expect(document.activeElement).toBe(field);
  });

  it("steps between the query and the advanced search only", () => {
    mountLayout("revealed");

    press("F6");
    press("F6");
    press("F6");

    expect(focusedWaypoint()).toBe("query");
  });
});
