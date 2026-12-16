import { expect, userEvent, waitFor, within } from "storybook/test";
import * as Container from "./search2.container.stories";

type Story = typeof Container.Container;

const meta: typeof Container.default = {
  ...Container.default,
  title: "Search2/search2.container/test/Container",
  args: { delayMs: 20 },
  globals: { input: "live", viewport: { value: "steamDeck" } },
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
        canvas.getByRole("button", { name: /^Star Courier / }),
      ).toBeVisible();
    });

    await step("Scrolling down loads later windows by id", async () => {
      const tiles =
        canvasElement.querySelectorAll<HTMLElement>(".harness-tile");
      const last = tiles[tiles.length - 1];
      last?.scrollIntoView();
      await waitFor(() => expect(last).toHaveAttribute("aria-busy", "false"));
      await expect(last).toHaveTextContent("Grand Dawn of Velvet Circuit");
    });

    await step("Typing searches through the store", async () => {
      await userEvent.type(
        canvas.getByRole("searchbox", { name: "Search games" }),
        "moss",
      );
      await waitFor(() => expect(canvas.getByText("100 games")).toBeVisible());
    });

    await step("Opening a game fills the details from the store", async () => {
      await userEvent.click(
        canvas.getByRole("button", { name: /^Moss Knight / }),
      );
      await waitFor(() =>
        expect(
          canvas.getByRole("article", { name: "Game details" }),
        ).toHaveTextContent("Moss Knight"),
      );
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
