import { describe, expect, it } from "vitest";
import {
  type Search2GamesKeyFrom,
  search2GamesAim,
  search2GamesMove,
} from "./games.keys";

const layout = { romCount: 10, perLine: 4, pageLines: 2 };

const from = (
  position: number,
  aim: number | null = null,
): Search2GamesKeyFrom => ({
  position,
  aim,
});

describe("search2GamesMove", () => {
  it("moves one item left and right inside a line", () => {
    const left = search2GamesMove(from(5), "ArrowLeft", layout);
    const right = search2GamesMove(from(5), "ArrowRight", layout);

    expect([left, right]).toEqual([
      { kind: "move", position: 4 },
      { kind: "move", position: 6 },
    ]);
  });

  it("leaves from either end of a full line", () => {
    const left = search2GamesMove(from(4), "ArrowLeft", layout);
    const right = search2GamesMove(from(7), "ArrowRight", layout);

    expect([left, right]).toEqual([{ kind: "leave" }, { kind: "leave" }]);
  });

  it("leaves from the end of a short last line", () => {
    const move = search2GamesMove(from(9), "ArrowRight", layout);

    expect(move).toEqual({ kind: "leave" });
  });

  it("keeps the column moving up and down a line", () => {
    const up = search2GamesMove(from(6), "ArrowUp", layout);
    const down = search2GamesMove(from(2), "ArrowDown", layout);

    expect([up, down]).toEqual([
      { kind: "move", position: 2 },
      { kind: "move", position: 6 },
    ]);
  });

  it("clamps onto a short last line from a column it lacks", () => {
    const fromSix = search2GamesMove(from(6), "ArrowDown", layout);
    const fromSeven = search2GamesMove(from(7), "ArrowDown", layout);

    expect([fromSix, fromSeven]).toEqual([
      { kind: "move", position: 9 },
      { kind: "move", position: 9 },
    ]);
  });

  it("leaves from the first and last lines", () => {
    const up = search2GamesMove(from(1), "ArrowUp", layout);
    const down = search2GamesMove(from(8), "ArrowDown", layout);

    expect([up, down]).toEqual([{ kind: "leave" }, { kind: "leave" }]);
  });

  it("pages by the visible lines, clamped to the list", () => {
    const tall = { romCount: 40, perLine: 4, pageLines: 3 };

    const down = search2GamesMove(from(1), "PageDown", tall);
    const up = search2GamesMove(from(5), "PageUp", tall);
    const end = search2GamesMove(from(37), "PageDown", tall);

    expect([down, up, end]).toEqual([
      { kind: "move", position: 13 },
      { kind: "move", position: 1 },
      { kind: "stay" },
    ]);
  });

  it("goes to the first and last game on Home and End", () => {
    const home = search2GamesMove(from(6), "Home", layout);
    const end = search2GamesMove(from(6), "End", layout);

    expect([home, end]).toEqual([
      { kind: "move", position: 0 },
      { kind: "move", position: 9 },
    ]);
  });

  it("returns to the aimed column after clamping onto a short line", () => {
    const down = search2GamesMove(from(7, 3), "ArrowDown", layout);
    const up = search2GamesMove(from(9, 3), "ArrowUp", layout);

    expect([down, up]).toEqual([
      { kind: "move", position: 9 },
      { kind: "move", position: 7 },
    ]);
  });

  it("leaves an empty list", () => {
    const move = search2GamesMove(from(0), "ArrowDown", {
      ...layout,
      romCount: 0,
    });

    expect(move).toEqual({ kind: "leave" });
  });
});

describe("search2GamesAim", () => {
  it("aims at the column a vertical run started from", () => {
    const first = search2GamesAim("ArrowDown", from(7), 4);
    const next = search2GamesAim("ArrowUp", from(9, 3), 4);

    expect([first, next]).toEqual([3, 3]);
  });

  it("drops the aim on keys that move sideways or to an end", () => {
    const right = search2GamesAim("ArrowRight", from(5, 3), 4);
    const home = search2GamesAim("Home", from(5, 3), 4);

    expect([right, home]).toEqual([null, null]);
  });
});
