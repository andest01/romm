import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, within } from "storybook/test";
import {
  SEARCH2_GAMES_DISPLAY_FIXTURES_ARG_TYPES,
  SEARCH2_GAMES_DISPLAY_FIXTURES_ARGS,
  SEARCH2_GAMES_DISPLAY_FIXTURES_LOADING_ARGS,
  type Search2GamesDisplayFixturesArgs,
  search2GamesDisplayFixturesLoadingPlay,
  search2GamesDisplayFixturesPlay,
  search2GamesDisplayFixturesRender,
} from "@/views/Gallery/Search2/games/games.display.fixtures";
import Search2GamesTable from "./table.vue";

const meta: Meta<Search2GamesDisplayFixturesArgs> = {
  title: "Search2/games/table/table",
  args: SEARCH2_GAMES_DISPLAY_FIXTURES_ARGS,
  argTypes: SEARCH2_GAMES_DISPLAY_FIXTURES_ARG_TYPES,
  render: search2GamesDisplayFixturesRender(Search2GamesTable),
};

export default meta;
type Story = StoryObj<Search2GamesDisplayFixturesArgs>;

export const Default: Story = {
  play: async (context) => {
    await expect(
      within(context.canvasElement)
        .getAllByRole("columnheader")
        .map((header) => header.textContent.trim()),
    ).toEqual(["Cover", "Title", "Platform"]);
    await search2GamesDisplayFixturesPlay(context);
  },
};

export const Loading: Story = {
  args: SEARCH2_GAMES_DISPLAY_FIXTURES_LOADING_ARGS,
  play: search2GamesDisplayFixturesLoadingPlay(
    ".search2-games-table-row__pending",
  ),
};
