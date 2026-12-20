import { describe, expect, it } from "vitest";
import type { LetterRange } from "@/composables/useGalleryVirtualItems";
import { adjacentSections, sectionCountText } from "./sectionTransportModel";

const RANGES: LetterRange[] = [
  { letter: "1994", start: 0, end: 212 },
  { letter: "1995", start: 212, end: 300 },
  { letter: "1996", start: 300, end: 310 },
];

describe("adjacentSections", () => {
  it("names both neighbours of a middle section", () => {
    expect(adjacentSections(RANGES, "1995")).toEqual({
      previous: "1994",
      next: "1996",
    });
  });

  it("has no previous at the first section and no next at the last", () => {
    expect(adjacentSections(RANGES, "1994")).toEqual({
      previous: null,
      next: "1995",
    });
    expect(adjacentSections(RANGES, "1996")).toEqual({
      previous: "1995",
      next: null,
    });
  });

  it("points forward to the first section when the current one is unknown", () => {
    expect(adjacentSections(RANGES, "")).toEqual({
      previous: null,
      next: "1994",
    });
  });

  it("has no neighbours without sections", () => {
    expect(adjacentSections([], "1994")).toEqual({
      previous: null,
      next: null,
    });
  });
});

describe("sectionCountText", () => {
  it("counts the games in a section", () => {
    expect(sectionCountText(RANGES[0]!)).toBe("212");
  });

  it("caps large sections", () => {
    expect(sectionCountText({ letter: "A", start: 0, end: 20000 })).toBe(
      "9999+",
    );
  });
});
