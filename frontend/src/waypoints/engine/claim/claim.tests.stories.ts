import { expect, userEvent, waitFor, within } from "storybook/test";
import * as ClaimStories from "./claim.stories";

type Story = typeof ClaimStories.Claim;

const meta: typeof ClaimStories.default = {
  ...ClaimStories.default,
  title: "Waypoints/test/Engine/Claim",
};

export default meta;

export const TextFieldKeepsArrowsUntilTheEdge: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: "Text field" });
    if (!(field instanceof HTMLInputElement)) throw new Error("not an input");
    field.focus();
    field.setSelectionRange(3, 3);
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "left alone, because the caret is not at the edge",
      ),
    );
    field.setSelectionRange(0, 0);
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "waypoints takes it and moves left",
      ),
    );
  },
};

export const OverlayKeepsArrowsFromWhatIsUnderIt: Story = {
  args: { overlay: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "Share" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "an overlay is open and this control is under it",
      ),
    );
  },
};
