import { expect, userEvent, waitFor, within } from "storybook/test";
import { PAD_BUTTON } from "@/composables/useGamepad";
import { buttonsHolding, gamepadFixture } from "@/utils/gamepad.fixtures";
import * as Playground from "./Search2.layout.playground.stories";

type Story = typeof Playground.Playground;

const meta: typeof Playground.default = {
  ...Playground.default,
  title: "Search2/Search2.layout/test/Playground",
  globals: { input: "live" },
};

export default meta;

const sizeTestFrame = async (width: number, height: number) => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(width, height).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

const onTier = (tier: "xs" | "sm-and-down") =>
  document.documentElement.dataset.bp?.split(" ").includes(tier) ?? false;

const pad = (name: "lt" | "rt") =>
  window.dispatchEvent(
    new CustomEvent("gamepad:buttondown", { detail: { index: 0, name } }),
  );

const withPad = async (run: () => Promise<void>) => {
  const html = document.documentElement;
  const previous = html.dataset.input;
  html.dataset.input = "pad";
  try {
    await run();
  } finally {
    if (previous === undefined) delete html.dataset.input;
    else html.dataset.input = previous;
  }
};

const gameDetails = (canvasElement: HTMLElement) =>
  within(canvasElement).queryByRole("article", { name: "Game details" });

export const Desktop: Story = {
  globals: { viewport: { value: "steamDeck" } },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    if (onTier("sm-and-down")) return;
    const canvas = within(canvasElement);
    const tile = (name: string) =>
      canvas.getByRole("button", { name: new RegExp(`^${name} `) });

    await withPad(async () => {
      await step("Arrows move through the grid", async () => {
        tile("Star Courier").focus();
        await userEvent.keyboard("{ArrowRight}");
        await expect(tile("Moss Knight")).toHaveFocus();
      });

      await step(
        "A on a game opens its details and focus follows",
        async () => {
          await userEvent.keyboard("{Enter}");
          await waitFor(() =>
            expect(
              canvas.getByRole("complementary", { name: "Details" }),
            ).toHaveFocus(),
          );
          await expect(gameDetails(canvasElement)).toHaveTextContent(
            "Moss Knight",
          );
        },
      );

      await step("The details panel swaps to the collection view", async () => {
        await userEvent.click(
          canvas.getByRole("button", { name: "Add to collection" }),
        );
        await expect(gameDetails(canvasElement)).toBeNull();
        await expect(
          canvas.getByRole("article", { name: "Collection details" }),
        ).toHaveTextContent("Moss Knight");
        await userEvent.click(
          canvas.getByRole("button", { name: "Back to game" }),
        );
        await expect(gameDetails(canvasElement)).not.toBeNull();
      });

      await step(
        "RT closes details and hands focus back to the tile",
        async () => {
          pad("rt");
          await waitFor(() => expect(tile("Moss Knight")).toHaveFocus());
        },
      );

      await step(
        "LT opens the filters; filtering away the tile falls back to the games",
        async () => {
          pad("lt");
          await waitFor(() =>
            expect(
              canvas.getByRole("complementary", { name: "Advanced search" }),
            ).toHaveFocus(),
          );
          await userEvent.click(
            canvas.getByRole("checkbox", { name: "Nintendo 64" }),
          );
          await expect(canvas.getByText("450 games")).toBeVisible();
          pad("lt");
          await waitFor(() =>
            expect(canvas.getByRole("region", { name: "Games" })).toHaveFocus(),
          );
        },
      );
    });
  },
};

const coverPlay =
  (width: number, height: number, tier: () => boolean) =>
  async ({
    canvasElement,
    step,
  }: {
    canvasElement: HTMLElement;
    step: (label: string, run: () => Promise<void>) => Promise<void> | void;
  }) => {
    await sizeTestFrame(width, height);
    if (!tier()) return;
    const canvas = within(canvasElement);
    const tile = canvas.getByRole("button", { name: /^Tidal Racer / });

    await withPad(async () => {
      await step(
        "Opening a game covers the games with its details",
        async () => {
          tile.focus();
          await userEvent.keyboard("{Enter}");
          await waitFor(() =>
            expect(
              canvas.getByRole("complementary", { name: "Details" }),
            ).toHaveFocus(),
          );
          await waitFor(() => expect(tile).not.toBeVisible());
        },
      );

      await step("Close takes you back to the same tile", async () => {
        await userEvent.click(canvas.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(tile).toHaveFocus());
      });
    });
  };

export const Tablet: Story = {
  globals: { viewport: { value: "rommTabletSm" } },
  play: coverPlay(768, 1024, () => onTier("sm-and-down") && !onTier("xs")),
};

export const Phone: Story = {
  globals: { viewport: { value: "rommPhoneXs" } },
  play: coverPlay(390, 844, () => onTier("xs")),
};

const frames = async (count: number) => {
  for (let i = 0; i < count; i++) {
    await new Promise<void>((done) => requestAnimationFrame(() => done()));
  }
};

function fakeHardwarePad() {
  let current = gamepadFixture();
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => [current],
  });
  window.dispatchEvent(new Event("gamepadconnected"));
  const tap = async (overrides: Partial<Gamepad>) => {
    current = gamepadFixture(overrides);
    await frames(3);
    current = gamepadFixture();
    await frames(3);
  };
  return {
    press: (...held: number[]) => tap({ buttons: buttonsHolding(...held) }),
    flickRightStick: (x: number, y: number) => tap({ axes: [0, 0, x, y] }),
    unplug: () => Reflect.deleteProperty(navigator, "getGamepads"),
  };
}

export const HardwarePad: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Fakes the controller itself (navigator.getGamepads), not its events, so the play goes through the same poll loop a real pad does. Needs the Input toolbar on Live or Gamepad.",
      },
    },
  },
  globals: { viewport: { value: "steamDeck" } },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    if (onTier("sm-and-down")) return;
    const canvas = within(canvasElement);
    const tile = (name: string) =>
      canvas.getByRole("button", { name: new RegExp(`^${name} `) });
    const details = () =>
      canvas.getByRole("complementary", { name: "Details" });
    await frames(5);
    const pad = fakeHardwarePad();
    try {
      tile("Star Courier").focus();

      await step("The D-pad moves through the grid", async () => {
        await pad.press(PAD_BUTTON["dpad-right"]);
        await waitFor(() => expect(tile("Moss Knight")).toHaveFocus());
      });

      await step(
        "A opens the game, and focus follows into details",
        async () => {
          await pad.press(PAD_BUTTON.a);
          await waitFor(() => expect(details()).toHaveFocus());
          await expect(details()).toHaveTextContent("Moss Knight");
        },
      );

      await step(
        "The D-pad crosses from details back to the games",
        async () => {
          await pad.press(PAD_BUTTON["dpad-left"]);
          await waitFor(() =>
            expect(
              canvas.getByRole("region", { name: "Games" }),
            ).toContainElement(
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null,
            ),
          );
        },
      );

      await step("RT closes details", async () => {
        await pad.press(PAD_BUTTON.rt);
        await waitFor(() =>
          expect(
            canvas.queryByRole("complementary", { name: "Details" }),
          ).toBeNull(),
        );
      });

      await step("The right stick jumps up to the search box", async () => {
        await pad.flickRightStick(0, -1);
        await waitFor(() => expect(canvas.getByRole("search")).toHaveFocus());
      });

      await step(
        "LT opens the filters and closing hands focus back",
        async () => {
          const filters = () =>
            canvas.queryByRole("complementary", { name: "Advanced search" });
          await pad.press(PAD_BUTTON.lt);
          await waitFor(() => expect(filters()).toHaveFocus());
          await pad.press(PAD_BUTTON.lt);
          await waitFor(() => expect(filters()).toBeNull());
          await waitFor(() => expect(canvas.getByRole("search")).toHaveFocus());
        },
      );

      await step("Typing in the search box keeps focus there", async () => {
        const box = canvas.getByRole("searchbox", { name: "Search games" });
        box.focus();
        await userEvent.type(box, "moss");
        await frames(3);
        await expect(box).toHaveFocus();
        await userEvent.clear(box);
        await frames(3);
        await expect(box).toHaveFocus();
      });

      await step(
        "Up and down leave the search box; left and right stay with the caret",
        async () => {
          const box = canvas.getByRole("searchbox", { name: "Search games" });
          const games = canvas.getByRole("region", { name: "Games" });
          await userEvent.type(box, "ab");
          await userEvent.keyboard("{ArrowLeft}");
          await expect(box).toHaveFocus();
          await userEvent.keyboard("{ArrowRight}");
          await expect(box).toHaveFocus();
          await userEvent.keyboard("{ArrowRight}");
          await expect(
            canvas.getByRole("button", { name: "Filters" }),
          ).toHaveFocus();
          box.focus();
          await userEvent.keyboard("{ArrowDown}");
          await expect(games.contains(document.activeElement)).toBe(true);
          await userEvent.keyboard("{ArrowUp}");
          await expect(box).toHaveFocus();
          await userEvent.clear(box);
        },
      );

      await step("Right from a filter crosses into the games", async () => {
        const filters = () =>
          canvas.queryByRole("complementary", { name: "Advanced search" });
        const games = canvas.getByRole("region", { name: "Games" });
        await pad.press(PAD_BUTTON.lt);
        await waitFor(() => expect(filters()).toHaveFocus());
        await pad.press(PAD_BUTTON["dpad-down"]);
        await waitFor(() =>
          expect(
            canvas.getByRole("checkbox", { name: "Nintendo 64" }),
          ).toHaveFocus(),
        );
        await pad.press(PAD_BUTTON["dpad-right"]);
        await waitFor(() =>
          expect(canvas.getByRole("search")).toContainElement(
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null,
          ),
        );
        await pad.press(PAD_BUTTON.lt);
        await pad.press(PAD_BUTTON.lt);
        await waitFor(() => expect(filters()).toHaveFocus());
        await pad.press(PAD_BUTTON["dpad-down"]);
        await pad.press(PAD_BUTTON["dpad-down"]);
        const playStation = canvas.getByRole("checkbox", {
          name: "PlayStation",
        });
        await waitFor(() => expect(playStation).toHaveFocus());
        await pad.press(PAD_BUTTON.a);
        await waitFor(() => expect(playStation).toBeChecked());
        await frames(3);
        await expect(playStation).toHaveFocus();
        await pad.press(PAD_BUTTON.a);
        await waitFor(() => expect(playStation).not.toBeChecked());
        await frames(3);
        await expect(playStation).toHaveFocus();
        await pad.press(PAD_BUTTON["dpad-right"]);
        await waitFor(() =>
          expect(games.contains(document.activeElement)).toBe(true),
        );
        await pad.press(PAD_BUTTON.lt);
        await waitFor(() => expect(filters()).toBeNull());
      });

      await step("B closes the side panel holding focus", async () => {
        const filters = () =>
          canvas.queryByRole("complementary", { name: "Advanced search" });
        await pad.press(PAD_BUTTON.lt);
        await waitFor(() => expect(filters()).toHaveFocus());
        await pad.press(PAD_BUTTON["dpad-down"]);
        await pad.press(PAD_BUTTON.b);
        await waitFor(() => expect(filters()).toBeNull());
        await pad.press(PAD_BUTTON.rt);
        await waitFor(() => expect(details()).toHaveFocus());
        await userEvent.keyboard("{Escape}");
        await waitFor(() =>
          expect(
            canvas.queryByRole("complementary", { name: "Details" }),
          ).toBeNull(),
        );
      });

      await step("B in the games goes up to the search box", async () => {
        tile("Star Courier").focus();
        await pad.press(PAD_BUTTON.b);
        await waitFor(() =>
          expect(
            canvas.getByRole("searchbox", { name: "Search games" }),
          ).toHaveFocus(),
        );
      });

      await step(
        "Clear filters disables itself and hands focus to the first filter",
        async () => {
          const filters = () =>
            canvas.queryByRole("complementary", { name: "Advanced search" });
          await pad.press(PAD_BUTTON.lt);
          await waitFor(() => expect(filters()).toHaveFocus());
          const mega = canvas.getByRole("checkbox", { name: "Mega Drive" });
          await userEvent.click(mega);
          const clear = canvas.getByRole("button", { name: "Clear filters" });
          clear.focus();
          await pad.press(PAD_BUTTON.a);
          await waitFor(() => expect(clear).toBeDisabled());
          await waitFor(() =>
            expect(
              canvas.getByRole("checkbox", { name: "Nintendo 64" }),
            ).toHaveFocus(),
          );
          await pad.press(PAD_BUTTON.lt);
          await waitFor(() => expect(filters()).toBeNull());
        },
      );

      await step("B in the search box clears it", async () => {
        const box = canvas.getByRole("searchbox", { name: "Search games" });
        await userEvent.type(box, "moss");
        await expect(canvas.getByText("100 games")).toBeVisible();
        await pad.press(PAD_BUTTON.b);
        await waitFor(() => expect(box).toHaveValue(""));
        await expect(box).toHaveFocus();
        await expect(canvas.getByText("1800 games")).toBeVisible();
      });
    } finally {
      pad.unplug();
    }
  },
};
