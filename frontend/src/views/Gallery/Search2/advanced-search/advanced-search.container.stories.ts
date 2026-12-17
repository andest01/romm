import type { Meta, StoryObj } from "@storybook/vue3-vite";
import Story from "./advanced-search.container.story.vue";

const meta: Meta<typeof Story> = {
  title: "Search2/advanced-search/advanced-search.container",
  component: Story,
  args: { delayMs: 150, count: 1000 },
  argTypes: {
    delayMs: {
      description: "Fixture source delay, in ms",
      control: { type: "range", min: 0, max: 2000 },
    },
    count: {
      description: "Fixture games to search",
      control: { type: "range", min: 20, max: 1000, step: 10 },
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real advanced search container over the fixture source: the shared FilterDrawer panel, bound to the Search2 draft params. Regions and platforms filter the fixture games; the other lists are empty because the fixtures carry no such metadata.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Story>;

export const Container: Story = {};
