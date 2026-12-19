import { nextTick, type Ref } from "vue";
import { focusFromInput } from "@/utils/autofocus";
import type { Search2GamesSection } from "@/views/Gallery/Search2/games/games.sections";
import {
  SEARCH2_GAMES_HEAD_SKIPS,
  type Search2GamesHeadSkip,
  type Search2GamesHeadSkips,
  type Search2GamesSkipFrom,
  type Search2GamesSkipMotion,
  search2GamesSkipLabel,
  search2GamesSkipTarget,
} from "@/views/Gallery/Search2/games/games.skips";

export interface Search2GamesSkipDriver {
  readonly root: Readonly<Ref<HTMLElement | null>>;
  readonly from: () => Search2GamesSkipFrom | null;
  readonly labelOf: (section: number) => string | undefined;
  readonly go: (section: number, motion: Search2GamesSkipMotion) => void;
}

export interface Search2GamesHeadButton {
  readonly key: string;
  readonly icon: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly press: () => void;
}

export function search2GamesHeadButtons(
  skips: Search2GamesHeadSkips | null,
  section: Search2GamesSection | null,
): readonly Search2GamesHeadButton[] {
  if (skips === null || section === null) return [];
  return SEARCH2_GAMES_HEAD_SKIPS.map((skip) => ({
    key: skip.key,
    icon: skip.icon,
    label: skips.labelOf(section.index, skip),
    disabled: !skips.canSkip(section.index, skip),
    press: () => skips.skip(section.index, skip),
  }));
}

export function search2GamesHeadSkipFrom(
  current: Search2GamesSkipFrom,
  section: number,
): Search2GamesSkipFrom {
  return current.section === section
    ? current
    : { section, partway: false, count: current.count };
}

async function focusHead(
  root: HTMLElement | null,
  section: number,
  key: string,
): Promise<void> {
  await nextTick();
  const head = root?.querySelector(`[data-section-index="${section}"]`);
  const button =
    head?.querySelector<HTMLButtonElement>(
      `[data-head-skip="${key}"]:not(:disabled)`,
    ) ??
    head?.querySelector<HTMLButtonElement>("[data-head-skip]:not(:disabled)");
  if (button) focusFromInput(button, { preventScroll: true });
}

export function search2GamesHeadSkips(
  driver: Search2GamesSkipDriver,
): Search2GamesHeadSkips {
  const fromFor = (section: number): Search2GamesSkipFrom => {
    const current = driver.from();
    return current === null
      ? { section, partway: false, count: 0 }
      : search2GamesHeadSkipFrom(current, section);
  };
  const targetOf = (section: number, skip: Search2GamesHeadSkip) =>
    search2GamesSkipTarget(fromFor(section), skip.back);
  return {
    canSkip: (section, skip) => targetOf(section, skip) !== null,
    labelOf: (section, skip) => {
      const target = targetOf(section, skip);
      const label = target === null ? undefined : driver.labelOf(target);
      return search2GamesSkipLabel(skip, fromFor(section), label);
    },
    skip: (section, skip) => {
      const target = targetOf(section, skip);
      if (target === null) return;
      driver.go(target, skip.motion);
      void focusHead(driver.root.value, target, skip.key);
    },
  };
}
