import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  WAYPOINTS_TRANSITION,
  waypointsIsWall,
  type WaypointsTransition,
} from "@/waypoints/waypoints.events";
import * as Anatomy from "./tutorial.anatomy.stories";

type Story = typeof Anatomy.APress;

const meta: typeof Anatomy.default = {
  ...Anatomy.default,
  title: "Waypoints/test/Anatomy",
  args: { ...Anatomy.default.args, showLadder: true, showLog: true },
};

export default meta;

const sizeTestFrame = async () => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(1440, 900).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

const log = (canvasElement: HTMLElement) => {
  const hud = canvasElement.querySelector<HTMLElement>(".tutorial-hud");
  if (!hud) throw new Error("The stage has no HUD");
  return hud;
};

export const CrossingUsesTheEntryLadder: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const button = (name: string) => canvas.getByRole("button", { name });

    await step("Right from the bar lands on the marked control", async () => {
      button("View").focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(button("Play")).toHaveFocus();
      await waitFor(() =>
        expect(log(canvasElement)).toHaveTextContent("entry ladder: marked"),
      );
    });

    await step("Left from the bar skips the header's Close", async () => {
      button("Search").focus();
      await userEvent.keyboard("{ArrowLeft}");
      await expect(button("Nintendo 64")).toHaveFocus();
      await waitFor(() =>
        expect(log(canvasElement)).toHaveTextContent("entry ladder: content"),
      );
    });

    await step("A press with nothing that way is a wall", async () => {
      button("Search").focus();
      await userEvent.keyboard("{ArrowUp}");
      await waitFor(() =>
        expect(log(canvasElement)).toHaveTextContent("Up: wall"),
      );
    });
  },
};

export const UpFromContentReachesTheHeaderGroup: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const info = within(canvas.getByRole("region", { name: "Info" }));
    const header = within(info.getByRole("group", { name: "Info header" }));

    await step("Up from Rate crosses into info.chrome", async () => {
      info.getByRole("button", { name: "Rate" }).focus();
      await userEvent.keyboard("{ArrowUp}");
      await expect(header.getByRole("button", { name: "Close" })).toHaveFocus();
      await waitFor(() =>
        expect(log(canvasElement)).toHaveTextContent(
          "info.content → info.chrome, entered info.chrome",
        ),
      );
    });

    await step("Up from Share climbs to Rate, then crosses", async () => {
      info.getByRole("button", { name: "Share" }).focus();
      await userEvent.keyboard("{ArrowUp}");
      await expect(info.getByRole("button", { name: "Rate" })).toHaveFocus();
      await userEvent.keyboard("{ArrowUp}");
      await expect(header.getByRole("button", { name: "Close" })).toHaveFocus();
    });

    await step(
      "Down from Close returns to the remembered control",
      async () => {
        info.getByRole("button", { name: "Share" }).focus();
        header.getByRole("button", { name: "Close" }).focus();
        await userEvent.keyboard("{ArrowDown}");
        await expect(info.getByRole("button", { name: "Share" })).toHaveFocus();
        await waitFor(() =>
          expect(log(canvasElement)).toHaveTextContent(
            "entry ladder: remembered",
          ),
        );
      },
    );

    await step("Up from Close is a wall", async () => {
      header.getByRole("button", { name: "Close" }).focus();
      await userEvent.keyboard("{ArrowUp}");
      await expect(header.getByRole("button", { name: "Close" })).toHaveFocus();
      await waitFor(() =>
        expect(log(canvasElement)).toHaveTextContent("Up: wall"),
      );
    });

    await step("Right from a filter never lands on a header", async () => {
      canvas.getByRole("button", { name: "PlayStation" }).focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(document.activeElement?.textContent).not.toBe("Close");
    });
  },
};

export const TheMatrixPredictsTheLanding: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const hud = log(canvasElement);
    const info = within(canvas.getByRole("region", { name: "Info" }));

    await step("Before any visit, Info enters at its mark", async () => {
      await waitFor(() =>
        expect(hud).toHaveTextContent("info→ Playinfo.content · marked"),
      );
    });

    await step("After a visit, Info enters where you left it", async () => {
      info.getByRole("button", { name: "Share" }).focus();
      canvas.getByRole("button", { name: "View" }).focus();
      await waitFor(() =>
        expect(hud).toHaveTextContent("info→ Shareinfo.content · remembered"),
      );
      await userEvent.keyboard("{ArrowRight}");
      await expect(info.getByRole("button", { name: "Share" })).toHaveFocus();
    });

    await step("Inside Info, each zone shows its preference", async () => {
      await waitFor(() => expect(hud).toHaveTextContent("Inside info"));
      await expect(hud).toHaveTextContent("info.chrome#2Close");
      await expect(hud).toHaveTextContent("info.content#1");
    });
  },
};

export const TheMarksShowWhatIsRemembered: Story = {
  play: async ({ canvasElement }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const share = within(
      canvas.getByRole("region", { name: "Info" }),
    ).getByRole("button", { name: "Share" });
    share.focus();
    canvas.getByRole("button", { name: "View" }).focus();
    const states = await waitFor(() => {
      const value = share.getAttribute("data-tutorial-state");
      if (value === null || !value.includes("remembered")) {
        throw new Error("Share is not remembered yet");
      }
      return value.split(" ");
    });
    await expect(states).toEqual(
      expect.arrayContaining(["remembered", "lands"]),
    );
    await expect(
      canvasElement.querySelector(".tutorial-mark--remembered"),
    ).toBeNull();
    await expect(
      within(canvasElement).getByRole("button", { name: "Share" }),
    ).toBe(share);
    const sizes = new Set(
      [...canvasElement.querySelectorAll<HTMLElement>(".tutorial-control")].map(
        (control) => `${control.offsetWidth}x${control.offsetHeight}`,
      ),
    );
    await expect([...sizes]).toHaveLength(1);
  },
};

export const RegionsHoldHeaderGroups: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = canvas.getByRole("main", { name: "Classic" });
    const info = within(stage).getByRole("region", { name: "Info" });
    const header = within(info).getByRole("group", { name: "Info header" });
    await expect(
      within(header).getByRole("heading", { level: 2, name: "Info" }),
    ).toBeInTheDocument();
    await expect(
      within(header).getByRole("button", { name: "Close" }),
    ).toBeInTheDocument();
    await expect(
      within(info).getByRole("button", { name: "Play" }),
    ).toBeInTheDocument();
    await expect(
      canvas.queryByRole("complementary", { name: "What the engine sees" }),
    ).toBeNull();
  },
};

export const EveryPressIsATransition: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const info = within(canvas.getByRole("region", { name: "Info" }));
    const close = within(
      info.getByRole("group", { name: "Info header" }),
    ).getByRole("button", { name: "Close" });
    const heard: WaypointsTransition[] = [];
    const listen = (event: DocumentEventMap[typeof WAYPOINTS_TRANSITION]) =>
      heard.push(event.detail);
    document.addEventListener(WAYPOINTS_TRANSITION, listen);
    const next = async () => {
      await waitFor(() => expect(heard.length).toBeGreaterThan(0));
      const transition = heard.shift();
      if (!transition) throw new Error("No transition was heard");
      return transition;
    };

    await step("Up from Rate crosses zones and names its rung", async () => {
      info.getByRole("button", { name: "Rate" }).focus();
      await userEvent.keyboard("{ArrowUp}");
      const transition = await next();
      await expect(transition.input).toEqual({
        kind: "arrow",
        direction: "up",
      });
      await expect(transition.from.path).toBe("info.content");
      await expect(transition.to).toEqual({
        path: "info.chrome",
        element: close,
      });
      await expect(transition.rung).toBe("chrome");
      await expect(waypointsIsWall(transition)).toBe(false);
    });

    await step("Up from Close ends where it started: a wall", async () => {
      await userEvent.keyboard("{ArrowUp}");
      const transition = await next();
      await expect(transition.from.element).toBe(close);
      await expect(waypointsIsWall(transition)).toBe(true);
    });

    await step("F6 is a step, landing on an area", async () => {
      await userEvent.keyboard("{F6}");
      const transition = await next();
      await expect(transition.input).toEqual({ kind: "step", by: 1 });
      await expect(transition.rung).toBe("area");
    });

    document.removeEventListener(WAYPOINTS_TRANSITION, listen);
  },
};

export const EmptyRoomNeverTraps: Story = {
  args: { map: "emptyRoom" },
  play: async ({ canvasElement }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const empty = canvas.getByRole("region", { name: "Empty" });
    canvas.getByRole("button", { name: "L2" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(empty).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("button", { name: "R1" })).toHaveFocus();
  },
};
