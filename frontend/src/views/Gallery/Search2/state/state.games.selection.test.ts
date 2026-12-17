import { describe, expect, it } from "vitest";
import { shallowRef } from "vue";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import { search2StateGamesPositionsRom } from "@/views/Gallery/Search2/state/state.games.positions";
import {
  search2StateGamesSelectionFind,
  search2StateGamesSelectionToggled,
  useSearch2StateGamesSelection,
} from "@/views/Gallery/Search2/state/state.games.selection";

describe("search2StateGamesSelectionFind", () => {
  const byPosition = new Map([
    [0, search2FixturesRom(3)],
    [1, search2FixturesRom(5)],
  ]);

  it("finds the rom with the id", () => {
    expect(search2StateGamesSelectionFind(byPosition, 5)).toBe(
      byPosition.get(1),
    );
  });

  it("is null for no id or an unloaded id", () => {
    expect(search2StateGamesSelectionFind(byPosition, null)).toBeNull();
    expect(search2StateGamesSelectionFind(byPosition, 42)).toBeNull();
  });
});

describe("search2StateGamesSelectionToggled", () => {
  it("adds and removes an id in a new set", () => {
    const empty = new Set<number>();
    const added = search2StateGamesSelectionToggled(empty, 4, true);
    expect([...added]).toEqual([4]);
    expect(empty.size).toBe(0);
    expect([...search2StateGamesSelectionToggled(added, 4, false)]).toEqual([]);
  });

  it("returns the same set when nothing changes", () => {
    const selected = new Set([4]);
    expect(search2StateGamesSelectionToggled(selected, 4, true)).toBe(selected);
    expect(search2StateGamesSelectionToggled(selected, 5, false)).toBe(
      selected,
    );
  });
});

describe("useSearch2StateGamesSelection", () => {
  it("follows the active rom as roms load", () => {
    const byPosition = shallowRef(new Map([[0, search2FixturesRom(3)]]));
    const positions = shallowRef(new Map([[3, 0]]));
    const selection = useSearch2StateGamesSelection((id) =>
      search2StateGamesPositionsRom(byPosition.value, positions.value, id),
    );
    selection.setActiveRom(5);
    expect(selection.activeRom.value).toBeNull();
    positions.value = new Map([
      [3, 0],
      [5, 1],
    ]);
    expect(selection.activeRom.value).toBeNull();
    byPosition.value = new Map([[1, search2FixturesRom(5)]]);
    expect(selection.activeRom.value?.id).toBe(5);
  });

  it("selects, unselects and clears", () => {
    const selection = useSearch2StateGamesSelection(() => null);
    selection.setSelected(2, true);
    selection.setSelected(4, true);
    selection.setSelected(2, false);
    expect(selection.isSelected(4)).toBe(true);
    expect(selection.isSelected(2)).toBe(false);
    selection.clearSelection();
    expect(selection.selectedRomIds.value.size).toBe(0);
  });
});
