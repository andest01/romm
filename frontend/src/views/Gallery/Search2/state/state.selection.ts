import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";

export interface Search2StateSelectionItem {
  readonly id: PropertyKey;
}

export interface Search2StateSelection<
  TItem extends Search2StateSelectionItem,
> {
  readonly byId: ReadonlyMap<TItem["id"], TItem>;
  readonly anchor: Search2Position | null;
}

export type Search2StateSelectionByPosition<
  TItem extends Search2StateSelectionItem,
> = ReadonlyMap<Search2Position, TItem>;

export function search2StateSelectionEmpty<
  TItem extends Search2StateSelectionItem,
>(): Search2StateSelection<TItem> {
  return { byId: new Map(), anchor: null };
}

export function search2StateSelectionItems<
  TItem extends Search2StateSelectionItem,
>(selection: Search2StateSelection<TItem>): readonly TItem[] {
  return [...selection.byId.values()];
}

export function search2StateSelectionHas<
  TItem extends Search2StateSelectionItem,
>(selection: Search2StateSelection<TItem>, id: TItem["id"]): boolean {
  return selection.byId.has(id);
}

export function search2StateSelectionOnly<
  TItem extends Search2StateSelectionItem,
>(item: TItem, position: Search2Position): Search2StateSelection<TItem> {
  return { byId: new Map([[item.id, item]]), anchor: position };
}

export function search2StateSelectionToggle<
  TItem extends Search2StateSelectionItem,
>(
  selection: Search2StateSelection<TItem>,
  item: TItem,
  position: Search2Position,
): Search2StateSelection<TItem> {
  const byId = selection.byId.has(item.id)
    ? new Map([...selection.byId].filter(([id]) => id !== item.id))
    : new Map([...selection.byId, [item.id, item]]);
  return { byId, anchor: position };
}

export function search2StateSelectionRange<
  TItem extends Search2StateSelectionItem,
>(
  selection: Search2StateSelection<TItem>,
  byPosition: Search2StateSelectionByPosition<TItem>,
  target: Search2Position,
): Search2StateSelection<TItem> {
  const anchor = selection.anchor ?? target;
  const from = Math.min(anchor, target);
  const to = Math.max(anchor, target);
  const inRange = [...byPosition]
    .filter(([position]) => position >= from && position <= to)
    .sort(([a], [b]) => Math.abs(a - anchor) - Math.abs(b - anchor));
  if (inRange.length === 0) return { byId: new Map(selection.byId), anchor };
  return {
    byId: new Map(inRange.map(([, item]) => [item.id, item])),
    anchor,
  };
}

export const search2StateSelectionClear = search2StateSelectionEmpty;

export function search2StateSelectionPrune<
  TItem extends Search2StateSelectionItem,
>(
  selection: Search2StateSelection<TItem>,
  keepIds: ReadonlySet<TItem["id"]>,
): Search2StateSelection<TItem> {
  return {
    byId: new Map([...selection.byId].filter(([id]) => keepIds.has(id))),
    anchor: null,
  };
}
