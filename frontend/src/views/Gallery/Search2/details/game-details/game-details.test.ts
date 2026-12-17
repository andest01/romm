import { describe, expect, it } from "vitest";
import {
  SEARCH2_FIXTURES_ROMS,
  search2FixturesRom,
} from "@/views/Gallery/Search2/Search2.fixtures";
import {
  search2GameDetailsFacts,
  search2GameDetailsInfoGrid,
  search2GameDetailsSections,
} from "@/views/Gallery/Search2/details/game-details/game-details";

describe("search2GameDetailsFacts", () => {
  it("is null without an active game", () => {
    expect(search2GameDetailsFacts(null)).toBeNull();
  });

  it("works from the bare rom model alone", () => {
    const facts = search2GameDetailsFacts(search2FixturesRom(2, "Moss Knight"));
    expect(facts).toMatchObject({
      title: "Moss Knight",
      platformName: "PlayStation",
      platformSlug: "psx",
      summary: null,
      hltb: null,
    });
    expect(facts?.sections.map((s) => s.labelKey)).toEqual(["rom.regions"]);
  });

  it("prefers the large cover and drops a blank summary", () => {
    const facts = search2GameDetailsFacts({
      ...search2FixturesRom(1),
      path_cover_small: "small.png",
      path_cover_large: "large.png",
      summary: "   ",
    });
    expect(facts?.cover).toEqual({ path_cover_small: "large.png" });
    expect(facts?.summary).toBeNull();
  });
});

describe("search2GameDetailsSections", () => {
  it("keeps only the sections with items, in registry order", () => {
    const rom = SEARCH2_FIXTURES_ROMS[0];
    if (!rom) throw new Error("no fixtures");
    expect(search2GameDetailsSections(rom).map((s) => s.labelKey)).toEqual([
      "rom.genres",
      "rom.franchises",
      "rom.developers",
      "rom.publishers",
      "rom.game-modes",
      "rom.player-count",
      "rom.regions",
      "rom.languages",
    ]);
  });
});

describe("search2GameDetailsInfoGrid", () => {
  it("translates labels into InfoGrid sections", () => {
    expect(
      search2GameDetailsInfoGrid(
        {
          sections: [
            {
              labelKey: "rom.genres",
              icon: "mdi-tag-outline",
              items: ["Racing"],
            },
          ],
        },
        (key) => `t:${key}`,
      ),
    ).toEqual([
      { label: "t:rom.genres", icon: "mdi-tag-outline", items: ["Racing"] },
    ]);
  });

  it("is empty without facts", () => {
    expect(search2GameDetailsInfoGrid(null, (key) => key)).toEqual([]);
  });
});
