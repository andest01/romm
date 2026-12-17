import type {
  Search2CollectionModel,
  Search2CollectionModelSelected,
  Search2CollectionModelSmart,
  Search2CollectionModelTarget,
} from "@/views/Gallery/Search2/Search2.collectionModel";

export function search2StateCollectionsListSelected(
  collections: readonly Search2CollectionModel[],
  smartCollections: readonly Search2CollectionModelSmart[],
  target: Search2CollectionModelTarget | null,
): Search2CollectionModelSelected | null {
  if (target === null) return null;
  if (target.kind === "regular") {
    const collection = collections.find((c) => c.id === target.id);
    return collection ? { kind: "regular", collection } : null;
  }
  const collection = smartCollections.find((c) => c.id === target.id);
  return collection ? { kind: "smart", collection } : null;
}

type Search2StateCollectionsListItem = Pick<Search2CollectionModel, "name">;

export function search2StateCollectionsListSorted<
  T extends Search2StateCollectionsListItem,
>(list: readonly T[]): readonly T[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

export function search2StateCollectionsListReplaced(
  list: readonly Search2CollectionModel[],
  updated: Search2CollectionModel,
): readonly Search2CollectionModel[] {
  return list.map((collection) =>
    collection.id === updated.id ? updated : collection,
  );
}

export function search2StateCollectionsListAdded(
  list: readonly Search2CollectionModel[],
  created: Search2CollectionModel,
): readonly Search2CollectionModel[] {
  return search2StateCollectionsListSorted([
    ...list.filter((collection) => collection.id !== created.id),
    created,
  ]);
}

export function search2StateCollectionsListNameTaken(
  list: readonly Search2StateCollectionsListItem[],
  name: string,
): boolean {
  return list.some((collection) => collection.name === name);
}

export function search2StateCollectionsListToggled<T>(
  set: ReadonlySet<T>,
  value: T,
  on: boolean,
): ReadonlySet<T> {
  if (set.has(value) === on) return set;
  return on
    ? new Set([...set, value])
    : new Set([...set].filter((other) => other !== value));
}

export function search2StateCollectionsListWithout<K, V>(
  map: ReadonlyMap<K, V>,
  key: K,
): ReadonlyMap<K, V> {
  if (!map.has(key)) return map;
  return new Map([...map].filter(([other]) => other !== key));
}
