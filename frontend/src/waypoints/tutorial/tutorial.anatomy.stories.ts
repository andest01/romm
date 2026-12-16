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

interface WaypointsTutorialAnatomyArgs {
  map: WaypointsTutorialMapId;
  areas: boolean;
  zones: boolean;
  entries: boolean;
  focusKeys: boolean;
  showMatrix: boolean;
  showLadder: boolean;
  showLog: boolean;
  showMarks: boolean;
}

const meta: Meta<WaypointsTutorialAnatomyArgs> = {
  title: "Waypoints/Anatomy",
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  args: {
    map: "classic",
    areas: true,
    zones: false,
    entries: false,
    focusKeys: false,
    showMatrix: true,
    showLadder: false,
    showLog: false,
    showMarks: true,
  },
  argTypes: {
    map: { control: "select", options: WAYPOINTS_TUTORIAL_MAP_IDS },
    areas: { name: "callout: areas" },
    zones: { name: "callout: zones" },
    entries: { name: "callout: entry marks" },
    focusKeys: { name: "callout: focus keys" },
    showMatrix: { name: "panel: matrix" },
    showLadder: { name: "panel: entry ladder" },
    showLog: { name: "panel: what just happened" },
    showMarks: { name: "marks on the page" },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The names of the parts, before any rules. Each stage is a real layout running the real Search2 engine; the callouts are drawn by CSS from the HTML's own data attributes.",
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
        focusKeys: args.focusKeys,
      }));
      return { args, map, callouts, styles: WAYPOINTS_TUTORIAL_STYLES };
    },
    template: `
      <div>
        <component is="style">{{ styles }}</component>
        <WaypointsTutorialStage
          :key="map.id"
          :map="map"
          :callouts="callouts"
          :show-matrix="args.showMatrix"
          :show-ladder="args.showLadder"
          :show-log="args.showLog"
          :show-marks="args.showMarks"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<WaypointsTutorialAnatomyArgs>;

const describe = (story: string) => ({ docs: { description: { story } } });

export const ALayout: Story = {
  name: "1 A layout",
  parameters: describe(
    "A layout is a few named areas. The matrix on the right is the same names in a grid, and the CSS grid-template-areas line under it is generated from that matrix. One piece of data draws the screen and decides who is next to whom.",
  ),
};

export const AnArea: Story = {
  name: "2 An area",
  args: { zones: true, entries: true, focusKeys: true },
  parameters: describe(
    "Inside an area: an optional chrome zone (a header with Close), a content zone, an entry mark on the control the part wants first, and a focus key on every control so it can be found again after a re-render. All of it is plain HTML attributes.",
  ),
};

export const APress: Story = {
  name: "3 A press",
  args: { areas: false, showLadder: true, showLog: true },
  parameters: describe(
    "Click an area, then press arrows or F6. The log says what each press did: moved inside an area, hit a wall, or crossed to a neighbor. When it crosses, the entry ladder lights the rung that picked where you landed.",
  ),
};
