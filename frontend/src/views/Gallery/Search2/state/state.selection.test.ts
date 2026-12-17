import { describe, expect, it } from "vitest";
import {
  search2StateSelectionClear,
  search2StateSelectionEmpty,
  search2StateSelectionHas,
  search2StateSelectionItems,
  search2StateSelectionOnly,
  search2StateSelectionPrune,
  search2StateSelectionRange,
  search2StateSelectionToggle,
  type Search2StateSelection,
} from "@/views/Gallery/Search2/state/state.selection";

interface Item {
  id: number;
  name: string;
}

const item = (id: number): Item => ({ id, name: `Item ${id}` });

const ids = (selection: Search2StateSelection<Item>) =>
  search2StateSelectionItems(selection).map((entry) => entry.id);

const loaded = (entries: readonly (readonly [number, number])[]) =>
  new Map(entries.map(([position, id]) => [position, item(id)] as const));

describe("search2StateSelectionEmpty", () => {
  it("holds nothing and has no anchor", () => {
    const empty = search2StateSelectionEmpty<Item>();
    expect(ids(empty)).toEqual([]);
    expect(empty.anchor).toBeNull();
  });

  it("gives a fresh selection each time", () => {
    expect(search2StateSelectionEmpty<Item>()).not.toBe(
      search2StateSelectionEmpty<Item>(),
    );
  });
});

describe("search2StateSelectionItems", () => {
  it("lists items in the order they were added", () => {
    let selection = search2StateSelectionOnly(item(5), 0);
    selection = search2StateSelectionToggle(selection, item(2), 3);
    selection = search2StateSelectionToggle(selection, item(9), 1);
    expect(ids(selection)).toEqual([5, 2, 9]);
  });
});

describe("search2StateSelectionHas", () => {
  it("answers by id", () => {
    const selection = search2StateSelectionOnly(item(4), 0);
    expect(search2StateSelectionHas(selection, 4)).toBe(true);
    expect(search2StateSelectionHas(selection, 5)).toBe(false);
  });
});

describe("search2StateSelectionOnly", () => {
  it("is an array of one anchored at its position", () => {
    const selection = search2StateSelectionOnly(item(7), 12);
    expect(ids(selection)).toEqual([7]);
    expect(selection.anchor).toBe(12);
  });
});

describe("search2StateSelectionToggle", () => {
  it("adds an item and moves the anchor to it", () => {
    const before = search2StateSelectionOnly(item(1), 0);
    const after = search2StateSelectionToggle(before, item(2), 4);
    expect(ids(after)).toEqual([1, 2]);
    expect(after.anchor).toBe(4);
    expect(ids(before)).toEqual([1]);
    expect(before.anchor).toBe(0);
  });

  it("removes a selected item and still moves the anchor", () => {
    const before = search2StateSelectionToggle(
      search2StateSelectionOnly(item(1), 0),
      item(2),
      4,
    );
    const after = search2StateSelectionToggle(before, item(1), 0);
    expect(ids(after)).toEqual([2]);
    expect(after.anchor).toBe(0);
    expect(ids(before)).toEqual([1, 2]);
  });

  it("leaves an empty selection when the last item is toggled off", () => {
    const after = search2StateSelectionToggle(
      search2StateSelectionOnly(item(3), 2),
      item(3),
      2,
    );
    expect(ids(after)).toEqual([]);
    expect(after.anchor).toBe(2);
  });
});

describe("search2StateSelectionRange", () => {
  const byPosition = loaded([
    [0, 10],
    [1, 11],
    [2, 12],
    [3, 13],
    [4, 14],
    [5, 15],
  ]);

  it("selects forward from the anchor to the target", () => {
    const selection = search2StateSelectionRange(
      search2StateSelectionOnly(item(11), 1),
      byPosition,
      4,
    );
    expect(ids(selection)).toEqual([11, 12, 13, 14]);
    expect(selection.anchor).toBe(1);
  });

  it("selects backward from the anchor to the target", () => {
    const selection = search2StateSelectionRange(
      search2StateSelectionOnly(item(14), 4),
      byPosition,
      1,
    );
    expect(ids(selection)).toEqual([14, 13, 12, 11]);
    expect(selection.anchor).toBe(4);
  });

  it("shrinks when the target moves back toward the anchor", () => {
    const wide = search2StateSelectionRange(
      search2StateSelectionOnly(item(11), 1),
      byPosition,
      5,
    );
    const narrow = search2StateSelectionRange(wide, byPosition, 2);
    expect(ids(narrow)).toEqual([11, 12]);
    expect(narrow.anchor).toBe(1);
  });

  it("crosses over the anchor to the other side", () => {
    const forward = search2StateSelectionRange(
      search2StateSelectionOnly(item(13), 3),
      byPosition,
      5,
    );
    const backward = search2StateSelectionRange(forward, byPosition, 1);
    expect(ids(backward)).toEqual([13, 12, 11]);
  });

  it("skips positions that are not loaded", () => {
    const sparse = loaded([
      [0, 10],
      [3, 13],
      [7, 17],
      [8, 18],
    ]);
    const selection = search2StateSelectionRange(
      search2StateSelectionOnly(item(10), 0),
      sparse,
      8,
    );
    expect(ids(selection)).toEqual([10, 13, 17, 18]);
    expect(selection.anchor).toBe(0);
  });

  it("selects only the target when the anchor is the target", () => {
    const selection = search2StateSelectionRange(
      search2StateSelectionOnly(item(12), 2),
      byPosition,
      2,
    );
    expect(ids(selection)).toEqual([12]);
  });

  it("anchors at the target when there is no anchor", () => {
    const selection = search2StateSelectionRange(
      search2StateSelectionEmpty<Item>(),
      byPosition,
      3,
    );
    expect(ids(selection)).toEqual([13]);
    expect(selection.anchor).toBe(3);
  });

  it("keeps the selection when nothing in the range is loaded", () => {
    const before = search2StateSelectionOnly(item(10), 20);
    const after = search2StateSelectionRange(before, byPosition, 25);
    expect(ids(after)).toEqual([10]);
    expect(after.anchor).toBe(20);
    expect(after).not.toBe(before);
  });

  it("does not change the selection it was given", () => {
    const before = search2StateSelectionOnly(item(11), 1);
    search2StateSelectionRange(before, byPosition, 4);
    expect(ids(before)).toEqual([11]);
  });
});

describe("search2StateSelectionClear", () => {
  it("drops every item and the anchor", () => {
    const cleared = search2StateSelectionClear<Item>();
    expect(ids(cleared)).toEqual([]);
    expect(cleared.anchor).toBeNull();
  });
});

describe("search2StateSelectionPrune", () => {
  it("drops items outside the new result and clears the anchor", () => {
    let selection = search2StateSelectionOnly(item(1), 0);
    selection = search2StateSelectionToggle(selection, item(2), 1);
    selection = search2StateSelectionToggle(selection, item(3), 2);
    const pruned = search2StateSelectionPrune(selection, new Set([3, 1, 99]));
    expect(ids(pruned)).toEqual([1, 3]);
    expect(pruned.anchor).toBeNull();
    expect(ids(selection)).toEqual([1, 2, 3]);
    expect(selection.anchor).toBe(2);
  });

  it("empties the selection when nothing survives", () => {
    const pruned = search2StateSelectionPrune(
      search2StateSelectionOnly(item(1), 0),
      new Set<number>(),
    );
    expect(ids(pruned)).toEqual([]);
    expect(pruned.anchor).toBeNull();
  });
});
