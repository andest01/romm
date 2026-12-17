import type { Meta, StoryObj } from "@storybook/vue3-vite";
import Story from "./game-details.container.story.vue";

const meta: Meta<typeof Story> = {
  title: "Search2/details/game-details/game-details.container",
  component: Story,
  args: { romId: 1 },
  argTypes: {
    romId: {
      description:
        "Active fixture game. 0 shows the empty state; every third game has no summary, every other one has HowLongToBeat times",
      control: { type: "range", min: 0, max: 72 },
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real game details container over the fixture source, at the details panel's 360px width. It reuses InfoGrid, PlatformIcon, PlayerCountBadge and HLTBStrip from the game page, and the Search2 cover.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Story>;

export const Container: Story = {};
