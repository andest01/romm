import { describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  SEARCH2_FIXTURES_COLLECTIONS_SMART,
  search2FixturesCollection,
} from "@/views/Gallery/Search2/Search2.fixtures.collections";
import {
  search2CollectionDetailsGamesBar,
  search2CollectionDetailsGamesKept,
  search2CollectionDetailsGamesMembers,
  search2CollectionDetailsGamesRows,
} from "@/views/Gallery/Search2/details/collection-details/collection-details.games";

describe("search2CollectionDetailsGamesMembers", () => {
  it("lists the games of your collection and none for a smart one", () => {
    const backlog = search2FixturesCollection(3, "Backlog", [5, 8]);
    expect(
      search2CollectionDetailsGamesMembers({
        kind: "regular",
        collection: backlog,
      }),
    ).toEqual([5, 8]);
    const [smart] = SEARCH2_FIXTURES_COLLECTIONS_SMART;
    if (!smart) throw new Error("no smart fixture");
    expect(
      search2CollectionDetailsGamesMembers({
        kind: "smart",
        collection: smart,
      }),
    ).toEqual([]);
    expect(search2CollectionDetailsGamesMembers(null)).toEqual([]);
  });
});

describe("search2CollectionDetailsGamesRows", () => {
  it("sorts by title and marks the picked games", () => {
    const rows = search2CollectionDetailsGamesRows(
      [
        search2FixturesRom(2, "Tidal Racer"),
        search2FixturesRom(1, "Moss Knight"),
      ],
      new Set([2]),
    );
    expect(rows.map((row) => [row.title, row.picked])).toEqual([
      ["Moss Knight", false],
      ["Tidal Racer", true],
    ]);
  });
});

describe("search2CollectionDetailsGamesKept", () => {
  it("drops picks that left the collection and keeps the set otherwise", () => {
    const picked: ReadonlySet<number> = new Set([1, 2]);
    expect(search2CollectionDetailsGamesKept(picked, [1, 2, 3])).toBe(picked);
    expect([...search2CollectionDetailsGamesKept(picked, [2])]).toEqual([2]);
  });
});

describe("search2CollectionDetailsGamesBar", () => {
  it("allows remove only with picks and an idle target", () => {
    expect(
      search2CollectionDetailsGamesBar(new Set([1]), { busy: false }),
    ).toEqual({ count: 1, removeDisabled: false });
    expect(
      search2CollectionDetailsGamesBar(new Set([1]), { busy: true })
        .removeDisabled,
    ).toBe(true);
    expect(
      search2CollectionDetailsGamesBar(new Set(), { busy: false })
        .removeDisabled,
    ).toBe(true);
    expect(
      search2CollectionDetailsGamesBar(new Set([1]), null).removeDisabled,
    ).toBe(true);
  });
});
