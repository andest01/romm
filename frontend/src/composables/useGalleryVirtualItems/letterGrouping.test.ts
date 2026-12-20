import { describe, expect, it } from "vitest";
import { computed, ref } from "vue";
import { useGalleryVirtualItems } from "./index";

// A sort the backend can't group, or a relevance-ranked search, ships an empty
// `char_index`.
function build(charIndex: Record<string, number>, sections = false) {
  return useGalleryVirtualItems({
    layout: ref("grid" as const),
    groupBy: ref("letter" as const),
    total: ref(5),
    charIndex: ref(charIndex),
    sections: ref(sections),
    columns: ref(3),
    loadingInitial: computed(() => false),
    emptyMessage: ref("empty"),
    rowWidth: 600,
  });
}

const headers = (charIndex: Record<string, number>, sections = false) =>
  build(charIndex, sections)
    .virtualItems.value.filter((it) => it.kind === "letter-header")
    .map((it) => (it.kind === "letter-header" ? it.letter : ""));

describe("grid grouping without a char index", () => {
  it("groups under letter headers when the server indexed them", () => {
    const items = build({ a: 0, b: 3 }).virtualItems.value;

    expect(items.filter((it) => it.kind === "letter-header")).toHaveLength(2);
    expect(items.some((it) => it.kind === "row")).toBe(true);
  });

  it("falls back to flat rows instead of rendering nothing", () => {
    const items = build({}).virtualItems.value;

    expect(items.filter((it) => it.kind === "row").length).toBeGreaterThan(0);
    expect(items.filter((it) => it.kind === "letter-header")).toHaveLength(0);
  });
});

describe("list grouping", () => {
  function buildList(groupBy: "letter" | "none") {
    return useGalleryVirtualItems({
      layout: ref("list" as const),
      groupBy: ref(groupBy),
      total: ref(5),
      charIndex: ref({ a: 0, b: 3 }),
      sections: ref(false),
      columns: ref(3),
      loadingInitial: computed(() => false),
      emptyMessage: ref("empty"),
      rowWidth: 600,
    });
  }

  it("puts a header before each group's rows and jumps to the header", () => {
    const { virtualItems, letterToIndex } = buildList("letter");

    expect(virtualItems.value.map((it) => it.kind)).toEqual([
      "letter-header",
      "list-row",
      "list-row",
      "list-row",
      "letter-header",
      "list-row",
      "list-row",
    ]);
    expect(letterToIndex.value.get("B")).toBe(4);
  });

  it("stays one row per game when flat", () => {
    const { virtualItems, letterToIndex } = buildList("none");

    expect(virtualItems.value.every((it) => it.kind === "list-row")).toBe(true);
    expect(letterToIndex.value.get("B")).toBe(3);
  });
});

describe("grid grouping by section", () => {
  it("folds first letters into the A–Z buckets", () => {
    expect(headers({ "1": 0, a: 2 })).toEqual(["#", "A"]);
  });

  it("keeps section labels as sent, in gallery order", () => {
    const sections = { "2024": 0, "1999": 2, Unknown: 4 };

    expect(headers(sections, true)).toEqual(["2024", "1999", "Unknown"]);
    expect(build(sections, true).groupOrder.value).toEqual([
      "2024",
      "1999",
      "Unknown",
    ]);
  });
});
