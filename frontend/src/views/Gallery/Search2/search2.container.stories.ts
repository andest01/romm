import type { Meta, StoryObj } from "@storybook/vue3-vite";
import {
  computed,
  defineComponent,
  markRaw,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from "vue";
import { useGridNav } from "@/composables/useGridNav";
import { useSpatialNav } from "@/composables/useSpatialNav";
import { RButton, RCheckbox, REmptyState, RTextField } from "@/lib";
import { search2FixturesSource } from "./Search2.fixtures";
import { useSearch2State } from "./Search2.state";
import Search2Games from "./games/games.vue";
import Search2Container from "./search2.container.vue";
import { useSearch2StateGames } from "./state/state.games";

const HARNESS_REGIONS = ["USA", "Europe", "Japan"] as const;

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

const HarnessAdvancedSearch = markRaw(
  defineComponent({
    name: "HarnessAdvancedSearch",
    components: { RButton, RCheckbox },
    setup() {
      const search2 = useSearch2State();
      const regions = computed(
        () =>
          search2.advancedSearch.advancedSearchDraftParams.selectedRegions ??
          [],
      );
      const toggleRegion = (region: string) => {
        const next = regions.value.includes(region)
          ? regions.value.filter((r) => r !== region)
          : [...regions.value, region];
        search2.advancedSearch.setAdvancedSearchDraftParams({
          ...search2.advancedSearch.advancedSearchDraftParams,
          selectedRegions: next.length > 0 ? next : null,
        });
      };
      const clear = () =>
        search2.advancedSearch.setAdvancedSearchDraftParams({});
      return { regions, toggleRegion, clear, all: HARNESS_REGIONS };
    },
    template: `
      <div class="harness-filters">
        <fieldset class="harness-filters__group">
          <legend>Regions</legend>
          <RCheckbox
            v-for="region in all"
            :key="region"
            :label="region"
            :model-value="regions.includes(region)"
            hide-details
            @update:model-value="toggleRegion(region)"
          />
        </fieldset>
        <RButton variant="text" :disabled="regions.length === 0" @click="clear">Clear filters</RButton>
      </div>
    `,
  }),
);

const HarnessGrid = markRaw(
  defineComponent({
    name: "HarnessGrid",
    components: { REmptyState },
    setup() {
      const search2 = useSearch2State();
      const grid = useTemplateRef<HTMLElement>("grid");
      useGridNav(grid, {
        cellSelector: ".harness-tile",
        roving: true,
        autofocus: false,
      });
      const total = computed(() => search2.summary.total ?? 0);
      const positions = computed(() =>
        Array.from({ length: total.value }, (_, i) => i),
      );
      const seen = new Set<number>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const position = Number(
              (entry.target as HTMLElement).dataset.position,
            );
            if (entry.isIntersecting) seen.add(position);
            else seen.delete(position);
          }
          search2.games.requestWindows(seen);
        },
        { rootMargin: "400px 0px" },
      );
      const observeTiles = () => {
        observer.disconnect();
        seen.clear();
        grid.value
          ?.querySelectorAll(".harness-tile")
          .forEach((tile) => observer.observe(tile));
      };
      onMounted(observeTiles);
      watch(positions, () => requestAnimationFrame(observeTiles));
      onBeforeUnmount(() => observer.disconnect());
      return { search2, positions };
    },
    template: `
      <div ref="grid" class="harness-grid">
        <button
          v-for="position in positions"
          :key="search2.games.results?.rom_id_index[position] ?? position"
          type="button"
          class="harness-tile"
          :data-position="position"
          :data-focus-key="'rom-' + (search2.games.results?.rom_id_index[position] ?? position)"
          :aria-busy="search2.games.romAt(position) === null"
          @click="search2.games.romAt(position) && search2.openGame(search2.games.romAt(position).id)"
        >
          <span class="harness-tile__cover" aria-hidden="true" />
          <span class="harness-tile__name">{{ search2.games.romAt(position)?.name ?? "Loading" }}</span>
          <span class="harness-tile__platform">{{ search2.games.romAt(position)?.platform_display_name }}</span>
        </button>
        <REmptyState
          v-if="search2.summary.gamesLoadingState === 'success' && positions.length === 0"
          icon="mdi-magnify"
          title="No games match"
        />
      </div>
    `,
  }),
);

const HarnessGames = markRaw(
  defineComponent({
    name: "HarnessGames",
    components: { Search2Games },
    setup() {
      const search2 = useSearch2State();
      return { search2, displays: { grid: HarnessGrid } };
    },
    template: `<Search2Games :display="search2.games.gamesDisplay" :displays="displays" class="harness-games" />`,
  }),
);

const HarnessGameDetails = markRaw(
  defineComponent({
    name: "HarnessGameDetails",
    components: { RButton },
    setup() {
      const search2 = useSearch2State();
      const addToCollection = () => {
        const rom = search2.games.activeRom;
        if (!rom) return;
        search2.games.setSelected(rom.id, true);
        search2.details.selectDetail("collectionDetails");
      };
      return { search2, addToCollection };
    },
    template: `
      <article class="harness-details" aria-label="Game details">
        <template v-if="search2.games.activeRom">
          <h2 class="harness-details__title">{{ search2.games.activeRom.name }}</h2>
          <dl class="harness-details__facts">
            <dt>Platform</dt><dd>{{ search2.games.activeRom.platform_display_name }}</dd>
            <dt>Regions</dt><dd>{{ search2.games.activeRom.regions?.join(", ") }}</dd>
          </dl>
          <div class="harness-details__actions">
            <RButton prepend-icon="mdi-play">Play</RButton>
            <RButton variant="text" prepend-icon="mdi-bookmark-plus-outline" @click="addToCollection">Add to collection</RButton>
          </div>
        </template>
        <p v-else>Pick a game to see its details.</p>
      </article>
    `,
  }),
);

const HarnessCollectionDetails = markRaw(
  defineComponent({
    name: "HarnessCollectionDetails",
    components: { RButton },
    setup() {
      const search2 = useSearch2State();
      return { search2 };
    },
    template: `
      <article class="harness-details" aria-label="Collection details">
        <h2 class="harness-details__title">{{ search2.games.selectedRomIds.size }} selected</h2>
        <div class="harness-details__actions">
          <RButton variant="text" prepend-icon="mdi-arrow-left" @click="search2.details.selectDetail('gameDetails')">Back to game</RButton>
          <RButton @click="search2.details.setDetailsStatus('hidden')">Done</RButton>
        </div>
      </article>
    `,
  }),
);

const HARNESS_STYLES = `
  .harness-query { display: flex; align-items: center; gap: var(--r-space-2); padding: var(--r-space-2) var(--r-row-pad); }
  .harness-query > :first-child { flex: 1; min-width: 0; }
  .harness-query__count { color: var(--r-color-fg-secondary); white-space: nowrap; }
  .harness-filters { display: grid; align-content: start; gap: var(--r-space-3); padding: var(--r-space-3); }
  .harness-filters__group { display: grid; gap: var(--r-space-1); margin: 0; padding: 0; border: 0; }
  .harness-filters__group legend { padding: 0; margin-block-end: var(--r-space-2); font-weight: 600; }
  .harness-games { overflow-y: auto; overscroll-behavior: contain; }
  .harness-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--r-space-3); padding: var(--r-space-3) var(--r-row-pad); }
  .harness-tile { display: grid; gap: var(--r-space-1); padding: var(--r-space-2); text-align: start; color: var(--r-color-fg); background: var(--r-color-surface); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-md); cursor: pointer; }
  .harness-tile[aria-busy="true"] { color: var(--r-color-fg-secondary); }
  .harness-tile__cover { aspect-ratio: 3 / 4; border-radius: var(--r-radius-sm); background: color-mix(in srgb, var(--r-color-brand-primary) 30%, var(--r-color-bg)); }
  .harness-tile__name { font-weight: 600; }
  .harness-tile__platform { color: var(--r-color-fg-secondary); font-size: 0.85em; }
  .harness-details { display: grid; align-content: start; gap: var(--r-space-3); padding: var(--r-space-4); color: var(--r-color-fg); }
  .harness-details__title { margin: 0; font-size: 1.25rem; }
  .harness-details__facts { display: grid; grid-template-columns: auto 1fr; gap: var(--r-space-1) var(--r-space-3); margin: 0; }
  .harness-details__facts dt { color: var(--r-color-fg-secondary); }
  .harness-details__facts dd { margin: 0; }
  .harness-details__actions { display: flex; flex-wrap: wrap; gap: var(--r-space-2); }
`;

interface Search2ContainerHarnessArgs {
  delayMs: number;
}

const meta: Meta<Search2ContainerHarnessArgs> = {
  title: "Search2/search2.container/Container",
  args: { delayMs: 150 },
  argTypes: { delayMs: { control: { type: "range", min: 0, max: 2000 } } },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The real container and the real Search2 stores, fed by an in-memory source instead of the rom API. The areas are placeholders that read the stores the way the real parts will.",
      },
    },
  },
  render: (args) => ({
    components: { Search2Container },
    setup() {
      useSpatialNav().install();
      const games = useSearch2StateGames();
      games.setSource(search2FixturesSource(args.delayMs));
      watch(
        () => args.delayMs,
        (delayMs) => games.setSource(search2FixturesSource(delayMs)),
      );
      return {
        areas: {
          query: HarnessQuery,
          advancedSearch: HarnessAdvancedSearch,
          games: HarnessGames,
          details: {
            gameDetails: HarnessGameDetails,
            collectionDetails: HarnessCollectionDetails,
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
