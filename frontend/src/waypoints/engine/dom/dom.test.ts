import { afterEach, describe, expect, it } from "vitest";
import {
  waypointsEngineEntryOf,
  waypointsEngineFirstFocusable,
  waypointsEngineFocusIsFor,
  waypointsEngineFocusKeyOf,
  waypointsEngineInZone,
  waypointsEngineMarkedIn,
  waypointsEngineRememberedIn,
  waypointsEngineZoneElement,
  waypointsEngineZoneOf,
} from "@/waypoints/engine/dom/dom";

function area(html: string): HTMLElement {
  document.body.innerHTML = `<section>${html}</section>`;
  const section = document.querySelector("section");
  if (!section) throw new Error("nothing mounted");
  return section;
}

function find(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`missing ${selector}`);
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("waypoints engine zones", () => {
  const html = `
    <div data-waypoint-zone="chrome"><button id="sort">sort</button></div>
    <div data-waypoint-zone="content"><button id="tile">tile</button></div>`;

  it("tells chrome from content", () => {
    const root = area(html);
    expect(waypointsEngineZoneOf(find(root, "#sort"))).toBe("chrome");
    expect(waypointsEngineZoneOf(find(root, "#tile"))).toBe("content");
    expect(waypointsEngineInZone("chrome")(find(root, "#sort"))).toBe(true);
  });

  it("finds a zone element and the first focusable in a zone", () => {
    const root = area(html);
    expect(
      waypointsEngineZoneElement(root, "chrome")?.contains(find(root, "#sort")),
    ).toBe(true);
    expect(
      waypointsEngineFirstFocusable(root, waypointsEngineInZone("content"))?.id,
    ).toBe("tile");
  });
});

describe("waypointsEngineMarkedIn", () => {
  it("lands on the marked control, or the first control inside the mark", () => {
    const root = area(
      '<button>a</button><div data-waypoint-entry><button id="b">b</button></div>',
    );
    expect(waypointsEngineMarkedIn(root)?.id).toBe("b");
  });

  it("is null without a mark", () => {
    expect(waypointsEngineMarkedIn(area("<button>a</button>"))).toBeNull();
  });
});

describe("waypoints engine memory lookups", () => {
  it("reads the focus key of the nearest keyed ancestor inside the area", () => {
    const root = area(
      '<div data-focus-key="7"><button id="t">t</button></div>',
    );
    expect(waypointsEngineFocusKeyOf(find(root, "#t"), root)).toBe("7");
  });

  it("returns the remembered element while it is still there", () => {
    const root = area('<button id="t">t</button>');
    const element = find(root, "#t");
    expect(waypointsEngineRememberedIn({ element, key: null }, root)).toBe(
      element,
    );
  });

  it("finds a replaced element by its focus key", () => {
    const root = area(
      '<div data-focus-key="7"><button id="old">t</button></div>',
    );
    const element = find(root, "#old");
    root.innerHTML =
      '<div data-focus-key="7"><button id="new">t</button></div>';
    expect(waypointsEngineRememberedIn({ element, key: "7" }, root)?.id).toBe(
      "new",
    );
  });

  it("is null when nothing is remembered or the key is gone", () => {
    const root = area('<button id="t">t</button>');
    const element = find(root, "#t");
    root.innerHTML = "";
    expect(waypointsEngineRememberedIn(undefined, root)).toBeNull();
    expect(waypointsEngineRememberedIn({ element, key: "7" }, root)).toBeNull();
  });
});

describe("waypointsEngineFocusIsFor", () => {
  it("is true inside the root or when focus is lost, false elsewhere", () => {
    document.body.innerHTML =
      '<section><button id="in">in</button></section><button id="out">out</button>';
    const root = find(document.body, "section");
    expect(waypointsEngineFocusIsFor(root)).toBe(true);
    find(root, "#in").focus();
    expect(waypointsEngineFocusIsFor(root)).toBe(true);
    find(document.body, "#out").focus();
    expect(waypointsEngineFocusIsFor(root)).toBe(false);
    expect(waypointsEngineFocusIsFor(null)).toBe(false);
  });
});

describe("waypointsEngineEntryOf", () => {
  it("has no zone when the entry is the area itself", () => {
    const root = area('<button id="t">t</button>');
    expect(waypointsEngineEntryOf(root, root, "area").zone).toBeNull();
    expect(waypointsEngineEntryOf(root, find(root, "#t"), "content").zone).toBe(
      "content",
    );
  });
});
