import { describe, expect, it } from "vitest";
import {
  WAYPOINTS_ZONE_ATTRIBUTE,
  waypointsHeader,
  waypointsNeighbor,
  waypointsNeighbors,
  waypointsOrder,
  waypointsPath,
  waypointsPrefer,
  waypointsZoneMatrix,
} from "@/waypoints/waypoints.matrix";

describe("waypoints.matrix neighbors", () => {
  const room = [
    ["a", "b"],
    ["a", "c"],
  ] as const;

  it("steps past the cells an area spans to the next area", () => {
    expect(waypointsNeighbors(room, "a", "right")).toEqual(["b", "c"]);
    expect(waypointsNeighbors(room, "b", "down")).toEqual(["c"]);
  });

  it("finds no neighbor at the edge, which is a wall", () => {
    expect(waypointsNeighbor(room, "a", "left")).toBeNull();
    expect(waypointsNeighbor(room, "a", "down")).toBeNull();
  });

  it("prefers the area it came from", () => {
    expect(waypointsNeighbor(room, "a", "right")).toBe("b");
    expect(waypointsPrefer(waypointsNeighbors(room, "a", "right"), "c")).toBe(
      "c",
    );
  });

  it("falls back to the first neighbor when it came from elsewhere", () => {
    expect(waypointsPrefer(["b", "c"], "d")).toBe("b");
    expect(waypointsPrefer([], "d")).toBeNull();
  });

  it("orders by the given list, keeping only areas in the matrix", () => {
    expect(waypointsOrder(room, ["c", "x", "a", "b"])).toEqual(["c", "a", "b"]);
  });
});

describe("waypoints.matrix zones", () => {
  it("stacks the header over the content", () => {
    const zones = waypointsZoneMatrix(true);
    expect(waypointsNeighbor(zones, "content", "up")).toBe("chrome");
    expect(waypointsNeighbor(zones, "chrome", "down")).toBe("content");
    expect(waypointsNeighbor(zones, "chrome", "up")).toBeNull();
    expect(waypointsNeighbor(zones, "content", "right")).toBeNull();
  });

  it("has only content when an area has no header", () => {
    expect(waypointsZoneMatrix(false)).toEqual([["content"]]);
  });

  it("names a zone by its path", () => {
    expect(waypointsPath("info", "chrome")).toBe("info.chrome");
    expect(waypointsPath("info")).toBe("info");
  });
});

describe("waypoints.matrix header", () => {
  it("is a named group in the chrome zone", () => {
    expect(waypointsHeader("Filters header")).toEqual({
      role: "group",
      "aria-label": "Filters header",
      [WAYPOINTS_ZONE_ATTRIBUTE]: "chrome",
    });
  });
});
