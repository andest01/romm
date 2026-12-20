import { describe, expect, it } from "vitest";
import { sectionStarts } from "./index";
import type { GalleryItem } from "./types";

const header = (letter: string): GalleryItem => ({
  kind: "letter-header",
  key: `lh-${letter}`,
  letter,
});

const row = (start: number, end: number): GalleryItem => ({
  kind: "row",
  key: `row-${start}`,
  startPosition: start,
  endPosition: end,
  letters: [],
});

describe("sectionStarts", () => {
  it("lists the index of every header", () => {
    const items = [header("A"), row(0, 4), row(4, 6), header("B"), row(6, 9)];
    expect(sectionStarts(items)).toEqual([{ start: 0 }, { start: 3 }]);
  });

  it("is empty for a flat list", () => {
    expect(sectionStarts([row(0, 4), row(4, 8)])).toEqual([]);
  });

  it("is empty for no items", () => {
    expect(sectionStarts([])).toEqual([]);
  });
});
