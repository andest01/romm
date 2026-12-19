import type { ArgTypes, StoryObj } from "@storybook/vue3-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  type Component,
  type ComputedRef,
  computed,
  markRaw,
  type Ref,
  ref,
} from "vue";
import { SEARCH2_FIXTURES_ROMS } from "@/views/Gallery/Search2/Search2.fixtures";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import { search2GamesContainerPositions } from "@/views/Gallery/Search2/games/games.container";

export interface Search2GamesDisplayFixturesArgs {
  count: number;
  selectedCount: number;
  pendingCount: number;
  onOpen: (id: Search2RomModel["id"]) => void;
}

export const SEARCH2_GAMES_DISPLAY_FIXTURES_ARGS: Search2GamesDisplayFixturesArgs =
  {
    count: 12,
    selectedCount: 0,
    pendingCount: 0,
    onOpen: fn(),
  };

export const SEARCH2_GAMES_DISPLAY_FIXTURES_ARG_TYPES: Partial<
  ArgTypes<Search2GamesDisplayFixturesArgs>
> = {
  count: {
    control: { type: "range", min: 0, max: 200, step: 1 },
    description: "How many games the display shows.",
  },
  selectedCount: {
    control: { type: "range", min: 0, max: 20, step: 1 },
    description: "How many of the first games are selected.",
  },
  pendingCount: {
    control: { type: "range", min: 0, max: 200, step: 1 },
    description: "How many of the last games have not loaded yet.",
  },
};

export interface Search2GamesDisplayFixtures {
  positions: ComputedRef<number[]>;
  romAt: (position: number) => Search2RomModel | null;
  selectedRomIds: ComputedRef<Set<Search2RomModel["id"]>>;
  activeRomId: Ref<Search2RomModel["id"] | null>;
  open: (id: Search2RomModel["id"]) => void;
}

export function search2GamesDisplayFixturesTitle(
  rom: Search2RomModel | undefined,
): string {
  const name = rom?.name ?? "";
  if (name === "") throw new Error("fixtures changed");
  return name;
}

export function useSearch2GamesDisplayFixtures(
  args: Search2GamesDisplayFixturesArgs,
): Search2GamesDisplayFixtures {
  const roms = computed(() => SEARCH2_FIXTURES_ROMS.slice(0, args.count));
  const positions = computed(() =>
    search2GamesContainerPositions(roms.value.length),
  );
  const romAt = (position: number) =>
    position < roms.value.length - args.pendingCount
      ? (roms.value[position] ?? null)
      : null;
  const selectedRomIds = computed(
    () => new Set(roms.value.slice(0, args.selectedCount).map((rom) => rom.id)),
  );
  const activeRomId = ref<Search2RomModel["id"] | null>(null);
  const open = (id: Search2RomModel["id"]) => {
    activeRomId.value = id;
    args.onOpen(id);
  };
  return { positions, romAt, selectedRomIds, activeRomId, open };
}

export function search2GamesDisplayFixturesRender(
  display: Component,
): NonNullable<StoryObj<Search2GamesDisplayFixturesArgs>["render"]> {
  const shown = markRaw(display);
  return (args) => ({
    components: { shown },
    setup: () => useSearch2GamesDisplayFixtures(args),
    template: `
      <div style="display: grid; height: 480px">
        <shown
          :positions="positions"
          :rom-at="romAt"
          :active-rom-id="activeRomId"
          :selected-rom-ids="selectedRomIds"
          :key-position="null"
          @open="open"
        />
      </div>`,
  });
}

export const SEARCH2_GAMES_DISPLAY_FIXTURES_LOADING_ARGS: Partial<Search2GamesDisplayFixturesArgs> =
  { count: 12, pendingCount: 4 };

export function search2GamesDisplayFixturesLoadingPlay(
  pendingSelector: string,
): NonNullable<StoryObj<Search2GamesDisplayFixturesArgs>["play"]> {
  return async ({ args, canvasElement }) => {
    const loaded = canvasElement.querySelectorAll(".search2-games-game");
    const pending = canvasElement.querySelectorAll(pendingSelector);
    await expect(loaded).toHaveLength(args.count - args.pendingCount);
    await expect(pending).toHaveLength(args.pendingCount);
  };
}

export const search2GamesDisplayFixturesPlay: NonNullable<
  StoryObj<Search2GamesDisplayFixturesArgs>["play"]
> = async ({ args, canvasElement }) => {
  const fifth = SEARCH2_FIXTURES_ROMS[4];
  const title = within(canvasElement).getByRole("button", {
    name: search2GamesDisplayFixturesTitle(fifth),
  });
  await userEvent.click(title);
  await expect(args.onOpen).toHaveBeenCalledWith(fifth?.id);
  await expect(title).toHaveAttribute("aria-current", "true");
  await expect(canvasElement.querySelectorAll("[aria-current]")).toHaveLength(
    1,
  );
  const game = title.closest<HTMLElement>(".search2-games-game");
  if (!game) throw new Error("game did not render");
  await expect(getComputedStyle(game).boxShadow).not.toBe("none");
};
