import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import GameFactTile from "./GameFactTile.vue";
import { rom } from "./listRowFixture";

vi.mock("vue-i18n");

function mountTile(props: Record<string, unknown> = {}, slots = {}) {
  return mount(GameFactTile, {
    props: { rom: rom(), ...props },
    slots,
    global: {
      stubs: { GameCard: true, PlatformIcon: true, RIcon: true },
    },
  });
}

function facts(wrapper: ReturnType<typeof mountTile>): string[] {
  return wrapper
    .findAll(".r-list-compact__facts > span")
    .map((el) => el.text());
}

describe("GameFactTile", () => {
  it("shows the name, then the platform and year", () => {
    const wrapper = mountTile();

    expect(wrapper.get(".game-fact-tile__name").text()).toBe("Chrono Trigger");
    expect(facts(wrapper)).toEqual(["Super Nintendo", "·", "1995"]);
  });

  it("falls back to the file name when the rom has no name", () => {
    const wrapper = mountTile({
      rom: rom({ name: null, fs_name_no_ext: "Chrono Trigger (USA)" }),
    });

    expect(wrapper.get(".game-fact-tile__name").text()).toBe(
      "Chrono Trigger (USA)",
    );
  });

  it("leaves the platform out when asked to", () => {
    const wrapper = mountTile({ showPlatform: false });

    expect(facts(wrapper)).toEqual(["1995"]);
  });

  it("prefers the platform's custom name", () => {
    const wrapper = mountTile({
      rom: rom({ platform_custom_name: "Super Famicom" }),
    });

    expect(facts(wrapper)[0]).toBe("Super Famicom");
  });

  it("marks a favourite after the facts", () => {
    const wrapper = mountTile({ favorited: true });

    expect(wrapper.find(".game-fact-tile__fav").exists()).toBe(true);
    expect(facts(wrapper)).toEqual(["Super Nintendo", "·", "1995", "·"]);
  });

  it("links the name to the game", () => {
    const wrapper = mountTile();

    expect(wrapper.get("a.game-fact-tile__name").attributes("href")).toBe(
      `/rom/${rom().id}`,
    );
  });

  it("forwards the name's click, keys and context menu", async () => {
    const wrapper = mountTile();
    const name = wrapper.get("a.game-fact-tile__name");

    await name.trigger("click");
    await name.trigger("keydown", { key: " " });
    await name.trigger("contextmenu");

    expect(wrapper.emitted("open")).toHaveLength(1);
    expect(wrapper.emitted("nameKeydown")).toHaveLength(1);
    expect(wrapper.emitted("nameContextmenu")).toHaveLength(1);
  });

  it("offers a checkbox only when selectable", () => {
    expect(mountTile().find(".game-fact-tile__check").exists()).toBe(false);
    expect(
      mountTile({ selectable: true }).find(".game-fact-tile__check").exists(),
    ).toBe(true);
  });

  it("asks to toggle selection from its checkbox", async () => {
    const wrapper = mountTile({ selectable: true });

    await wrapper.get(".game-fact-tile__check").trigger("click");

    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("keeps the selection box showing while selected", () => {
    const wrapper = mountTile({ selectable: true, selected: true });

    expect(wrapper.classes()).toContain("game-fact-tile--selected");
  });

  it("renders the caller's badges and actions", () => {
    const wrapper = mountTile(
      {},
      {
        badges: '<span class="probe-badge">B</span>',
        actions: '<button class="probe-action">A</button>',
      },
    );

    expect(wrapper.find(".game-fact-tile__badges .probe-badge").exists()).toBe(
      true,
    );
    expect(
      wrapper.find(".game-fact-tile__actions .probe-action").exists(),
    ).toBe(true);
  });

  it("turns on without an entrance animation", () => {
    const wrapper = mountTile();

    expect(wrapper.html()).not.toMatch(/r-(asset|card)-fade/);
  });

  it("lands call-site attributes on its root", () => {
    const wrapper = mount(GameFactTile, {
      props: { rom: rom() },
      attrs: { role: "gridcell", class: "probe-root" },
      global: { stubs: { GameCard: true, PlatformIcon: true, RIcon: true } },
    });

    expect(wrapper.attributes("role")).toBe("gridcell");
    expect(wrapper.classes()).toContain("probe-root");
  });
});
