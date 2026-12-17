import { expect, userEvent, waitFor, within } from "storybook/test";
import { SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS } from "@/views/Gallery/Search2/details/collection-details/collection-details.a11y";
import * as Container from "./search2.container.stories";

type Story = typeof Container.Container;

const meta: typeof Container.default = {
  ...Container.default,
  title: "Search2/search2.container/test/Container",
  args: { delayMs: 20, count: 1800 },
  globals: { input: "live", viewport: { value: "steamDeck" } },
  parameters: {
    ...Container.default.parameters,
    ...SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS,
  },
};

export default meta;

const sizeTestFrame = async (width: number, height: number) => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(width, height).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

export const Harness: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);

    await step("The first search loads from the store", async () => {
      await waitFor(() => expect(canvas.getByText("1800 games")).toBeVisible());
      await expect(
        canvas.getByRole("button", { name: "Star Courier" }),
      ).toBeVisible();
    });

    await step("Every window loads at once", async () => {
      await waitFor(
        () =>
          expect(
            canvasElement.querySelectorAll(".search2-games-game"),
          ).toHaveLength(1800),
        { timeout: 5000 },
      );
      const tiles = canvasElement.querySelectorAll(".search2-games-game");
      await expect(tiles[tiles.length - 1]).toHaveTextContent(
        "Grand Dawn of Velvet Circuit",
      );
    });

    await step("Typing searches through the store", async () => {
      await userEvent.type(
        canvas.getByRole("searchbox", { name: "Search games" }),
        "moss",
      );
      await waitFor(() => expect(canvas.getByText("100 games")).toBeVisible(), {
        timeout: 5000,
      });
    });

    await step("Opening a game fills the details from the store", async () => {
      await userEvent.click(
        canvas.getByRole("button", { name: "Moss Knight" }),
      );
      await waitFor(() =>
        expect(
          canvas.getByRole("heading", { level: 2, name: "Moss Knight" }),
        ).toBeVisible(),
      );
    });

    await step("The header swaps to collections and back", async () => {
      const details = canvas.getByRole("complementary", { name: "Details" });
      const panel = within(details);
      await userEvent.click(panel.getByRole("button", { name: "Collections" }));
      await userEvent.click(
        panel.getByRole("combobox", { name: "Collection" }),
      );
      await userEvent.click(
        await within(document.body).findByRole("option", { name: "Backlog" }),
      );
      const backlog = await panel.findByRole("button", { name: /Backlog/ });
      await expect(backlog).toHaveAttribute("aria-pressed", "false");

      await userEvent.click(backlog);
      await waitFor(() =>
        expect(panel.getByRole("button", { name: /Backlog/ })).toHaveAttribute(
          "aria-pressed",
          "true",
        ),
      );

      await userEvent.click(
        await panel.findByRole("checkbox", { name: /Moss Knight/ }),
      );
      await userEvent.click(panel.getByRole("button", { name: "Remove" }));
      await waitFor(() =>
        expect(
          panel.queryByRole("checkbox", { name: /Moss Knight/ }),
        ).toBeNull(),
      );
      await expect(
        panel.getByRole("button", { name: /Backlog/ }),
      ).toHaveAttribute("aria-pressed", "false");

      await userEvent.click(panel.getByRole("button", { name: "Details" }));
      await expect(
        panel.getByRole("heading", { level: 2, name: "Moss Knight" }),
      ).toBeVisible();
    });

    await step("Escape walks the layout's back ladder", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(
          canvas.queryByRole("complementary", { name: "Details" }),
        ).toBeNull(),
      );
      const box = canvas.getByRole("searchbox", { name: "Search games" });
      box.focus();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(box).toHaveValue(""));
      await waitFor(() => expect(canvas.getByText("1800 games")).toBeVisible());
    });
  },
};
