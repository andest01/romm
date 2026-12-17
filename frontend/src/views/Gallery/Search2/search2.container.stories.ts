import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, defineComponent, markRaw, watch } from "vue";
import { useSpatialNav } from "@/composables/useSpatialNav";
import { RButton, RTextField } from "@/lib";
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
import Search2Container from "./search2.container.vue";
import { useSearch2StateCollections } from "./state/state.collections";
import { useSearch2StateGames } from "./state/state.games";

const HarnessQuery = markRaw(
  defineComponent({
    name: "HarnessQuery",
    components: { RButton, RTextField },
    setup() {
      const search2 = useSearch2State();
      const queryText = computed({
        get: () => search2.query.queryText,
        set: (text: string) => search2.query.setQueryText(text),
      });
      return { search2, queryText };
    },
    template: `
      <div class="harness-query">
        <RTextField v-model="queryText" label="Search games" type="search" hide-details />
        <RButton
          prepend-icon="mdi-filter-variant"
          variant="text"
          :active="search2.advancedSearch.advancedSearchStatus === 'revealed'"
          @click="search2.advancedSearch.setAdvancedSearchChoice(search2.advancedSearch.advancedSearchStatus === 'revealed' ? 'hidden' : 'revealed')"
        >Filters</RButton>
        <div role="group" aria-label="Games display" class="harness-query__displays">
          <RButton
            prepend-icon="mdi-view-agenda-outline"
            variant="text"
            :active="search2.games.gamesDisplay === 'tile'"
            @click="search2.games.setGamesDisplay('tile')"
          >Small</RButton>
          <RButton
            prepend-icon="mdi-view-grid-outline"
            variant="text"
            :active="search2.games.gamesDisplay === 'grid'"
            @click="search2.games.setGamesDisplay('grid')"
          >Large</RButton>
        </div>
        <span class="harness-query__count" aria-live="polite">
          <template v-if="search2.summary.gamesLoadingState === 'success'">{{ search2.summary.total }} games</template>
          <template v-else-if="search2.summary.gamesLoadingState === 'error'">Search failed</template>
          <template v-else>Searching</template>
        </span>
        <RButton
          prepend-icon="mdi-information-outline"
          variant="text"
          :active="search2.details.detailsStatus === 'revealed'"
          @click="search2.details.setDetailsStatus(search2.details.detailsStatus === 'revealed' ? 'hidden' : 'revealed')"
        >Details</RButton>
      </div>
    `,
  }),
);

const HARNESS_STYLES = `
  .harness-query { display: flex; align-items: center; gap: var(--r-space-2); padding: var(--r-space-2) var(--r-row-pad); }
  .harness-query > :first-child { flex: 1; min-width: 0; }
  .harness-query__displays { display: flex; gap: var(--r-space-1); }
  .harness-query__count { color: var(--r-color-fg-secondary); white-space: nowrap; }
`;

interface Search2ContainerHarnessArgs {
  delayMs: number;
  count: number;
}

const meta: Meta<Search2ContainerHarnessArgs> = {
  title: "Search2/search2.container/Container",
  args: { delayMs: 150, count: 1000 },
  argTypes: {
    delayMs: { control: { type: "range", min: 0, max: 2000 } },
    count: { control: { type: "range", min: 20, max: 1000, step: 10 } },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real container and the real Search2 stores, fed by in-memory sources instead of the rom and collection APIs. The query bar is still a placeholder; advanced search, games and both details views are the real containers.",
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
      games.setSource(search2FixturesSource(args.delayMs, args.count));
      useSearch2StateCollections().setSource(
        search2FixturesCollectionsSource(args.delayMs),
      );
      watch(
        () => [args.delayMs, args.count] as const,
        ([delayMs, count]) => {
          games.setSource(search2FixturesSource(delayMs, count));
          search2.query.setQueryText("");
          games.startSearch({});
        },
      );
      return {
        areas: {
          query: HarnessQuery,
          advancedSearch: Search2AdvancedSearchContainer,
          games: Search2GamesContainer,
          details: {
            gameDetails: Search2GameDetailsContainer,
            collectionDetails: Search2CollectionDetailsContainer,
          },
        },
        styles: HARNESS_STYLES,
      };
    },
    template: `
      <div style="height:100vh">
        <component is="style">{{ styles }}</component>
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
