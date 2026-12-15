import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import GameFactTileLayout from "./GameFactTile.layout.vue";

const probe = (name: string) => `<span class="probe-${name}">${name}</span>`;

describe("GameFactTile.layout", () => {
  it("renders each slot in its own area", () => {
    const wrapper = mount(GameFactTileLayout, {
      slots: {
        picture: probe("picture"),
        title: probe("title"),
        facts: probe("facts"),
        badges: probe("badges"),
      },
    });

    for (const area of ["picture", "title", "facts", "badges"]) {
      expect(
        wrapper.find(`.game-fact-tile-layout__${area} .probe-${area}`).exists(),
      ).toBe(true);
    }
  });

  it("drops the badges area when nothing fills it", () => {
    const wrapper = mount(GameFactTileLayout, {
      slots: { title: probe("title") },
    });

    expect(wrapper.find(".game-fact-tile-layout__badges").exists()).toBe(false);
  });

  it("lands call-site attributes on its root", () => {
    const wrapper = mount(GameFactTileLayout, {
      attrs: { class: "probe-root", role: "presentation" },
    });

    expect(wrapper.classes()).toContain("probe-root");
    expect(wrapper.attributes("role")).toBe("presentation");
  });
});
