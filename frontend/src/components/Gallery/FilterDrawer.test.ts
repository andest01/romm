import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import storeGalleryFilter from "@/stores/galleryFilter";
import { NO_STATUS_FILTER } from "@/utils/romStatus";
import FilterDrawer from "./FilterDrawer.vue";

vi.mock("vue-i18n");

type SelectItem = { title: string; value: string };

function statusSelect() {
  const wrapper = mount(FilterDrawer, {
    props: { modelValue: true },
    global: {
      stubs: {
        PlatformSelect: true,
        RDrawer: { template: "<div><slot /><slot name='footer' /></div>" },
        RIcon: true,
        RSegmentedControl: true,
        RSelect: true,
        RTextField: true,
      },
    },
  });
  const select = wrapper
    .findAllComponents({ name: "RSelect" })
    .find((s) =>
      (s.props("items") as SelectItem[]).some((i) => i.value === "finished"),
    );
  if (!select) throw new Error("status select not rendered");
  return select;
}

describe("FilterDrawer status filter", () => {
  it("offers a no-status option for ROMs without a status", () => {
    const items = statusSelect().props("items") as SelectItem[];

    expect(items).toContainEqual({
      title: "rom.status-none",
      value: NO_STATUS_FILTER,
    });
  });

  it("labels every status with its translation key", () => {
    const items = statusSelect().props("items") as SelectItem[];

    expect(items).toContainEqual({
      title: "rom.status-now-playing",
      value: "now_playing",
    });
    expect(items).toContainEqual({
      title: "rom.status-completed-100",
      value: "completed_100",
    });
    expect(items.every((i) => i.title.startsWith("rom.status-"))).toBe(true);
  });

  it("keeps the no-status option after the filters reset", () => {
    const filter = storeGalleryFilter();
    filter.resetFilters();

    expect(filter.filterStatuses).toContain(NO_STATUS_FILTER);
  });
});

describe("FilterDrawer store writes", () => {
  function mountDrawer() {
    return mount(FilterDrawer, {
      props: { modelValue: true },
      global: {
        stubs: {
          RDrawer: { template: "<div><slot /><slot name='footer' /></div>" },
          FilterDrawerPanel: true,
        },
      },
    });
  }

  it("writes each panel event to the same galleryFilter field", () => {
    const filter = storeGalleryFilter();
    filter.resetFilters();
    const panel = mountDrawer().findComponent({ name: "FilterDrawerPanel" });

    panel.vm.$emit("bool", "filterMatched", true);
    panel.vm.$emit("selected", "genres", ["RPG"]);
    panel.vm.$emit("logic", "genres", "all");
    panel.vm.$emit("platformsLogic", "none");
    panel.vm.$emit("length", 2, 10);

    expect(filter.filterMatched).toBe(true);
    expect(filter.selectedGenres).toEqual(["RPG"]);
    expect(filter.genresLogic).toBe("all");
    expect(filter.platformsLogic).toBe("none");
    expect(filter.selectedLengthMinHours).toBe(2);
    expect(filter.selectedLengthMaxHours).toBe(10);
  });

  it("resets every field from the footer", async () => {
    const filter = storeGalleryFilter();
    filter.filterFavorites = false;
    filter.selectedTags = ["a"];
    filter.setTagsLogic("none");
    filter.setSelectedFilterLengthHours(1, null);
    const wrapper = mountDrawer();

    await wrapper.find("button").trigger("click");

    expect(filter.filterFavorites).toBeNull();
    expect(filter.selectedTags).toEqual([]);
    expect(filter.tagsLogic).toBe("any");
    expect(filter.selectedLengthMinHours).toBeNull();
  });
});
