import { expect, userEvent, waitFor, within } from "storybook/test";
import * as Real from "@/views/Gallery/Search2/Search2.layout.hud.stories";

type Story = typeof Real.BothPanelsOpen;

const meta: typeof Real.default = {
  ...Real.default,
  title: "Search2/Search2.layout.hud/test",
};

export default meta;

const hud = (canvasElement: HTMLElement) => {
  const element = canvasElement.querySelector<HTMLElement>(".tutorial-hud");
  if (!element) throw new Error("The story has no HUD");
  return element;
};

export const TheHudReadsTheRealEngine: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step("The matrix is the layout's own", async () => {
      for (const waypoint of ["query", "advancedSearch", "games", "details"]) {
        await waitFor(() =>
          expect(hud(canvasElement)).toHaveTextContent(waypoint),
        );
      }
    });

    await step("A labelled checkbox is named by its label", async () => {
      await waitFor(() =>
        expect(hud(canvasElement)).toHaveTextContent(
          "advancedSearch→ Nintendo 64",
        ),
      );
    });

    await step("Inside a panel, the HUD shows its header zone", async () => {
      const details = canvas.getByRole("complementary", { name: "Details" });
      within(details).getByRole("button", { name: "Close" }).focus();
      await waitFor(() =>
        expect(hud(canvasElement)).toHaveTextContent("Inside details"),
      );
      await expect(hud(canvasElement)).toHaveTextContent("details.chrome");
    });

    await step("A press is logged from the engine's own events", async () => {
      canvas.getByRole("searchbox", { name: "Search games" }).focus();
      await userEvent.keyboard("{F6}");
      await waitFor(() =>
        expect(hud(canvasElement)).toHaveTextContent(
          "F6: query.content → advancedSearch",
        ),
      );
    });
  },
};
