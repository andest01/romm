import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed } from "vue";
import {
  WAYPOINTS_TUTORIAL_MAP_IDS,
  WAYPOINTS_TUTORIAL_MAPS,
  type WaypointsTutorialMapId,
} from "./tutorial.maps";
import {
  WAYPOINTS_TUTORIAL_GLOBALS,
  WAYPOINTS_TUTORIAL_STYLES,
  WaypointsTutorialStage,
} from "./tutorial.stage";

interface WaypointsTutorialLevelsArgs {
  map: WaypointsTutorialMapId;
  areas: boolean;
  zones: boolean;
  entries: boolean;
}

const meta: Meta<WaypointsTutorialLevelsArgs> = {
  title: "Waypoints/Levels",
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  args: {
    map: "pinwheel",
    areas: true,
    zones: true,
    entries: true,
  },
  argTypes: {
    map: { control: "select", options: WAYPOINTS_TUTORIAL_MAP_IDS },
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
    components: { WaypointsTutorialStage },
    setup() {
      const map = computed(() => WAYPOINTS_TUTORIAL_MAPS[args.map]);
      const callouts = computed(() => ({
        areas: args.areas,
        zones: args.zones,
        entries: args.entries,
        focusKeys: false,
      }));
      return { map, callouts, styles: WAYPOINTS_TUTORIAL_STYLES };
    },
    template: `
      <div>
        <component is="style">{{ styles }}</component>
        <WaypointsTutorialStage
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
type Story = StoryObj<WaypointsTutorialLevelsArgs>;

export const Levels: Story = {};
