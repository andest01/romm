import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import type { Search2CollectionModel } from "@/views/Gallery/Search2/Search2.collectionModel";
import {
  search2FixturesCollection,
  search2FixturesCollectionsSource,
} from "@/views/Gallery/Search2/Search2.fixtures.collections";
import {
  search2StateCollectionsStore,
  useSearch2StateCollections,
} from "@/views/Gallery/Search2/state/state.collections";

describe("useSearch2StateCollections", () => {
  let collections: ReturnType<typeof useSearch2StateCollections>;

  const backlog = () => {
    const found = collections.collections.find((c) => c.name === "Backlog");
    if (!found) throw new Error("no backlog");
    return found;
  };

  beforeEach(async () => {
    setActivePinia(createPinia());
    collections = useSearch2StateCollections();
    collections.setSource(search2FixturesCollectionsSource(0));
    await collections.fetchCollections();
  });

  it("loads your collections and smart collections, sorted by name", () => {
    expect(collections.collectionsLoadingState).toBe("success");
    expect(collections.collections.map((c) => c.name)).toEqual([
      "Backlog",
      "Couch co-op",
      "Favourites",
      "Finished in 2026",
    ]);
    expect(collections.smartCollections.map((c) => c.name)).toEqual([
      "Japan only",
      "Short Game Boy Advance games",
    ]);
  });

  it("selects one target collection of either kind", () => {
    expect(collections.selected).toBeNull();
    collections.selectCollection({ kind: "regular", id: backlog().id });
    expect(collections.selected).toEqual({
      kind: "regular",
      collection: backlog(),
    });
    collections.selectCollection({ kind: "smart", id: 12 });
    expect(collections.selected?.collection.name).toBe("Japan only");
    collections.selectCollection({ kind: "smart", id: 999 });
    expect(collections.selected).toBeNull();
  });

  it("adds and saves the games in one step, then removes them", async () => {
    expect(collections.membershipOf(backlog(), [5, 6])).toBe("some");
    await expect(
      collections.toggleCollectionRoms(backlog().id, [5, 6]),
    ).resolves.toBe("added");
    expect(backlog().rom_ids).toContain(6);
    await expect(
      collections.toggleCollectionRoms(backlog().id, [5, 6]),
    ).resolves.toBe("removed");
    expect(backlog().rom_ids).not.toContain(5);
  });

  it("shows the next membership while the write is in flight", async () => {
    const pending = collections.toggleCollectionRoms(backlog().id, [99]);
    expect(collections.pendingCollectionIds.has(backlog().id)).toBe(true);
    expect(collections.membershipOf(backlog(), [99])).toBe("all");
    await pending;
    expect(collections.pendingCollectionIds.has(backlog().id)).toBe(false);
  });

  it("reports a failed add and falls back to the real membership", async () => {
    collections.setSource({
      ...search2FixturesCollectionsSource(0),
      addRoms: () => Promise.reject(new Error("nope")),
    });
    await expect(
      collections.toggleCollectionRoms(backlog().id, [99]),
    ).resolves.toBe("addFailed");
    expect(collections.membershipOf(backlog(), [99])).toBe("off");
  });

  it("skips a toggle with no games", async () => {
    await expect(
      collections.toggleCollectionRoms(backlog().id, []),
    ).resolves.toBe("skipped");
  });

  it("creates and selects a collection, and refuses a taken name", async () => {
    const created = await collections.createCollection("  Arcade  ", false);
    expect(created.status).toBe("created");
    expect(collections.collections[0]?.name).toBe("Arcade");
    expect(collections.selected?.collection.name).toBe("Arcade");
    await expect(
      collections.createCollection("Arcade", false),
    ).resolves.toEqual({ status: "exists" });
  });
});

describe("search2StateCollectionsStore", () => {
  it("gives each id its own state", async () => {
    setActivePinia(createPinia());
    const mine = search2StateCollectionsStore("search2CollectionsTestA")();
    const theirs = search2StateCollectionsStore("search2CollectionsTestB")();
    const only: Search2CollectionModel = search2FixturesCollection(1, "Only");
    mine.setSource({
      ...search2FixturesCollectionsSource(0),
      collections: () => Promise.resolve([only]),
    });
    await mine.fetchCollections();
    expect(mine.collections).toEqual([only]);
    expect(theirs.collections).toEqual([]);
  });
});
