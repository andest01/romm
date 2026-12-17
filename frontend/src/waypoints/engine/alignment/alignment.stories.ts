import type { Meta, StoryObj } from "@storybook/vue3-vite";
import EngineAlignmentStory from "@/waypoints/engine/alignment/alignment.story.vue";
import { WAYPOINTS_TUTORIAL_GLOBALS } from "@/waypoints/tutorial/tutorial.stage";

const meta: Meta<typeof EngineAlignmentStory> = {
  title: "Waypoints/Engine/Alignment",
  component: EngineAlignmentStory,
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  args: { direction: "right", from: 160, candidates: 3 },
  argTypes: {
    direction: { control: "inline-radio", options: ["right", "down"] },
    from: {
      name: "from position (px)",
      control: { type: "range", min: 0, max: 340, step: 4 },
    },
    candidates: {
      name: "neighbors that way",
      control: { type: "range", min: 1, max: 4, step: 1 },
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "waypointsEngineAligned with drawn boxes. When an area has several neighbors the way you press, crossing picks the one whose band holds the centre of the control you left from.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof EngineAlignmentStory>;

export const Alignment: Story = {};
