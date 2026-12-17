import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref, shallowRef } from "vue";
import { useWaypointsEnginePanels } from "@/waypoints/engine/panels/panels";

function room() {
  document.body.innerHTML = `
    <main>
      <button id="query" data-waypoint="query">query</button>
      <aside data-waypoint="details"><button id="close">close</button></aside>
    </main>`;
  const revealed = ref(false);
  const goTo = vi.fn<(waypoint: string) => void>();
  const scope = effectScope();
  scope.run(() =>
    useWaypointsEnginePanels({
      root: shallowRef(document.querySelector("main")),
      order: ["query", "details"],
      panels: { details: revealed },
      waypointOf: (element) =>
        element?.closest("[data-waypoint]")?.getAttribute("data-waypoint") ??
        null,
      goTo,
      home: () => "query",
    }),
  );
  const button = (id: string) => {
    const found = document.getElementById(id);
    if (!(found instanceof HTMLElement)) throw new Error(`missing ${id}`);
    return found;
  };
  return { revealed, goTo, scope, button };
}

const flush = async () => {
  await nextTick();
  await nextTick();
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useWaypointsEnginePanels", () => {
  it("goes to a panel when it opens", async () => {
    const { revealed, goTo, scope } = room();
    revealed.value = true;
    await flush();
    expect(goTo).toHaveBeenCalledWith("details");
    scope.stop();
  });

  it("puts focus back where it was when the panel closes", async () => {
    const { revealed, scope, button } = room();
    button("query").focus();
    revealed.value = true;
    await flush();
    button("close").focus();
    button("close").remove();
    revealed.value = false;
    await flush();
    expect(document.activeElement?.id).toBe("query");
    scope.stop();
  });

  it("goes home when the earlier focus is gone", async () => {
    const { revealed, goTo, scope, button } = room();
    button("query").focus();
    revealed.value = true;
    await flush();
    button("query").remove();
    goTo.mockClear();
    revealed.value = false;
    await flush();
    expect(goTo).toHaveBeenCalledWith("query");
    scope.stop();
  });

  it("leaves focus alone when something still holds it", async () => {
    const { revealed, goTo, scope, button } = room();
    revealed.value = true;
    await flush();
    button("close").focus();
    goTo.mockClear();
    revealed.value = false;
    await flush();
    expect(goTo).not.toHaveBeenCalled();
    expect(document.activeElement?.id).toBe("close");
    scope.stop();
  });
});
