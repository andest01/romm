import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed } from "vue";
import {
  SEARCH2_TUTORIAL_MAP_IDS,
  SEARCH2_TUTORIAL_MAPS,
  type Search2TutorialMapId,
} from "./tutorial.maps";
import {
  SEARCH2_TUTORIAL_STYLES,
  Search2TutorialStage,
} from "./tutorial.stage";

interface Search2TutorialLevelsArgs {
  map: Search2TutorialMapId;
  areas: boolean;
  zones: boolean;
  entries: boolean;
}

const meta: Meta<Search2TutorialLevelsArgs> = {
  title: "Search2/Search2.navigation/Levels",
  args: {
    map: "pinwheel",
    areas: true,
    zones: true,
    entries: true,
  },
  argTypes: {
    map: { control: "select", options: SEARCH2_TUTORIAL_MAP_IDS },
    areas: { name: "callout: areas" },
    zones: { name: "callout: zones" },
    entries: { name: "callout: entry marks" },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Strange rooms for testing the engine by hand. Pick a level in Controls, click inside it, and walk around with the arrows and F6. Each level asks one question in its blurb.",
      },
    },
  },
  render: (args) => ({
    components: { Search2TutorialStage },
    setup() {
      const map = computed(() => SEARCH2_TUTORIAL_MAPS[args.map]);
      const callouts = computed(() => ({
        areas: args.areas,
        zones: args.zones,
        entries: args.entries,
        focusKeys: false,
      }));
      return { map, callouts, styles: SEARCH2_TUTORIAL_STYLES };
    },
    template: `
      <div>
        <component is="style">{{ styles }}</component>
        <Search2TutorialStage
          :key="map.id"
          :map="map"
          :callouts="callouts"
          :show-matrix="true"
          :show-ladder="true"
          :show-log="true"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<Search2TutorialLevelsArgs>;

export const Levels: Story = {};
