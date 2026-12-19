import type { InjectionKey, Ref } from "vue";
import type { PAD_BUTTON } from "@/composables/useGamepad";
import type {
  ItemRange,
  ScrollToIndexOptions,
} from "@/lib/structural/RVirtualScroller";
import {
  type Search2GamesSectionLayout,
  search2GamesSectionAt,
} from "@/views/Gallery/Search2/games/games.sections";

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

export interface Search2GamesHeadSkip extends Search2GamesSkipBinding {
  readonly key: string;
  readonly icon: string;
}

export const SEARCH2_GAMES_HEAD_SKIPS: readonly Search2GamesHeadSkip[] = [
  { key: "back-cut", back: true, motion: "cut", icon: "mdi-skip-previous" },
  {
    key: "back-approach",
    back: true,
    motion: "approach",
    icon: "mdi-skip-backward",
  },
  { key: "back-travel", back: true, motion: "travel", icon: "mdi-rewind" },
  {
    key: "ahead-travel",
    back: false,
    motion: "travel",
    icon: "mdi-fast-forward",
  },
  {
    key: "ahead-approach",
    back: false,
    motion: "approach",
    icon: "mdi-skip-forward",
  },
  { key: "ahead-cut", back: false, motion: "cut", icon: "mdi-skip-next" },
];

const SEARCH2_GAMES_SKIP_VERBS: Readonly<
  Record<Search2GamesSkipMotion, string>
> = { cut: "Cut", approach: "Approach", travel: "Travel" };

export interface Search2GamesHeadSkips {
  readonly canSkip: (section: number, skip: Search2GamesHeadSkip) => boolean;
  readonly labelOf: (section: number, skip: Search2GamesHeadSkip) => string;
  readonly skip: (section: number, skip: Search2GamesHeadSkip) => void;
}

export const SEARCH2_GAMES_HEAD_SKIPS_KEY: InjectionKey<Search2GamesHeadSkips> =
  Symbol("search2-games-head-skips");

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

export interface Search2GamesSkipView {
  readonly layout: Search2GamesSectionLayout;
  readonly visible: ItemRange;
  readonly perLine: number;
  readonly heading: number | null;
}

export function search2GamesSkipFrom({
  layout,
  visible,
  perLine,
  heading,
}: Search2GamesSkipView): Search2GamesSkipFrom {
  const count = layout.sections.length;
  if (heading !== null) return { section: heading, partway: false, count };
  if (visible.last < visible.first) {
    return { section: -1, partway: false, count };
  }
  const section = search2GamesSectionAt(layout, visible.first);
  const first = layout.sections[section]?.first;
  return {
    section,
    partway: first !== undefined && visible.first - first >= perLine,
    count,
  };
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

export function search2GamesSkipLabel(
  { back, motion }: Search2GamesSkipBinding,
  from: Search2GamesSkipFrom,
  label: string | undefined,
): string {
  const verb = SEARCH2_GAMES_SKIP_VERBS[motion];
  if (label === undefined) {
    return `${verb} to the ${back ? "previous" : "next"} section`;
  }
  if (back && from.partway) return `${verb} back to the start of ${label}`;
  return `${verb} ${back ? "back " : ""}to ${label}`;
}
