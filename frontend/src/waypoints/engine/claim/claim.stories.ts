import type { Meta, StoryObj } from "@storybook/vue3-vite";
import EngineClaimStory from "@/waypoints/engine/claim/claim.story.vue";
import { WAYPOINTS_TUTORIAL_GLOBALS } from "@/waypoints/tutorial/tutorial.stage";

const meta: Meta<typeof EngineClaimStory> = {
  title: "Waypoints/Engine/Claim",
  component: EngineClaimStory,
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  args: { overlay: false },
  argTypes: { overlay: { name: "an overlay is open" } },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "waypointsEngineArrowVerdict on real controls. Focus one and press an arrow: the readout says whether waypoints would take the press, or why it leaves it to the control.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof EngineClaimStory>;

export const Claim: Story = {};
