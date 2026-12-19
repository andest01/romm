import { useEventListener } from "@vueuse/core";
import {
  computed,
  type ComputedRef,
  inject,
  type Ref,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";
import type { ItemRange } from "@/lib/structural/RVirtualScroller";
import type { Search2ResultSet } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2GamesContainerKeys } from "@/views/Gallery/Search2/games/games.container.keys";
import type { Search2GamesDisplayHandle } from "@/views/Gallery/Search2/games/games.handle";
import {
  type Search2GamesSectionLayout,
  search2GamesSectionAt,
  search2GamesSectionLayout,
} from "@/views/Gallery/Search2/games/games.sections";
import {
  isSearch2GamesSkipButton,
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

export interface Search2GamesContainerSkipView {
  readonly layout: Search2GamesSectionLayout;
  readonly visible: ItemRange;
  readonly perLine: number;
  readonly heading: number | null;
}

export function search2GamesContainerSkipFrom({
  layout,
  visible,
  perLine,
  heading,
}: Search2GamesContainerSkipView): Search2GamesSkipFrom {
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
  onVisible(range: ItemRange): void;
}

interface Search2GamesSkipContext extends Search2GamesContainerSectionsOptions {
  readonly sections: Search2GamesContainerSections;
  readonly heading: Readonly<ShallowRef<number | null>>;
  readonly setHeading: (section: number | null) => void;
  readonly override: Readonly<Ref<Search2GamesSkipMotion | null>> | null;
}

function focusIsInSearch(root: HTMLElement): boolean {
  return waypointsEngineFocusIsFor(
    root.closest<HTMLElement>(`[${WAYPOINTS_ROOT_ATTRIBUTE}]`) ?? root,
  );
}

function skip(
  context: Search2GamesSkipContext,
  layout: Search2GamesSectionLayout,
  button: Search2GamesSkipButton,
): void {
  const { back, motion } = SEARCH2_GAMES_SKIP_BUTTONS[button];
  const target = search2GamesSkipTarget(
    search2GamesContainerSkipFrom({
      layout,
      visible: context.sections.visible.value,
      perLine: context.display.value?.perLine() ?? 1,
      heading: context.heading.value,
    }),
    back,
  );
  const section = target === null ? undefined : layout.sections[target];
  if (target === null || section === undefined) return;
  context.setHeading(target);
  context.keys.select(section.first);
  context.display.value?.showSection(
    target,
    SEARCH2_GAMES_SKIP_MOTIONS[context.override?.value ?? motion],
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

export function useSearch2GamesContainerSections(
  options: Search2GamesContainerSectionsOptions,
): Search2GamesContainerSections {
  const visible = shallowRef<ItemRange>({ first: 0, last: -1 });
  const sections: Search2GamesContainerSections = {
    sectionLayout: sectionLayoutOf(options),
    visible,
    onVisible: (range) => {
      visible.value = range;
      options.keys.onVisible(range);
    },
  };
  const heading = shallowRef<number | null>(null);
  const context: Search2GamesSkipContext = {
    ...options,
    sections,
    heading,
    setHeading: (section) => {
      heading.value = section;
    },
    override: inject(SEARCH2_GAMES_SKIP_MOTION_OVERRIDE, null),
  };
  listenForBumpers(context);
  releaseOnInput(context);
  return sections;
}
