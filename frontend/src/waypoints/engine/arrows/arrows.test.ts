import { afterEach, describe, expect, it } from "vitest";
import {
  popEscapable,
  pushEscapable,
} from "@/lib/overlays/RDialog/escapeStack";
import {
  waypointsEngineAligned,
  waypointsEngineArrowVerdict,
  waypointsEngineCaretAtEdge,
  waypointsEngineClaimsArrow,
  waypointsEngineDistance,
} from "@/waypoints/engine/arrows/arrows";

const rect = (top: number, left: number, size = 10) => ({
  top,
  left,
  bottom: top + size,
  right: left + size,
});

function mount(html: string): HTMLElement {
  document.body.innerHTML = html;
  const element = document.body.firstElementChild;
  if (!(element instanceof HTMLElement)) throw new Error("nothing mounted");
  return element;
}

function mountInput(value: string): HTMLInputElement {
  const input = mount(`<input value="${value}">`);
  if (!(input instanceof HTMLInputElement)) throw new Error("not an input");
  return input;
}

const press = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key, cancelable: true, ...init });

afterEach(() => {
  document.body.innerHTML = "";
});

describe("waypointsEngineCaretAtEdge", () => {
  const field = (value: string, start: number, end = start) => {
    const input = mountInput(value);
    input.setSelectionRange(start, end);
    return input;
  };

  it("is at the left edge only at the start", () => {
    expect(waypointsEngineCaretAtEdge(field("abc", 0), "left")).toBe(true);
    expect(waypointsEngineCaretAtEdge(field("abc", 1), "left")).toBe(false);
  });

  it("is at the right edge only at the end", () => {
    expect(waypointsEngineCaretAtEdge(field("abc", 3), "right")).toBe(true);
    expect(waypointsEngineCaretAtEdge(field("abc", 2), "right")).toBe(false);
  });

  it("is never at an edge with text selected", () => {
    expect(waypointsEngineCaretAtEdge(field("abc", 0, 3), "left")).toBe(false);
  });
});

describe("waypointsEngineClaimsArrow", () => {
  it("claims a plain arrow on a button", () => {
    const button = mount("<button>go</button>");
    expect(waypointsEngineClaimsArrow(press("ArrowDown"), button)).toBe("down");
  });

  it("ignores other keys, modified arrows and claimed arrows", () => {
    const button = mount("<button>go</button>");
    const claimed = press("ArrowUp");
    claimed.preventDefault();
    expect(waypointsEngineClaimsArrow(press("Enter"), button)).toBeNull();
    expect(
      waypointsEngineClaimsArrow(press("ArrowUp", { shiftKey: true }), button),
    ).toBeNull();
    expect(waypointsEngineClaimsArrow(claimed, button)).toBeNull();
  });

  it("leaves left and right to a text field until the caret reaches the edge", () => {
    const input = mountInput("abc");
    input.setSelectionRange(1, 1);
    expect(waypointsEngineClaimsArrow(press("ArrowLeft"), input)).toBeNull();
    input.setSelectionRange(0, 0);
    expect(waypointsEngineClaimsArrow(press("ArrowLeft"), input)).toBe("left");
  });

  it("claims up and down in an input but not in a textarea", () => {
    const input = mount("<input>");
    expect(waypointsEngineClaimsArrow(press("ArrowDown"), input)).toBe("down");
    const area = mount("<textarea></textarea>");
    expect(waypointsEngineClaimsArrow(press("ArrowDown"), area)).toBeNull();
  });
});

describe("waypointsEngineArrowVerdict", () => {
  it.each([
    ["<button>go</button>", "Enter", "notArrow"],
    ['<input value="abc">', "ArrowRight", "caret"],
    ["<textarea></textarea>", "ArrowUp", "multiline"],
    ["<select><option>a</option></select>", "ArrowDown", "widget"],
    ['<div role="slider" tabindex="0"></div>', "ArrowLeft", "widget"],
  ])("leaves %s alone for %s: %s", (html, key, kept) => {
    const element = mount(html);
    if (element instanceof HTMLInputElement) element.setSelectionRange(1, 1);
    expect(waypointsEngineArrowVerdict(press(key), element)).toEqual({
      claimed: false,
      kept,
    });
  });

  it("names a press another handler took and a modified press", () => {
    const button = mount("<button>go</button>");
    const taken = press("ArrowUp");
    taken.preventDefault();
    expect(waypointsEngineArrowVerdict(taken, button)).toEqual({
      claimed: false,
      kept: "claimedElsewhere",
    });
    expect(
      waypointsEngineArrowVerdict(press("ArrowUp", { altKey: true }), button),
    ).toEqual({ claimed: false, kept: "modified" });
  });

  it("names a control under an open overlay", () => {
    const button = mount("<button>go</button>");
    const panel = document.createElement("div");
    const entry = {
      close: () => undefined,
      persistent: false,
      panel: () => panel,
    };
    pushEscapable(entry);
    expect(waypointsEngineArrowVerdict(press("ArrowUp"), button)).toEqual({
      claimed: false,
      kept: "overlay",
    });
    popEscapable(entry);
    expect(waypointsEngineArrowVerdict(press("ArrowUp"), button)).toEqual({
      claimed: true,
      direction: "up",
    });
  });
});

describe("waypointsEngineDistance", () => {
  it("is zero inside the band and grows outside it", () => {
    expect(waypointsEngineDistance(rect(10, 0), "right", rect(0, 50, 40))).toBe(
      0,
    );
    expect(waypointsEngineDistance(rect(0, 0), "right", rect(50, 50))).toBe(45);
    expect(waypointsEngineDistance(rect(0, 0), "down", null)).toBe(Infinity);
  });
});

describe("waypointsEngineAligned", () => {
  it("picks the candidate whose band holds the centre", () => {
    expect(
      waypointsEngineAligned(rect(50, 0), "right", [
        { waypoint: "top", rect: rect(0, 100, 40) },
        { waypoint: "bottom", rect: rect(40, 100, 40) },
      ]),
    ).toBe("bottom");
  });

  it("measures across columns for up and down", () => {
    expect(
      waypointsEngineAligned(rect(100, 60), "up", [
        { waypoint: "left", rect: rect(0, 0, 40) },
        { waypoint: "right", rect: rect(0, 50, 40) },
      ]),
    ).toBe("right");
  });

  it("keeps the first on a tie and skips missing rects", () => {
    expect(
      waypointsEngineAligned(rect(0, 0), "right", [
        { waypoint: "gone", rect: null },
        { waypoint: "a", rect: rect(0, 20) },
        { waypoint: "b", rect: rect(0, 40) },
      ]),
    ).toBe("a");
  });

  it("is null with no candidates", () => {
    expect(waypointsEngineAligned(rect(0, 0), "left", [])).toBeNull();
  });
});
