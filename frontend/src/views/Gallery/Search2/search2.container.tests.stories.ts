import { expect, userEvent, waitFor, within } from "storybook/test";
import { SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS } from "@/views/Gallery/Search2/details/collection-details/collection-details.a11y";
import { useSearch2State } from "./Search2.state";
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

const frames = async (count: number) => {
  for (let i = 0; i < count; i++) {
    await new Promise<void>((done) => requestAnimationFrame(() => done()));
  }
};

export const DetailsFocus: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);
    const search2 = useSearch2State();
    const details = () =>
      canvas.queryByRole("complementary", { name: "Details" });
    const tile = await canvas.findByRole(
      "button",
      { name: "Star Courier" },
      { timeout: 5000 },
    );
    const first = search2.games.romAt(0);
    if (!first) throw new Error("no first game");

    await step("Opening with focus stay leaves focus on the tile", async () => {
      tile.focus();
      search2.openGame(first.id, { detailsFocus: "stay" });
      await waitFor(() => expect(details()).not.toBeNull());
      await frames(3);
      await expect(document.activeElement).toBe(tile);
    });

    await step("A later opening without a push follows again", async () => {
      search2.details.setDetailsStatus("hidden");
      await waitFor(() => expect(details()).toBeNull());
      tile.focus();
      search2.openGame(first.id);
      await waitFor(() => expect(details()).toHaveFocus());
    });
  },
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

    await step("Only the rendered games mount", async () => {
      const mounted = canvasElement.querySelectorAll(".search2-games-game");

      await expect(mounted.length).toBeGreaterThan(0);
      await expect(mounted.length).toBeLessThan(1800);
    });

    await step("Scrolling to the end loads the last game", async () => {
      const display = canvasElement.querySelector<HTMLElement>(
        ".search2-games__display",
      );
      if (!display) throw new Error("display did not render");

      display.scrollTop = display.scrollHeight;

      await waitFor(
        () =>
          expect(
            canvas.getByRole("button", {
              name: "Grand Dawn of Velvet Circuit",
            }),
          ).toBeInTheDocument(),
        { timeout: 5000 },
      );
      display.scrollTop = 0;
    });

    await step("Ctrl+End focuses the last game, unmounted or not", async () => {
      const first = await canvas.findByRole("button", { name: "Star Courier" });
      first.focus();

      await userEvent.keyboard("{Control>}{End}{/Control}");

      await waitFor(
        () =>
          expect(document.activeElement).toHaveAccessibleName(
            "Grand Dawn of Velvet Circuit",
          ),
        { timeout: 5000 },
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
        await canvas.findByRole("button", { name: "Moss Knight" }),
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
