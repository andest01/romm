import { useEventListener } from "@vueuse/core";
import {
  computed,
  type ComputedRef,
  inject,
  provide,
  type Ref,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";
import type { ItemRange } from "@/lib/structural/RVirtualScroller";
import type { Search2ResultSet } from "@/views/Gallery/Search2/Search2.interface";
import {
  type Search2GamesSkipDriver,
  search2GamesHeadSkips,
} from "@/views/Gallery/Search2/games/games.container.head";
import type { Search2GamesContainerKeys } from "@/views/Gallery/Search2/games/games.container.keys";
import type { Search2GamesDisplayHandle } from "@/views/Gallery/Search2/games/games.handle";
import {
  type Search2GamesSectionLayout,
  search2GamesSectionLayout,
} from "@/views/Gallery/Search2/games/games.sections";
import {
  isSearch2GamesSkipButton,
  search2GamesSkipFrom,
  SEARCH2_GAMES_HEAD_SKIPS_KEY,
  SEARCH2_GAMES_SKIP_BUTTONS,
  SEARCH2_GAMES_SKIP_MOTION_OVERRIDE,
  SEARCH2_GAMES_SKIP_MOTIONS,
  type Search2GamesSkipButton,
  type Search2GamesSkipFrom,
  type Search2GamesSkipMotion,
  search2GamesSkipTarget,
} from "@/views/Gallery/Search2/games/games.skips";
import { waypointsEngineFocusIsFor } from "@/waypoints/engine/dom/dom";
import { WAYPOINTS_ROOT_ATTRIBUTE } from "@/waypoints/waypoints.matrix";

export interface Search2GamesContainerSectionsOptions {
  readonly results: () => Search2ResultSet | null;
  readonly romCount: () => number;
  readonly root: Readonly<Ref<HTMLElement | null>>;
  readonly display: Readonly<ShallowRef<Search2GamesDisplayHandle | null>>;
  readonly keys: Pick<Search2GamesContainerKeys, "select" | "onVisible">;
}

export interface Search2GamesContainerSections {
  readonly sectionLayout: ComputedRef<Search2GamesSectionLayout | undefined>;
  readonly visible: Readonly<ShallowRef<ItemRange>>;
  readonly keep: Readonly<ShallowRef<number | undefined>>;
  onVisible(range: ItemRange): void;
}

interface Search2GamesSkipContext extends Search2GamesContainerSectionsOptions {
  readonly sections: Search2GamesContainerSections;
  readonly heading: Readonly<ShallowRef<number | null>>;
  readonly setHeading: (section: number | null) => void;
  readonly setKeep: (item: number | undefined) => void;
  readonly override: Readonly<Ref<Search2GamesSkipMotion | null>> | null;
}

function focusIsInSearch(root: HTMLElement): boolean {
  return waypointsEngineFocusIsFor(
    root.closest<HTMLElement>(`[${WAYPOINTS_ROOT_ATTRIBUTE}]`) ?? root,
  );
}

function fromOf(
  context: Search2GamesSkipContext,
  layout: Search2GamesSectionLayout,
): Search2GamesSkipFrom {
  return search2GamesSkipFrom({
    layout,
    visible: context.sections.visible.value,
    perLine: context.display.value?.perLine() ?? 1,
    heading: context.heading.value,
  });
}

function go(
  context: Search2GamesSkipContext,
  target: number | null,
  motion: Search2GamesSkipMotion,
): void {
  const layout = context.sections.sectionLayout.value;
  const section = target === null ? undefined : layout?.sections[target];
  if (section === undefined) return;
  context.setHeading(section.index);
  context.setKeep(section.start);
  context.keys.select(section.first);
  context.display.value?.showSection(
    section.index,
    SEARCH2_GAMES_SKIP_MOTIONS[motion],
  );
}

function skip(
  context: Search2GamesSkipContext,
  layout: Search2GamesSectionLayout,
  button: Search2GamesSkipButton,
): void {
  const { back, motion } = SEARCH2_GAMES_SKIP_BUTTONS[button];
  go(
    context,
    search2GamesSkipTarget(fromOf(context, layout), back),
    context.override?.value ?? motion,
  );
}

function listenForBumpers(context: Search2GamesSkipContext): void {
  useEventListener(window, "gamepad:buttondown", (event) => {
    const layout = context.sections.sectionLayout.value;
    const root = context.root.value;
    if (!isSearch2GamesSkipButton(event.detail.name)) return;
    if (layout === undefined || root === null || !focusIsInSearch(root)) {
      return;
    }
    event.preventDefault();
    skip(context, layout, event.detail.name);
  });
}

function releaseOnInput(context: Search2GamesSkipContext): void {
  const release = () => context.setHeading(null);
  useEventListener(
    context.root,
    ["wheel", "touchstart", "pointerdown", "keydown"],
    release,
    { passive: true },
  );
  watch(context.sections.sectionLayout, release);
}

function sectionLayoutOf(
  options: Search2GamesContainerSectionsOptions,
): ComputedRef<Search2GamesSectionLayout | undefined> {
  return computed(() => {
    const layout = search2GamesSectionLayout(
      options.results()?.char_index,
      options.romCount(),
    );
    return layout.sections.length > 0 ? layout : undefined;
  });
}

function driverOf(context: Search2GamesSkipContext): Search2GamesSkipDriver {
  return {
    root: context.root,
    from: () => {
      const layout = context.sections.sectionLayout.value;
      return layout === undefined ? null : fromOf(context, layout);
    },
    labelOf: (section) =>
      context.sections.sectionLayout.value?.sections[section]?.label,
    go: (section, motion) => go(context, section, motion),
  };
}

function sectionsOf(
  options: Search2GamesContainerSectionsOptions,
  keep: Readonly<ShallowRef<number | undefined>>,
): Search2GamesContainerSections {
  const visible = shallowRef<ItemRange>({ first: 0, last: -1 });
  return {
    sectionLayout: sectionLayoutOf(options),
    visible,
    keep,
    onVisible: (range) => {
      visible.value = range;
      options.keys.onVisible(range);
    },
  };
}

export function useSearch2GamesContainerSections(
  options: Search2GamesContainerSectionsOptions,
): Search2GamesContainerSections {
  const keep = shallowRef<number | undefined>(undefined);
  const heading = shallowRef<number | null>(null);
  const context: Search2GamesSkipContext = {
    ...options,
    sections: sectionsOf(options, keep),
    heading,
    setHeading: (section) => {
      heading.value = section;
    },
    setKeep: (item) => {
      keep.value = item;
    },
    override: inject(SEARCH2_GAMES_SKIP_MOTION_OVERRIDE, null),
  };
  listenForBumpers(context);
  releaseOnInput(context);
  provide(
    SEARCH2_GAMES_HEAD_SKIPS_KEY,
    search2GamesHeadSkips(driverOf(context)),
  );
  return context.sections;
}
