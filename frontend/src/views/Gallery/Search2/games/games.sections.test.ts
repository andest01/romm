import { describe, expect, it } from "vitest";
import {
  search2GamesHeadSection,
  search2GamesItemOf,
  search2GamesPositionRange,
  search2GamesSectionAt,
  search2GamesSectionLayout,
} from "@/views/Gallery/Search2/games/games.sections";
import { search2GamesSkipTarget } from "@/views/Gallery/Search2/games/games.skips";

describe("search2GamesSectionLayout", () => {
  it("puts a head before each section's first game", () => {
    const layout = search2GamesSectionLayout({ A: 0, B: 2 }, 5);

    expect(layout.items).toEqual([-1, 0, 1, -2, 2, 3, 4]);
  });

  it("sizes each section up to the next start", () => {
    const layout = search2GamesSectionLayout({ B: 2, A: 0 }, 5);

    expect(layout.sections).toEqual([
      { start: 0, label: "A", first: 0, size: 2 },
      { start: 3, label: "B", first: 2, size: 3 },
    ]);
  });

  it("leaves the games as they are without a char index", () => {
    const layout = search2GamesSectionLayout({}, 3);

    expect(layout).toEqual({ items: [0, 1, 2], sections: [] });
  });

  it("drops starts outside the results", () => {
    const layout = search2GamesSectionLayout({ A: 0, Z: 9 }, 3);

    expect(layout.sections.map(({ label }) => label)).toEqual(["A"]);
  });

  it("keeps games before the first start as a lead-in", () => {
    const layout = search2GamesSectionLayout({ B: 2 }, 4);

    expect(layout.items).toEqual([0, 1, -1, 2, 3]);
  });
});

describe("section lookups", () => {
  const layout = search2GamesSectionLayout({ A: 0, B: 2, C: 4 }, 6);

  it("finds a game's item past the heads before it", () => {
    const items = [0, 1, 2, 5].map((position) =>
      search2GamesItemOf(layout, position),
    );

    expect(items).toEqual([1, 2, 4, 8]);
  });

  it("finds the section a game sits in", () => {
    const sections = [0, 1, 2, 5].map((position) =>
      search2GamesSectionAt(layout, position),
    );

    expect(sections).toEqual([0, 0, 1, 2]);
  });

  it("reads a head's section off its item", () => {
    const heads = layout.items.filter((item) => item < 0);

    expect(heads.map(search2GamesHeadSection)).toEqual([0, 1, 2]);
  });

  it("turns an item range into the games it shows", () => {
    const range = search2GamesPositionRange(layout, { first: 3, last: 6 });

    expect(range).toEqual({ first: 2, last: 3 });
  });

  it("turns a range of heads only into an empty range", () => {
    const range = search2GamesPositionRange(layout, { first: 0, last: 0 });

    expect(range).toEqual({ first: 0, last: -1 });
  });
});

describe("search2GamesSkipTarget", () => {
  it("goes ahead to the next section", () => {
    const target = search2GamesSkipTarget(
      { section: 1, partway: true, count: 3 },
      false,
    );

    expect(target).toBe(2);
  });

  it("goes back to the start of a section it is partway into", () => {
    const target = search2GamesSkipTarget(
      { section: 1, partway: true, count: 3 },
      true,
    );

    expect(target).toBe(1);
  });

  it("goes back to the section before from a section's start", () => {
    const target = search2GamesSkipTarget(
      { section: 1, partway: false, count: 3 },
      true,
    );

    expect(target).toBe(0);
  });

  it("goes nowhere past either end", () => {
    const targets = [
      search2GamesSkipTarget({ section: 2, partway: false, count: 3 }, false),
      search2GamesSkipTarget({ section: 0, partway: false, count: 3 }, true),
    ];

    expect(targets).toEqual([null, null]);
  });

  it("goes ahead into the first section from the lead-in", () => {
    const target = search2GamesSkipTarget(
      { section: -1, partway: false, count: 3 },
      false,
    );

    expect(target).toBe(0);
  });
});
