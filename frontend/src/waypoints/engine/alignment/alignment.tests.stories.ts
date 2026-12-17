import { expect, within } from "storybook/test";
import * as AlignmentStories from "./alignment.stories";

type Story = typeof AlignmentStories.Alignment;

const meta: typeof AlignmentStories.default = {
  ...AlignmentStories.default,
  title: "Waypoints/test/Engine/Alignment",
};

export default meta;

export const PicksTheNeighborLevelWithYou: Story = {
  args: { direction: "right", from: 300, candidates: 3 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Crossing lands on Area 3.",
    );
  },
};

export const WorksDownwardsToo: Story = {
  args: { direction: "down", from: 0, candidates: 2 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent(
      "Crossing lands on Area 1.",
    );
  },
};
