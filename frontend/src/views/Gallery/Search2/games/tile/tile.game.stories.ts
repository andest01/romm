import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, userEvent, within } from "storybook/test";
import { computed, ref } from "vue";
import { SEARCH2_FIXTURES_ROMS } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  SEARCH2_GAMES_GAME_FIXTURES_ARG_TYPES,
  SEARCH2_GAMES_GAME_FIXTURES_ARGS,
  SEARCH2_GAMES_GAME_FIXTURES_LONG_NAME,
  type Search2GamesGameFixturesArgs,
  search2GamesGameFixturesRom,
} from "@/views/Gallery/Search2/games/game/game.fixtures";
import { search2GamesDisplayItems } from "@/views/Gallery/Search2/games/games";
import { search2GamesDisplayFixturesTitle } from "@/views/Gallery/Search2/games/games.display.fixtures";
import Search2GamesTileGame from "./tile.game.vue";

const meta: Meta<Search2GamesGameFixturesArgs> = {
  title: "Search2/games/tile/tile.game",
  args: SEARCH2_GAMES_GAME_FIXTURES_ARGS,
  argTypes: SEARCH2_GAMES_GAME_FIXTURES_ARG_TYPES,
  render: (args) => ({
    components: { Search2GamesTileGame },
    setup: () => {
      const rom = computed(() => search2GamesGameFixturesRom(args));
      return { args, rom };
    },
    template: `
      <div style="max-width: 360px">
        <Search2GamesTileGame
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

export const InList: Story = {
  render: () => ({
    components: { Search2GamesTileGame },
    setup: () => {
      const activeRomId = ref<number | null>(null);
      const items = computed(() =>
        search2GamesDisplayItems({
          roms: SEARCH2_FIXTURES_ROMS.slice(0, 6),
          activeRomId: activeRomId.value,
          selectedRomIds: new Set(),
        }),
      );
      return { items, activeRomId };
    },
    template: `
      <ul style="list-style: none; margin: 0; padding: 0; max-width: 360px">
        <li v-for="item in items" :key="item.rom.id">
          <Search2GamesTileGame
            v-bind="item"
            :data-focus-key="item.rom.id"
            @open="activeRomId = $event"
          />
        </li>
      </ul>`,
  }),
  play: async ({ canvasElement }) => {
    const title = within(canvasElement).getByRole("button", {
      name: search2GamesDisplayFixturesTitle(SEARCH2_FIXTURES_ROMS[2]),
    });
    await userEvent.click(title);
    await expect(title).toHaveAttribute("aria-current", "true");
    await expect(canvasElement.querySelectorAll("[aria-current]")).toHaveLength(
      1,
    );
    const game = title.closest<HTMLElement>(".search2-games-game");
    if (!game) throw new Error("game did not render");
    await expect(getComputedStyle(game).boxShadow).not.toBe("none");
  },
};
