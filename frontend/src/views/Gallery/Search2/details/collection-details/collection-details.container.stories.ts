import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS } from "@/views/Gallery/Search2/details/collection-details/collection-details.a11y";
import Story from "./collection-details.container.story.vue";

const meta: Meta<typeof Story> = {
  title: "Search2/details/collection-details/collection-details.container",
  component: Story,
  args: { delayMs: 150, collection: "regular:3", activeRomId: 3, selected: 0 },
  argTypes: {
    delayMs: {
      description: "Fixture collection source delay, in ms",
      control: { type: "range", min: 0, max: 2000 },
    },
    collection: {
      description: "Target collection: one of yours, a smart one, or none",
      control: { type: "select" },
      options: ["none", "regular:1", "regular:3", "regular:4", "smart:11"],
    },
    activeRomId: {
      description:
        "Active fixture game, used when nothing is selected. 0 means none",
      control: { type: "range", min: 0, max: 72 },
    },
    selected: {
      description:
        "Selects fixture games 1 to n; they win over the active game",
      control: { type: "range", min: 0, max: 8 },
    },
  },
  parameters: {
    ...SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS,
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real collection details container over an in-memory collection source, at the details panel's 360px width. Pick one target collection: for yours, the CollectionPickerRow adds and saves the selected games in one click, and its games list removes the ticked ones. A smart collection shows its filters read-only.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Story>;

export const Container: Story = {};
