import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";
import type { Search2AdvancedSearchStatus } from "./Search2.layout";
import Search2Layout from "./Search2.layout.vue";

vi.mock("vue-i18n");

const xs = ref(false);
vi.mock("@/composables/useBreakpoint", () => ({
  useBreakpoint: () => ({ xs }),
}));

const query = () => h("input", { class: "probe-query" });
const advancedSearch = () =>
  h("button", { class: "probe-advanced-search" }, "advanced search");
const games = () => h("p", { class: "probe-games" }, "games");

const mounted: { unmount: () => void }[] = [];

function mountLayout(advancedSearchStatus: Search2AdvancedSearchStatus) {
  const wrapper = mount(Search2Layout, {
    props: { query, advancedSearch, games, advancedSearchStatus },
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
  return document.activeElement?.getAttribute("data-search2-waypoint") ?? null;
}

beforeEach(() => {
  xs.value = false;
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
        advancedSearchStatus: "revealed",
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
    const areas = wrapper.findAll("[data-search2-waypoint]");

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

  it("steps on the pad's triggers", () => {
    mountLayout("revealed");

    padButton("rt");
    expect(focusedWaypoint()).toBe("query");
    padButton("lt");
    expect(focusedWaypoint()).toBe("games");
  });

  it("leaves F6 with a modifier alone", () => {
    const wrapper = mountLayout("revealed");

    press("F6", { ctrlKey: true });

    expect(wrapper.emitted("waypoint")).toBeUndefined();
  });

  it("offers no close and ignores Escape beside the games", () => {
    const wrapper = mountLayout("revealed");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(wrapper.find('[aria-label="common.close"]').exists()).toBe(false);
    expect(wrapper.emitted("closeAdvancedSearch")).toBeUndefined();
  });
});

describe("Search2.layout on phones", () => {
  beforeEach(() => {
    xs.value = true;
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
