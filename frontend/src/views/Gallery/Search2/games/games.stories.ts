import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, within } from "storybook/test";
import { h, markRaw } from "vue";
import { SEARCH2_GAMES_DISPLAY_ORDER } from "./games";
import Search2Games from "./games.vue";

const label = (text: string) => markRaw(() => h("p", text));

const meta: Meta<typeof Search2Games> = {
  title: "Search2/games/test/games",
  component: Search2Games,
  args: {
    display: "grid",
    displays: {
      grid: label("Grid display"),
      table: label("Table display"),
    },
    fallback: label("No component for this display"),
  },
  argTypes: {
    display: {
      control: "inline-radio",
      options: [...SEARCH2_GAMES_DISPLAY_ORDER],
    },
    displays: { control: false },
    fallback: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Search2Games>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const games = canvasElement.querySelector(".search2-games");
    await expect(games).not.toBeNull();
    await expect(within(canvasElement).getByRole("paragraph")).toBeVisible();
  },
};
