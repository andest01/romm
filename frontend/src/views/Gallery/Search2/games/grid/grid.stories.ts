import type { Meta, StoryObj } from "@storybook/vue3-vite";
import {
  SEARCH2_GAMES_DISPLAY_FIXTURES_ARG_TYPES,
  SEARCH2_GAMES_DISPLAY_FIXTURES_ARGS,
  SEARCH2_GAMES_DISPLAY_FIXTURES_LOADING_ARGS,
  type Search2GamesDisplayFixturesArgs,
  search2GamesDisplayFixturesLoadingPlay,
  search2GamesDisplayFixturesPlay,
  search2GamesDisplayFixturesRender,
} from "@/views/Gallery/Search2/games/games.display.fixtures";
import Search2GamesGrid from "./grid.vue";

const meta: Meta<Search2GamesDisplayFixturesArgs> = {
  title: "Search2/games/grid/grid",
  args: SEARCH2_GAMES_DISPLAY_FIXTURES_ARGS,
  argTypes: SEARCH2_GAMES_DISPLAY_FIXTURES_ARG_TYPES,
  render: search2GamesDisplayFixturesRender(Search2GamesGrid),
};

export default meta;
type Story = StoryObj<Search2GamesDisplayFixturesArgs>;

export const Default: Story = {
  play: search2GamesDisplayFixturesPlay,
};

export const Loading: Story = {
  args: SEARCH2_GAMES_DISPLAY_FIXTURES_LOADING_ARGS,
  play: search2GamesDisplayFixturesLoadingPlay(
    ".search2-games-grid-cell__pending",
  ),
};
