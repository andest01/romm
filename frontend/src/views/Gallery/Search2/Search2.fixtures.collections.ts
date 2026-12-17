import type {
  Search2CollectionModel,
  Search2CollectionModelSmart,
} from "@/views/Gallery/Search2/Search2.collectionModel";
import type { Search2StateCollectionsSource } from "@/views/Gallery/Search2/state/state.collections.source";

export function search2FixturesCollection(
  id: number,
  name: string,
  romIds: readonly number[] = [],
): Search2CollectionModel {
  return {
    id,
    name,
    rom_ids: [...romIds],
    rom_count: romIds.length,
    path_cover_small: null,
    path_covers_small: [],
    is_public: id % 2 === 0,
  };
}

export const SEARCH2_FIXTURES_COLLECTIONS: readonly Search2CollectionModel[] = [
  search2FixturesCollection(1, "Favourites", [1, 2, 3, 19]),
  search2FixturesCollection(2, "Couch co-op", [3, 21, 40]),
  search2FixturesCollection(3, "Backlog", [5, 8, 13, 21, 34]),
  search2FixturesCollection(4, "Finished in 2026", []),
];

export const SEARCH2_FIXTURES_COLLECTIONS_SMART: readonly Search2CollectionModelSmart[] =
  [
    {
      id: 11,
      name: "Short Game Boy Advance games",
      rom_count: 112,
      path_cover_small: null,
      path_covers_small: [],
      filter_summary: "Game Boy Advance, under 10 hours",
    },
    {
      id: 12,
      name: "Japan only",
      rom_count: 450,
      path_cover_small: null,
      path_covers_small: [],
      filter_summary: "Region: Japan",
    },
  ];

type Search2FixturesCollectionsMemory = Map<number, Search2CollectionModel>;

function search2FixturesCollectionsAfter<T>(
  delayMs: number,
  value: () => T,
): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(value());
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    }, delayMs);
  });
}

function search2FixturesCollectionsWrite(
  memory: Search2FixturesCollectionsMemory,
  id: number,
  next: (ids: readonly number[]) => number[],
): Search2CollectionModel {
  const collection = memory.get(id);
  if (!collection) throw new Error(`No collection ${id}`);
  const updated = search2FixturesCollection(
    id,
    collection.name,
    next(collection.rom_ids),
  );
  memory.set(id, updated);
  return updated;
}

function search2FixturesCollectionsCreate(
  memory: Search2FixturesCollectionsMemory,
  name: string,
): Search2CollectionModel {
  const created = search2FixturesCollection(
    Math.max(0, ...memory.keys()) + 1,
    name,
  );
  memory.set(created.id, created);
  return created;
}

export function search2FixturesCollectionsSource(
  delayMs = 150,
): Search2StateCollectionsSource {
  const memory: Search2FixturesCollectionsMemory = new Map(
    SEARCH2_FIXTURES_COLLECTIONS.map((c) => [c.id, c]),
  );
  const after = <T>(value: () => T) =>
    search2FixturesCollectionsAfter(delayMs, value);
  return {
    collections: () => after(() => [...memory.values()]),
    smartCollections: () => after(() => SEARCH2_FIXTURES_COLLECTIONS_SMART),
    addRoms: (id, romIds) =>
      after(() =>
        search2FixturesCollectionsWrite(memory, id, (ids) => [
          ...new Set([...ids, ...romIds]),
        ]),
      ),
    removeRoms: (id, romIds) =>
      after(() =>
        search2FixturesCollectionsWrite(memory, id, (ids) =>
          ids.filter((romId) => !romIds.includes(romId)),
        ),
      ),
    create: (name) =>
      after(() => search2FixturesCollectionsCreate(memory, name)),
  };
}
