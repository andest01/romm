import { expect, userEvent, waitFor, within } from "storybook/test";
import * as Levels from "./tutorial.levels.stories";

type Story = typeof Levels.Levels;

const meta: typeof Levels.default = {
  ...Levels.default,
  title: "Search2/Search2.navigation/test/Levels",
};

export default meta;

const sizeTestFrame = async () => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(1440, 900).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

const hud = (canvasElement: HTMLElement) => {
  const element = canvasElement.querySelector<HTMLElement>(".tutorial-hud");
  if (!element) throw new Error("The stage has no HUD");
  return element;
};

const walkOutOf = async (room: HTMLElement, key: string) => {
  let last = document.activeElement;
  for (
    let press = 0;
    press < 20 && room.contains(document.activeElement);
    press++
  ) {
    last = document.activeElement;
    await userEvent.keyboard(key);
  }
  return last;
};

export const HeaderOnlySettlesOnChrome: Story = {
  args: { map: "headerOnly" },
  play: async ({ canvasElement }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Tile 1" }).focus();
    await walkOutOf(
      canvas.getByRole("region", { name: "List" }),
      "{ArrowRight}",
    );
    await expect(canvas.getByRole("button", { name: "Close" })).toHaveFocus();
    await waitFor(() =>
      expect(hud(canvasElement)).toHaveTextContent("entry ladder: chrome"),
    );
  },
};

export const HallOfMirrorsRemembersEachRoom: Story = {
  args: { map: "hallOfMirrors" },
  play: async ({ canvasElement }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const mirror = canvas.getByRole("region", { name: "Mirror" });
    const glass = canvas.getByRole("region", { name: "Glass" });
    within(mirror).getByRole("button", { name: "Two" }).focus();
    const leftFrom = await walkOutOf(mirror, "{ArrowRight}");
    await expect(
      within(glass).getByRole("button", { name: "One" }),
    ).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(leftFrom).toHaveFocus();
    await waitFor(() =>
      expect(hud(canvasElement)).toHaveTextContent("entry ladder: remembered"),
    );
  },
};

export const OneGiantAreaIsAllWalls: Story = {
  args: { map: "oneGiantArea" },
  play: async ({ canvasElement }) => {
    await sizeTestFrame();
    const canvas = within(canvasElement);
    const first = canvas.getByRole("button", { name: "Tile 1" });
    first.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(first).toHaveFocus();
    await waitFor(() =>
      expect(hud(canvasElement)).toHaveTextContent("Up: wall"),
    );
  },
};
