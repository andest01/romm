import { describe, expect, it } from "vitest";
import {
  groupingChoice,
  groupingOf,
  groupingOptions,
  type Grouping,
} from "./galleryGrouping";

describe("groupingOf", () => {
  it("reads off when headers are off, whatever the sort", () => {
    expect(groupingOf("name", "none")).toBe("off");
    expect(groupingOf(null, "none")).toBe("off");
  });

  it("maps the grouped sorts to their picker value", () => {
    expect(groupingOf("name", "letter")).toBe("letter");
    expect(groupingOf("first_release_date", "letter")).toBe("year");
    expect(groupingOf("platform_id", "letter")).toBe("platform");
  });

  it("has no value for a sort the picker does not offer", () => {
    expect(groupingOf("fs_size_bytes", "letter")).toBeNull();
    expect(groupingOf(null, "letter")).toBeNull();
  });
});

describe("groupingChoice", () => {
  it("turns headers off and keeps the sort", () => {
    expect(groupingChoice("off")).toEqual({ groupBy: "none", orderBy: null });
  });

  it("sets headers on and the sort that groups that way", () => {
    expect(groupingChoice("letter")).toEqual({
      groupBy: "letter",
      orderBy: "name",
    });
    expect(groupingChoice("year")).toEqual({
      groupBy: "letter",
      orderBy: "first_release_date",
    });
    expect(groupingChoice("platform")).toEqual({
      groupBy: "letter",
      orderBy: "platform_id",
    });
  });

  it("round-trips through groupingOf", () => {
    const choices: Grouping[] = ["letter", "year", "platform"];
    for (const choice of choices) {
      const { groupBy, orderBy } = groupingChoice(choice);
      expect(groupingOf(orderBy, groupBy)).toBe(choice);
    }
  });
});

describe("groupingOptions", () => {
  it("offers every grouping across platforms", () => {
    expect(groupingOptions(false).map((o) => o.id)).toEqual([
      "off",
      "letter",
      "year",
      "platform",
    ]);
  });

  it("drops platform inside a single platform", () => {
    expect(groupingOptions(true).map((o) => o.id)).toEqual([
      "off",
      "letter",
      "year",
    ]);
  });
});
