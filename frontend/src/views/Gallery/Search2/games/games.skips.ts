import type { InjectionKey, Ref } from "vue";
import type { PAD_BUTTON } from "@/composables/useGamepad";
import type { ScrollToIndexOptions } from "@/lib/structural/RVirtualScroller";

export type Search2GamesSkipMotion = "cut" | "approach" | "travel";

export const SEARCH2_GAMES_SKIP_MOTIONS: Readonly<
  Record<Search2GamesSkipMotion, Readonly<ScrollToIndexOptions>>
> = {
  cut: { block: "start", behavior: "instant" },
  approach: { block: "start", behavior: "smooth", jumpBeyond: 1 },
  travel: { block: "start", behavior: "smooth" },
};

export interface Search2GamesSkipBinding {
  readonly back: boolean;
  readonly motion: Search2GamesSkipMotion;
}

export const SEARCH2_GAMES_SKIP_BUTTONS = {
  lb: { back: true, motion: "approach" },
  rb: { back: false, motion: "approach" },
} as const satisfies Partial<
  Record<keyof typeof PAD_BUTTON, Search2GamesSkipBinding>
>;

export type Search2GamesSkipButton = keyof typeof SEARCH2_GAMES_SKIP_BUTTONS;

export const SEARCH2_GAMES_SKIP_MOTION_OVERRIDE: InjectionKey<
  Readonly<Ref<Search2GamesSkipMotion | null>>
> = Symbol("search2-games-skip-motion-override");

export function isSearch2GamesSkipButton(
  name: string | undefined,
): name is Search2GamesSkipButton {
  return name !== undefined && Object.hasOwn(SEARCH2_GAMES_SKIP_BUTTONS, name);
}

export interface Search2GamesSkipFrom {
  readonly section: number;
  readonly partway: boolean;
  readonly count: number;
}

function search2GamesSkipBack(section: number, partway: boolean): number {
  return partway ? section : section - 1;
}

export function search2GamesSkipTarget(
  { section, partway, count }: Search2GamesSkipFrom,
  back: boolean,
): number | null {
  const target = back ? search2GamesSkipBack(section, partway) : section + 1;
  return target >= 0 && target < count ? target : null;
}
