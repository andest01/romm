import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, ref } from "vue";
import {
  type FilterDrawerPanelValue,
  FILTER_DRAWER_PANEL_BOOL_IDS,
  FILTER_DRAWER_PANEL_SECTION_IDS,
  filterDrawerPanelRecord,
} from "@/components/Gallery/FilterDrawer.panel";
import { platformFixture } from "@/utils/platform.fixtures";
import FilterDrawerPanel from "./FilterDrawer.panel.vue";

interface FilterDrawerPanelStoryArgs {
  showPlatforms: boolean;
  showOwnedOnSteam: boolean;
  loading: boolean;
}

const PLATFORMS = [
  platformFixture({ id: 1, name: "Nintendo 64", slug: "n64", rom_count: 12 }),
  platformFixture({ id: 2, name: "PlayStation", slug: "psx", rom_count: 30 }),
  platformFixture({ id: 3, name: "Game Boy Advance", slug: "gba" }),
];

const ITEMS = {
  genres: ["Action", "Adventure", "Platformer", "Puzzle", "Racing", "RPG"],
  franchises: ["Moss Knight", "Star Courier"],
  regions: ["USA", "Europe", "Japan"],
  languages: ["English", "French", "Japanese"],
  playerCounts: ["1", "2", "4"],
  releaseTypes: ["remake", "remaster"],
  statuses: ["finished", "now_playing", "no_status"],
};

const meta: Meta<FilterDrawerPanelStoryArgs> = {
  title: "Gallery/FilterDrawer.panel",
  args: { showPlatforms: true, showOwnedOnSteam: false, loading: false },
  argTypes: {
    showPlatforms: { description: "Show the platforms multi-select" },
    showOwnedOnSteam: {
      description: "Show the owned-on-Steam row (a linked account)",
    },
    loading: { description: "Filter values are still loading" },
  },
  render: (args) => ({
    components: { FilterDrawerPanel },
    setup() {
      const value = ref<FilterDrawerPanelValue>({
        bools: filterDrawerPanelRecord(
          FILTER_DRAWER_PANEL_BOOL_IDS,
          () => null,
        ),
        platformIds: [],
        platformsLogic: "any",
        selected: filterDrawerPanelRecord(
          FILTER_DRAWER_PANEL_SECTION_IDS,
          () => [],
        ),
        logic: filterDrawerPanelRecord(
          FILTER_DRAWER_PANEL_SECTION_IDS,
          () => "any",
        ),
        lengthMinHours: null,
        lengthMaxHours: null,
      });
      const options = computed(() => ({
        items: ITEMS,
        platforms: PLATFORMS,
        ...args,
      }));
      const patch = (next: Partial<FilterDrawerPanelValue>) => {
        value.value = { ...value.value, ...next };
      };
      return { value, options, patch };
    },
    template: `
      <div style="max-width: 440px; padding: 16px">
        <FilterDrawerPanel
          :value="value"
          :options="options"
          @bool="(id, v) => patch({ bools: { ...value.bools, [id]: v } })"
          @platform-ids="(ids) => patch({ platformIds: ids })"
          @platforms-logic="(l) => patch({ platformsLogic: l })"
          @selected="(id, v) => patch({ selected: { ...value.selected, [id]: v } })"
          @logic="(id, l) => patch({ logic: { ...value.logic, [id]: l } })"
          @length="(min, max) => patch({ lengthMinHours: min, lengthMaxHours: max })"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<FilterDrawerPanelStoryArgs>;

export const Default: Story = {};
