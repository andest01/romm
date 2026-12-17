import { describe, expect, it } from "vitest";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import { search2RomModelTitle } from "@/views/Gallery/Search2/Search2.romModel";

describe("search2RomModelTitle", () => {
  it("uses the display name", () => {
    expect(search2RomModelTitle(search2FixturesRom(1, "Moss Knight"))).toBe(
      "Moss Knight",
    );
  });

  it("falls back to the file name without tags when the rom has no name", () => {
    const rom = {
      ...search2FixturesRom(1),
      name: null,
      fs_name_no_tags: "Moss Knight",
    };
    expect(search2RomModelTitle(rom)).toBe("Moss Knight");
  });

  it("falls back when the name is empty", () => {
    const rom = {
      ...search2FixturesRom(1),
      name: "",
      fs_name_no_tags: "Moss Knight",
    };
    expect(search2RomModelTitle(rom)).toBe("Moss Knight");
  });
});
