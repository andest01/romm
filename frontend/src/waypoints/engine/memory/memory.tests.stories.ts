import { expect, userEvent, waitFor, within } from "storybook/test";
import * as MemoryStories from "./memory.stories";

type Story = typeof MemoryStories.Memory;

const meta: typeof MemoryStories.default = {
  ...MemoryStories.default,
  title: "Waypoints/test/Engine/Memory",
};

export default meta;

const row = (canvasElement: HTMLElement, path: string) => {
  const cell = within(canvasElement).getByRole("cell", { name: path });
  const tr = cell.closest("tr");
  if (!tr) throw new Error(`no row for ${path}`);
  return tr;
};

export const RemembersEachAreaAndZone: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Sort" }));
    await userEvent.click(canvas.getByRole("button", { name: "Tile 3" }));
    await userEvent.click(canvas.getByRole("button", { name: "Lamp" }));
    await waitFor(() =>
      expect(row(canvasElement, "shelf")).toHaveTextContent("Tile 3"),
    );
    await expect(row(canvasElement, "shelf.chrome")).toHaveTextContent("Sort");
    await expect(row(canvasElement, "desk")).toHaveTextContent("Lamp");
  },
};

export const FocusKeysSurviveARerender: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Tile 4" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Re-render the shelf" }),
    );
    await waitFor(() =>
      expect(row(canvasElement, "shelf")).toHaveTextContent(
        "Tile 4 (gone)tile-4Tile 4",
      ),
    );
  },
};

export const WithoutKeysARerenderForgets: Story = {
  args: { focusKeys: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Tile 4" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Re-render the shelf" }),
    );
    await waitFor(() =>
      expect(row(canvasElement, "shelf")).toHaveTextContent("Tile 4 (gone)——"),
    );
  },
};

export const VanishedFocusReEntersTheArea: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Tile 2" }).focus();
    await userEvent.keyboard("{Delete}");
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        'Focus vanished in shelf; re-entered at "Sort".',
      ),
    );
    await expect(canvas.getByRole("button", { name: "Sort" })).toHaveFocus();
  },
};
