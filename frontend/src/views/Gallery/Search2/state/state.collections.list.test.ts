import { describe, expect, it } from "vitest";
import { search2FixturesCollection } from "@/views/Gallery/Search2/Search2.fixtures.collections";
import {
  search2StateCollectionsListAdded,
  search2StateCollectionsListNameTaken,
  search2StateCollectionsListReplaced,
  search2StateCollectionsListSorted,
  search2StateCollectionsListToggled,
  search2StateCollectionsListWithout,
} from "@/views/Gallery/Search2/state/state.collections.list";

const zelda = search2FixturesCollection(1, "Zelda");
const arcade = search2FixturesCollection(2, "Arcade");

describe("search2StateCollectionsList", () => {
  it("sorts by name without touching the input", () => {
    const list = [zelda, arcade];
    expect(search2StateCollectionsListSorted(list)).toEqual([arcade, zelda]);
    expect(list).toEqual([zelda, arcade]);
  });

  it("replaces a collection by id", () => {
    const updated = search2FixturesCollection(1, "Zelda", [4]);
    expect(
      search2StateCollectionsListReplaced([zelda, arcade], updated),
    ).toEqual([updated, arcade]);
  });

  it("adds a created collection in name order, once", () => {
    const middle = search2FixturesCollection(3, "Metroid");
    expect(
      search2StateCollectionsListAdded([arcade, zelda, middle], middle),
    ).toEqual([arcade, middle, zelda]);
  });

  it("matches taken names exactly", () => {
    expect(search2StateCollectionsListNameTaken([arcade], "Arcade")).toBe(true);
    expect(search2StateCollectionsListNameTaken([arcade], "arcade")).toBe(
      false,
    );
  });

  it("toggles set members and keeps the same set when nothing changes", () => {
    const set: ReadonlySet<number> = new Set([1]);
    expect(search2StateCollectionsListToggled(set, 1, true)).toBe(set);
    expect([...search2StateCollectionsListToggled(set, 2, true)]).toEqual([
      1, 2,
    ]);
    expect([...search2StateCollectionsListToggled(set, 1, false)]).toEqual([]);
  });

  it("drops a map key and keeps the same map when it is absent", () => {
    const map: ReadonlyMap<number, string> = new Map([[1, "a"]]);
    expect(search2StateCollectionsListWithout(map, 2)).toBe(map);
    expect(search2StateCollectionsListWithout(map, 1).size).toBe(0);
  });
});
