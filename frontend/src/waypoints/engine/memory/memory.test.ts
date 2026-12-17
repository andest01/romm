import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, shallowRef } from "vue";
import { useWaypointsEngineMemory } from "@/waypoints/engine/memory/memory";

function room() {
  document.body.innerHTML = `
    <main>
      <section data-waypoint="games" tabindex="-1">
        <div data-waypoint-zone="chrome"><button id="sort">sort</button></div>
        <div data-focus-key="7"><button id="tile">tile</button></div>
      </section>
    </main>`;
  const root = shallowRef(document.querySelector("main"));
  const lost = vi.fn<(waypoint: string) => void>();
  const scope = effectScope();
  const memory = scope.run(() =>
    useWaypointsEngineMemory(root, {
      waypointOf: (element) =>
        element?.closest("[data-waypoint]")?.getAttribute("data-waypoint") ??
        null,
      elementOf: (waypoint) =>
        document.querySelector<HTMLElement>(`[data-waypoint="${waypoint}"]`),
      lost,
    }),
  );
  if (!memory) throw new Error("no memory");
  const button = (id: string) => {
    const found = document.getElementById(id);
    if (!(found instanceof HTMLElement)) throw new Error(`missing ${id}`);
    return found;
  };
  return { memory, lost, scope, button };
}

const settle = () => new Promise((done) => setTimeout(done));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useWaypointsEngineMemory", () => {
  it("remembers the last focus per waypoint and per zone", () => {
    const { memory, button, scope } = room();
    button("sort").focus();
    button("tile").focus();
    expect(memory.recall("games")?.element.id).toBe("tile");
    expect(memory.recall("games")?.key).toBe("7");
    expect(memory.recall("games.content")?.element.id).toBe("tile");
    expect(memory.recall("games.chrome")?.element.id).toBe("sort");
    scope.stop();
  });

  it("forgets nothing when the area itself takes focus", () => {
    const { memory, scope } = room();
    document.querySelector<HTMLElement>("[data-waypoint]")?.focus();
    expect(memory.recall("games")).toBeUndefined();
    scope.stop();
  });

  it("reports the waypoint when the focused element disappears", async () => {
    const { lost, button, scope } = room();
    const tile = button("tile");
    tile.focus();
    tile.remove();
    await settle();
    expect(lost).toHaveBeenCalledWith("games");
    scope.stop();
  });
});
