import { describe, expect, it } from "vitest";
import {
  search2ContainerSearchTerm,
  search2ContainerToggled,
} from "./search2.container";

describe("search2ContainerSearchTerm", () => {
  it("trims the query", () => {
    expect(search2ContainerSearchTerm("  mario ")).toBe("mario");
  });

  it("sends no term for a blank query", () => {
    expect(search2ContainerSearchTerm("   ")).toBeNull();
  });
});

describe("search2ContainerToggled", () => {
  it("flips revealed and hidden", () => {
    expect(search2ContainerToggled("revealed")).toBe("hidden");
    expect(search2ContainerToggled("hidden")).toBe("revealed");
  });
});
