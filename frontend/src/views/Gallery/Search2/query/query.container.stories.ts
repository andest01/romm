import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { SEARCH2_GAMES_DISPLAY_ORDER } from "@/views/Gallery/Search2/games/games";
import Story from "./query.container.story.vue";

const meta: Meta<typeof Story> = {
  title: "Search2/query/query.container",
  component: Story,
  args: { delayMs: 150, count: 1000, gamesDisplay: "tile" },
  argTypes: {
    delayMs: {
      description: "Fixture source delay, in ms",
      control: { type: "range", min: 0, max: 2000 },
    },
    count: {
      description: "Fixture games to search",
      control: { type: "range", min: 20, max: 1000, step: 10 },
    },
    gamesDisplay: {
      description: "Games display held in the store",
      control: { type: "select" },
      options: [...SEARCH2_GAMES_DISPLAY_ORDER],
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real query container over the fixture source: the search field, the filter disc with its active-count badge, the result count and the games display toggle, all bound to the Search2 store. The list under it reads the store back.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Story>;

export const Container: Story = {};
