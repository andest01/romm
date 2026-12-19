import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, provide, watch } from "vue";
import { useSpatialNav } from "@/composables/useSpatialNav";
import storePlatforms from "@/stores/platforms";
import {
  SEARCH2_FIXTURES_PLATFORM_MODELS,
  search2FixturesSource,
} from "./Search2.fixtures";
import { search2FixturesCollectionsSource } from "./Search2.fixtures.collections";
import { useSearch2State } from "./Search2.state";
import Search2AdvancedSearchContainer from "./advanced-search/advanced-search.container.vue";
import Search2CollectionDetailsContainer from "./details/collection-details/collection-details.container.vue";
import Search2GameDetailsContainer from "./details/game-details/game-details.container.vue";
import Search2GamesContainer from "./games/games.container.vue";
import {
  SEARCH2_GAMES_SKIP_MOTION_OVERRIDE,
  type Search2GamesSkipMotion,
} from "./games/games.skips";
import Search2QueryContainer from "./query/query.container.vue";
import Search2Container from "./search2.container.vue";
import { useSearch2StateCollections } from "./state/state.collections";
import { useSearch2StateGames } from "./state/state.games";

interface Search2ContainerHarnessArgs {
  delayMs: number;
  count: number;
  sections: boolean;
  skipMotion: Search2GamesSkipMotion | "bindings";
}

const meta: Meta<Search2ContainerHarnessArgs> = {
  title: "Search2/search2.container/Container",
  args: { delayMs: 150, count: 10000, sections: false, skipMotion: "bindings" },
  argTypes: {
    delayMs: { control: { type: "range", min: 0, max: 2000 } },
    count: { control: { type: "range", min: 20, max: 100_000, step: 10 } },
    sections: {
      control: "boolean",
      description:
        "Sort the fixtures by name and send a first-letter `char_index`, the way the rom API groups a name sort.",
    },
    skipMotion: {
      control: "radio",
      options: ["bindings", "cut", "approach", "travel"],
      description:
        "How LB and RB move between sections. `bindings` uses each button's own motion from `SEARCH2_GAMES_SKIP_BUTTONS` in `games.skips.ts`.",
    },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real container and the real Search2 stores, fed by in-memory sources instead of the rom and collection APIs. The query bar, advanced search, games and both details views are the real containers.",
      },
    },
  },
  render: (args) => ({
    components: { Search2Container },
    setup() {
      useSpatialNav().install();
      const search2 = useSearch2State();
      const games = useSearch2StateGames();
      storePlatforms().set([...SEARCH2_FIXTURES_PLATFORM_MODELS]);
      games.setGamesDisplay("tile");
      games.setSource(
        search2FixturesSource(args.delayMs, args.count, {
          sections: args.sections,
        }),
      );
      useSearch2StateCollections().setSource(
        search2FixturesCollectionsSource(args.delayMs),
      );
      provide(
        SEARCH2_GAMES_SKIP_MOTION_OVERRIDE,
        computed(() =>
          args.skipMotion === "bindings" ? null : args.skipMotion,
        ),
      );
      watch(
        () => [args.delayMs, args.count, args.sections] as const,
        ([delayMs, count, sections]) => {
          games.setSource(search2FixturesSource(delayMs, count, { sections }));
          search2.query.setQueryText("");
          games.startSearch({});
        },
      );
      return {
        areas: {
          query: Search2QueryContainer,
          advancedSearch: Search2AdvancedSearchContainer,
          games: Search2GamesContainer,
          details: {
            gameDetails: Search2GameDetailsContainer,
            collectionDetails: Search2CollectionDetailsContainer,
          },
        },
      };
    },
    template: `
      <div style="height:100vh">
        <Search2Container v-bind="areas" />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<Search2ContainerHarnessArgs>;

export const Container: Story = {};

export const SlowSource: Story = {
  args: { delayMs: 1500 },
};

export const Sections: Story = {
  args: { sections: true, count: 25_000, delayMs: 150 },
  globals: { input: "live" },
  parameters: {
    docs: {
      description: {
        story: [
          "Games grouped into sections with sticky headers, and the controller's bumpers skipping between them. LB goes back and RB goes ahead, like the track buttons on a CD player: partway into a section, LB returns to its start, and at the start it goes to the section before.",
          "",
          "**The juice.** The rom API already sends `char_index`, each group's label and the position where it starts, for the whole result set. So the headers and every skip target are known before a single game loads. A skip is one `scrollToIndex` call to the target's header, and the key cursor and the active game move to that section's first game.",
          "",
          "**Three motions,** in `SEARCH2_GAMES_SKIP_MOTIONS` (`games/games.skips.ts`):",
          "",
          "- `cut` swaps the view in one frame.",
          "- `travel` scrolls through every row between, so the distance is real. It mounts every line it passes, which is the cost to watch at 25,000 games.",
          "- `approach` cuts to one screen short and scrolls the rest (`jumpBeyond: 1`). Going back, it lands inside the target section, so its header changes in the cut.",
          "",
          "Each bumper's motion lives in `SEARCH2_GAMES_SKIP_BUTTONS` in the same file. The `skipMotion` control overrides both, for trying them side by side.",
          "",
          "**Header skips.** Every header also carries all six skips (`SEARCH2_GAMES_HEAD_SKIPS`), from the outside in: cut, approach, travel back, then travel, approach, cut ahead. They skip from the header you press, and focus moves to the same button in the header they land on, so holding Enter walks down the sections. The `skipMotion` control does not touch them. Each button always uses its own motion.",
          "",
          "**Try it.** Press the header buttons with a mouse, or Tab to one and hold Enter. Compare the three motions going ahead and going back. With a controller (the Input toolbar is set to Live), click a game so focus is in Search, then press RB a few times, and LB after scrolling partway into a section. Switch `skipMotion` to change the bumpers. Raise `count` to 100,000 to make the sections long, and watch how travel feels. Bumpers do nothing while focus is outside Search, and in the app they claim the press so AppNav does not change page.",
        ].join("\n"),
      },
    },
  },
};
