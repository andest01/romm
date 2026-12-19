import {
  computed,
  type ComputedRef,
  readonly,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";
import type { ItemRange } from "@/lib/structural/RVirtualScroller";
import type {
  Search2Position,
  Search2ResultSet,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2GamesDisplayHandle } from "@/views/Gallery/Search2/games/games.handle";
import {
  isSearch2GamesKey,
  type Search2GamesKey,
  type Search2GamesMove,
  search2GamesAim,
  search2GamesMove,
} from "@/views/Gallery/Search2/games/games.keys";
import {
  type Search2GamesListAttrs,
  search2GamesLeaveList,
  search2GamesListAttrs,
  search2GamesListOf,
  search2GamesRefocusList,
} from "@/views/Gallery/Search2/games/games.list";

export function search2GamesContainerPageLines(
  visible: ItemRange,
  perLine: number,
): number {
  const items = Math.max(0, visible.last - visible.first + 1);
  return Math.max(1, Math.floor(items / Math.max(1, perLine)));
}

export interface Search2GamesContainerKeysGames {
  readonly results: Search2ResultSet | null;
  readonly activeRomId: Search2RomModel["id"] | null;
  readonly romAt: (position: Search2Position) => Search2RomModel | null;
  readonly positionOf: (id: Search2RomModel["id"]) => Search2Position | null;
  setActiveRom(id: Search2RomModel["id"] | null): void;
}

export interface Search2GamesContainerKeysSearch2 {
  readonly games: Search2GamesContainerKeysGames;
  openGame(id: Search2RomModel["id"]): void;
}

export interface Search2GamesContainerKeysOptions {
  readonly display: Readonly<ShallowRef<Search2GamesDisplayHandle | null>>;
  readonly rendered: Readonly<ShallowRef<ItemRange>>;
  readonly romCount: () => number;
}

export interface Search2GamesContainerKeys {
  readonly keyPosition: Readonly<ShallowRef<Search2Position | null>>;
  readonly listAttrs: ComputedRef<Search2GamesListAttrs>;
  onKeydown(event: KeyboardEvent): void;
  onVisible(range: ItemRange): void;
  select(position: Search2Position): void;
}

interface Search2GamesKeysContext {
  readonly search2: Search2GamesContainerKeysSearch2;
  readonly options: Search2GamesContainerKeysOptions;
  readonly keyPosition: Readonly<ShallowRef<Search2Position | null>>;
  readonly aim: Readonly<ShallowRef<number | null>>;
  readonly visible: Readonly<ShallowRef<ItemRange>>;
  readonly place: (
    position: Search2Position | null,
    aim: number | null,
  ) => void;
}

function perLineOf({ options }: Search2GamesKeysContext): number {
  return options.display.value?.perLine() ?? 1;
}

function moveFor(
  context: Search2GamesKeysContext,
  key: Search2GamesKey,
): Search2GamesMove {
  const { options, keyPosition, aim, visible } = context;
  if (keyPosition.value === null) {
    return { kind: "move", position: Math.max(0, visible.value.first) };
  }
  const perLine = perLineOf(context);
  return search2GamesMove(
    { position: keyPosition.value, aim: aim.value },
    key,
    {
      romCount: options.romCount(),
      perLine,
      pageLines: search2GamesContainerPageLines(visible.value, perLine),
    },
  );
}

function aimAfter(
  context: Search2GamesKeysContext,
  key: Search2GamesKey,
): number | null {
  const from = context.keyPosition.value;
  return from === null
    ? null
    : search2GamesAim(
        key,
        { position: from, aim: context.aim.value },
        perLineOf(context),
      );
}

function selectAt(
  { search2, place }: Search2GamesKeysContext,
  position: Search2Position,
  aim: number | null = null,
): void {
  place(position, aim);
  const rom = search2.games.romAt(position);
  if (rom) search2.games.setActiveRom(rom.id);
}

function land(
  context: Search2GamesKeysContext,
  position: Search2Position,
  aim: number | null,
): void {
  selectAt(context, position, aim);
  context.options.display.value?.reveal(position);
}

function openAt(context: Search2GamesKeysContext, event: KeyboardEvent): void {
  const position = context.keyPosition.value;
  const rom = position === null ? null : context.search2.games.romAt(position);
  if (!rom) return;
  event.preventDefault();
  context.search2.openGame(rom.id);
}

function onKeydown(
  context: Search2GamesKeysContext,
  event: KeyboardEvent,
): void {
  const list = search2GamesListOf(event);
  if (list === null) return;
  if (event.key === "Enter" && event.target === list) {
    openAt(context, event);
    return;
  }
  if (!isSearch2GamesKey(event.key)) return;
  search2GamesRefocusList(list);
  const move = moveFor(context, event.key);
  if (move.kind === "leave") {
    if (search2GamesLeaveList(list, event.key)) event.preventDefault();
    return;
  }
  event.preventDefault();
  if (move.kind === "move") {
    land(context, move.position, aimAfter(context, event.key));
  }
}

function followActiveGame({
  search2,
  keyPosition,
  place,
}: Search2GamesKeysContext): void {
  watch(
    () => search2.games.activeRomId,
    (id) => {
      const position = id === null ? null : search2.games.positionOf(id);
      if (position !== null && position !== keyPosition.value) {
        place(position, null);
      }
    },
  );
  watch(
    () => search2.games.results,
    () => place(null, null),
  );
}

export function useSearch2GamesContainerKeys(
  search2: Search2GamesContainerKeysSearch2,
  options: Search2GamesContainerKeysOptions,
): Search2GamesContainerKeys {
  const keyPosition = shallowRef<Search2Position | null>(null);
  const aim = shallowRef<number | null>(null);
  const visible = shallowRef<ItemRange>({ first: 0, last: -1 });
  const context: Search2GamesKeysContext = {
    search2,
    options,
    keyPosition,
    aim,
    visible,
    place: (position, nextAim) => {
      keyPosition.value = position;
      aim.value = nextAim;
    },
  };
  followActiveGame(context);
  return {
    keyPosition: readonly(keyPosition),
    listAttrs: computed(() =>
      search2GamesListAttrs(keyPosition.value, options.rendered.value),
    ),
    onKeydown: (event) => onKeydown(context, event),
    onVisible: (range) => (visible.value = range),
    select: (position) => selectAt(context, position),
  };
}
