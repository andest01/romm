import type { Meta, StoryObj } from "@storybook/vue3-vite";
import {
  computed,
  defineComponent,
  inject,
  markRaw,
  provide,
  reactive,
  useTemplateRef,
  watch,
  type ComputedRef,
  type InjectionKey,
} from "vue";
import { useGridNav } from "@/composables/useGridNav";
import { useSpatialNav } from "@/composables/useSpatialNav";
import { RButton, RCheckbox, REmptyState, RTextField } from "@/lib";
import {
  SEARCH2_FIXTURES_PLATFORMS,
  SEARCH2_FIXTURES_ROMS,
} from "./Search2.fixtures";
import type { Search2GamesState } from "./Search2.interface";
import type { Search2LayoutStatus } from "./Search2.layout";
import Search2Layout from "./Search2.layout.vue";
import type { Search2RomModel } from "./Search2.romModel";
import type { Search2DetailsView } from "./details/details";
import Search2Games from "./games/games.vue";

type Search2PlaygroundRomId = Search2RomModel["id"];

interface Search2PlaygroundState extends Pick<
  Search2GamesState<Search2RomModel>,
  "gamesDisplay" | "activeRomId" | "selectedRomIds"
> {
  roms: readonly Search2RomModel[];
  queryText: string;
  platforms: ReadonlySet<string>;
  advancedSearchStatus: Search2LayoutStatus;
  detailsStatus: Search2LayoutStatus;
  selectedDetail: Search2DetailsView;
}

interface Search2Playground {
  state: Search2PlaygroundState;
  visibleRoms: ComputedRef<readonly Search2RomModel[]>;
  activeRom: ComputedRef<Search2RomModel | null>;
  allPlatforms: readonly string[];
  openGame: (id: Search2PlaygroundRomId) => void;
  addActiveToCollection: () => void;
  togglePlatform: (platform: string) => void;
  clearPlatforms: () => void;
  toggle: (status: "advancedSearchStatus" | "detailsStatus") => void;
  close: (status: "advancedSearchStatus" | "detailsStatus") => void;
}

const SEARCH2_PLAYGROUND: InjectionKey<Search2Playground> =
  Symbol("search2Playground");

const PLAYGROUND_PLATFORMS = SEARCH2_FIXTURES_PLATFORMS;

const PLAYGROUND_ROMS = SEARCH2_FIXTURES_ROMS;

const COVER_TONES = [
  "--r-color-brand-primary",
  "--r-color-brand-secondary",
  "--r-color-brand-accent",
] as const;

const coverStyle = (id: Search2PlaygroundRomId) => ({
  background: `color-mix(in srgb, var(${COVER_TONES[id % COVER_TONES.length]}) 35%, var(--r-color-bg))`,
});

const romLabel = (rom: Search2RomModel) => rom.name ?? `Game ${rom.id}`;

function usePlayground(): Search2Playground {
  const playground = inject(SEARCH2_PLAYGROUND);
  if (!playground) throw new Error("the playground state is missing");
  return playground;
}

function createPlayground(
  initial: Pick<
    Search2PlaygroundState,
    "advancedSearchStatus" | "detailsStatus"
  >,
): Search2Playground {
  const state = reactive<Search2PlaygroundState>({
    roms: PLAYGROUND_ROMS,
    queryText: "",
    platforms: new Set(),
    gamesDisplay: "grid",
    activeRomId: null,
    selectedRomIds: new Set(),
    selectedDetail: "gameDetails",
    ...initial,
  });

  const visibleRoms = computed(() => {
    const text = state.queryText.trim().toLowerCase();
    return state.roms.filter(
      (rom) =>
        (text === "" || romLabel(rom).toLowerCase().includes(text)) &&
        (state.platforms.size === 0 ||
          state.platforms.has(rom.platform_display_name ?? "")),
    );
  });

  const activeRom = computed(
    () => state.roms.find((rom) => rom.id === state.activeRomId) ?? null,
  );

  return {
    state,
    visibleRoms,
    activeRom,
    allPlatforms: PLAYGROUND_PLATFORMS,
    openGame(id) {
      state.activeRomId = id;
      state.selectedDetail = "gameDetails";
      state.detailsStatus = "revealed";
    },
    addActiveToCollection() {
      if (state.activeRomId === null) return;
      state.selectedRomIds = new Set([
        ...state.selectedRomIds,
        state.activeRomId,
      ]);
      state.selectedDetail = "collectionDetails";
    },
    togglePlatform(platform) {
      const next = new Set(state.platforms);
      if (!next.delete(platform)) next.add(platform);
      state.platforms = next;
    },
    clearPlatforms() {
      state.platforms = new Set();
    },
    toggle(status) {
      state[status] = state[status] === "revealed" ? "hidden" : "revealed";
    },
    close(status) {
      state[status] = "hidden";
    },
  };
}

const PlaygroundQuery = markRaw(
  defineComponent({
    name: "PlaygroundQuery",
    components: { RButton, RTextField },
    setup() {
      const { state, visibleRoms, toggle } = usePlayground();
      return { state, visibleRoms, toggle };
    },
    template: `
      <div class="playground-query">
        <RTextField v-model="state.queryText" label="Search games" type="search" hide-details />
        <RButton
          prepend-icon="mdi-filter-variant"
          variant="text"
          :active="state.advancedSearchStatus === 'revealed'"
          @click="toggle('advancedSearchStatus')"
        >Filters</RButton>
        <span class="playground-query__count" aria-live="polite">{{ visibleRoms.length }} games</span>
        <RButton
          prepend-icon="mdi-information-outline"
          variant="text"
          :active="state.detailsStatus === 'revealed'"
          @click="toggle('detailsStatus')"
        >Details</RButton>
      </div>
    `,
  }),
);

const PlaygroundAdvancedSearch = markRaw(
  defineComponent({
    name: "PlaygroundAdvancedSearch",
    components: { RButton, RCheckbox },
    setup() {
      const { state, allPlatforms, togglePlatform, clearPlatforms } =
        usePlayground();
      return { state, allPlatforms, togglePlatform, clearPlatforms };
    },
    template: `
      <div class="playground-filters">
        <fieldset class="playground-filters__group">
          <legend>Platforms</legend>
          <RCheckbox
            v-for="platform in allPlatforms"
            :key="platform"
            :label="platform"
            :model-value="state.platforms.has(platform)"
            hide-details
            @update:model-value="togglePlatform(platform)"
          />
        </fieldset>
        <RButton variant="text" :disabled="state.platforms.size === 0" @click="clearPlatforms">Clear filters</RButton>
      </div>
    `,
  }),
);

const PlaygroundGrid = markRaw(
  defineComponent({
    name: "PlaygroundGrid",
    components: { REmptyState },
    setup() {
      const { visibleRoms, openGame } = usePlayground();
      const grid = useTemplateRef<HTMLElement>("grid");
      useGridNav(grid, {
        cellSelector: ".playground-tile",
        roving: true,
        autofocus: false,
      });
      return { visibleRoms, openGame, coverStyle, romLabel };
    },
    template: `
      <div ref="grid" class="playground-grid">
        <button
          v-for="rom in visibleRoms"
          :key="rom.id"
          type="button"
          class="playground-tile"
          :data-focus-key="'rom-' + rom.id"
          @click="openGame(rom.id)"
        >
          <span class="playground-tile__cover" :style="coverStyle(rom.id)" aria-hidden="true" />
          <span class="playground-tile__name">{{ romLabel(rom) }}</span>
          <span class="playground-tile__platform">{{ rom.platform_display_name }}</span>
        </button>
        <REmptyState v-if="visibleRoms.length === 0" icon="mdi-magnify" title="No games match" />
      </div>
    `,
  }),
);

const PlaygroundGames = markRaw(
  defineComponent({
    name: "PlaygroundGames",
    components: { Search2Games },
    setup() {
      const { state } = usePlayground();
      return { state, displays: { grid: PlaygroundGrid } };
    },
    template: `<Search2Games :display="state.gamesDisplay" :displays="displays" class="playground-games" />`,
  }),
);

const PlaygroundGameDetails = markRaw(
  defineComponent({
    name: "PlaygroundGameDetails",
    components: { RButton },
    setup() {
      const { activeRom, addActiveToCollection } = usePlayground();
      return { activeRom, addActiveToCollection, coverStyle, romLabel };
    },
    template: `
      <article class="playground-details" aria-label="Game details">
        <template v-if="activeRom">
          <span class="playground-details__cover" :style="coverStyle(activeRom.id)" aria-hidden="true" />
          <h2 class="playground-details__title">{{ romLabel(activeRom) }}</h2>
          <dl class="playground-details__facts">
            <dt>Platform</dt><dd>{{ activeRom.platform_display_name }}</dd>
            <dt>Regions</dt><dd>{{ activeRom.regions?.join(", ") }}</dd>
          </dl>
          <div class="playground-details__actions">
            <RButton prepend-icon="mdi-play">Play</RButton>
            <RButton variant="text" prepend-icon="mdi-bookmark-plus-outline" @click="addActiveToCollection">Add to collection</RButton>
          </div>
        </template>
        <p v-else>Pick a game to see its details.</p>
      </article>
    `,
  }),
);

const PlaygroundCollectionDetails = markRaw(
  defineComponent({
    name: "PlaygroundCollectionDetails",
    components: { RButton },
    setup() {
      const { state, close } = usePlayground();
      const selected = computed(() =>
        state.roms.filter((rom) => state.selectedRomIds.has(rom.id)),
      );
      const backToGame = () => {
        state.selectedDetail = "gameDetails";
      };
      return { selected, close, backToGame, romLabel };
    },
    template: `
      <article class="playground-details" aria-label="Collection details">
        <h2 class="playground-details__title">Adding to "Favorites"</h2>
        <ul class="playground-details__list">
          <li v-for="rom in selected" :key="rom.id">{{ romLabel(rom) }}</li>
        </ul>
        <div class="playground-details__actions">
          <RButton variant="text" prepend-icon="mdi-arrow-left" @click="backToGame">Back to game</RButton>
          <RButton @click="close('detailsStatus')">Done</RButton>
        </div>
      </article>
    `,
  }),
);

const PLAYGROUND_DETAILS = {
  gameDetails: PlaygroundGameDetails,
  collectionDetails: PlaygroundCollectionDetails,
};

const PLAYGROUND_STYLES = `
  .playground-query { display: flex; align-items: center; gap: var(--r-space-2); padding: var(--r-space-2) var(--r-row-pad); }
  .playground-query > :first-child { flex: 1; min-width: 0; }
  .playground-query__count { color: var(--r-color-fg-secondary); white-space: nowrap; }
  .playground-filters { display: grid; align-content: start; gap: var(--r-space-3); padding: var(--r-space-3); }
  .playground-filters__group { display: grid; gap: var(--r-space-1); margin: 0; padding: 0; border: 0; }
  .playground-filters__group legend { padding: 0; margin-block-end: var(--r-space-2); font-weight: 600; }
  .playground-games { overflow-y: auto; overscroll-behavior: contain; }
  .playground-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--r-space-3); padding: var(--r-space-3) var(--r-row-pad); }
  .playground-tile { display: grid; gap: var(--r-space-1); padding: var(--r-space-2); text-align: start; color: var(--r-color-fg); background: var(--r-color-surface); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-md); cursor: pointer; }
  .playground-tile__cover { aspect-ratio: 3 / 4; border-radius: var(--r-radius-sm); }
  .playground-tile__name { font-weight: 600; }
  .playground-tile__platform { color: var(--r-color-fg-secondary); font-size: 0.85em; }
  .playground-details { display: grid; align-content: start; gap: var(--r-space-3); padding: var(--r-space-4); color: var(--r-color-fg); }
  .playground-details__cover { width: 50%; aspect-ratio: 3 / 4; border-radius: var(--r-radius-md); }
  .playground-details__title { margin: 0; font-size: 1.25rem; }
  .playground-details__facts { display: grid; grid-template-columns: auto 1fr; gap: var(--r-space-1) var(--r-space-3); margin: 0; }
  .playground-details__facts dt { color: var(--r-color-fg-secondary); }
  .playground-details__facts dd { margin: 0; }
  .playground-details__list { margin: 0; padding-inline-start: 1.2em; }
  .playground-details__actions { display: flex; flex-wrap: wrap; gap: var(--r-space-2); }
`;

interface Search2PlaygroundArgs {
  advancedSearchStatus: Search2LayoutStatus;
  detailsStatus: Search2LayoutStatus;
}

const meta: Meta<Search2PlaygroundArgs> = {
  title: "Search2/Search2.layout/Playground",
  args: { advancedSearchStatus: "hidden", detailsStatus: "hidden" },
  argTypes: {
    advancedSearchStatus: {
      control: "inline-radio",
      options: ["revealed", "hidden"],
    },
    detailsStatus: { control: "inline-radio", options: ["revealed", "hidden"] },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The layout with placeholder areas over Search2RomModel fixtures. Each area reads one shared state, the way the containers will read the store, so a placeholder swaps for the real component without touching the others.",
      },
    },
  },
  render: (args) => ({
    components: { Search2Layout },
    setup() {
      useSpatialNav().install();
      const playground = createPlayground(args);
      provide(SEARCH2_PLAYGROUND, playground);
      watch(
        () => args.advancedSearchStatus,
        (status) => {
          playground.state.advancedSearchStatus = status;
        },
      );
      watch(
        () => args.detailsStatus,
        (status) => {
          playground.state.detailsStatus = status;
        },
      );
      return {
        state: playground.state,
        toggle: playground.toggle,
        close: playground.close,
        areas: {
          query: PlaygroundQuery,
          advancedSearch: PlaygroundAdvancedSearch,
          games: PlaygroundGames,
          details: PLAYGROUND_DETAILS,
        },
        styles: PLAYGROUND_STYLES,
      };
    },
    template: `
      <div style="height:100vh">
        <component is="style">{{ styles }}</component>
        <Search2Layout
          v-bind="areas"
          :selected-detail="state.selectedDetail"
          :advanced-search-status="state.advancedSearchStatus"
          :details-status="state.detailsStatus"
          :query-text="state.queryText"
          @clear-query="state.queryText = ''"
          @toggle-advanced-search="toggle('advancedSearchStatus')"
          @toggle-details="toggle('detailsStatus')"
          @close-advanced-search="close('advancedSearchStatus')"
          @close-details="close('detailsStatus')"
        />
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<Search2PlaygroundArgs>;

export const Playground: Story = {};

export const BothPanelsOpen: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
};
