import type { Meta, StoryObj } from "@storybook/vue3-vite";
import EngineMemoryStory from "@/waypoints/engine/memory/memory.story.vue";
import { WAYPOINTS_TUTORIAL_GLOBALS } from "@/waypoints/tutorial/tutorial.stage";

const meta: Meta<typeof EngineMemoryStory> = {
  title: "Waypoints/Engine/Memory",
  component: EngineMemoryStory,
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  args: { focusKeys: true },
  argTypes: {
    focusKeys: {
      name: "tiles carry data-focus-key",
      description:
        "With keys, memory finds a tile again after it re-renders. Without them, a re-render forgets it.",
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "useWaypointsEngineMemory on its own. Focus moves record what each area and each zone last held; the table reads it back live. Re-render the shelf to see focus keys at work, or press Delete on a tile to see the engine re-enter an area whose focused control vanished.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof EngineMemoryStory>;

export const Memory: Story = {};
