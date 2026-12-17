import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, userEvent, within } from "storybook/test";
import { computed } from "vue";
import {
  SEARCH2_GAMES_GAME_FIXTURES_ARG_TYPES,
  SEARCH2_GAMES_GAME_FIXTURES_ARGS,
  SEARCH2_GAMES_GAME_FIXTURES_LONG_NAME,
  type Search2GamesGameFixturesArgs,
  search2GamesGameFixturesRom,
} from "@/views/Gallery/Search2/games/game/game.fixtures";
import { SEARCH2_GAMES_TABLE_TEMPLATE } from "./table";
import Search2GamesTableGame from "./table.game.vue";

const meta: Meta<Search2GamesGameFixturesArgs> = {
  title: "Search2/games/table/table.game",
  args: SEARCH2_GAMES_GAME_FIXTURES_ARGS,
  argTypes: SEARCH2_GAMES_GAME_FIXTURES_ARG_TYPES,
  render: (args) => ({
    components: { Search2GamesTableGame },
    setup: () => {
      const rom = computed(() => search2GamesGameFixturesRom(args));
      const columns = SEARCH2_GAMES_TABLE_TEMPLATE;
      return { args, rom, columns };
    },
    template: `
      <div
        role="table"
        :style="{ display: 'grid', gridTemplateColumns: columns, columnGap: 'var(--r-space-3)', maxWidth: '640px' }"
      >
        <Search2GamesTableGame
          :rom="rom"
          :current="args.current"
          :selected="args.selected"
          @open="args.onOpen"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<Search2GamesGameFixturesArgs>;

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Moss Knight" }),
    );
    await expect(args.onOpen).toHaveBeenCalledWith(1);
  },
};

export const LongTitle: Story = {
  args: { name: SEARCH2_GAMES_GAME_FIXTURES_LONG_NAME },
};
