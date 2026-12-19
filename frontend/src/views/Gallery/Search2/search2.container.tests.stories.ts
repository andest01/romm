import { expect, userEvent, waitFor, within } from "storybook/test";
import { SEARCH2_COLLECTION_DETAILS_A11Y_PARAMETERS } from "@/views/Gallery/Search2/details/collection-details/collection-details.a11y";
import { search2GamesItemId } from "@/views/Gallery/Search2/games/games.list";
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

const cellsPerLine = (list: HTMLElement) =>
  list
    .querySelector(`#${search2GamesItemId(0)}`)
    ?.closest('[role="row"]')
    ?.querySelectorAll('[role="gridcell"]').length ?? 1;

const keyedPosition = (list: HTMLElement) =>
  Number(list.getAttribute("aria-activedescendant")?.split("-").at(-1));

const focused = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement : null;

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
    await canvas.findByRole(
      "button",
      { name: "Star Courier" },
      { timeout: 5000 },
    );
    const list = canvas.getByRole("grid", { name: "Games" });
    const first = search2.games.romAt(0);
    if (!first) throw new Error("no first game");

    await step("Opening with focus stay leaves focus on the list", async () => {
      list.focus();
      search2.openGame(first.id, { detailsFocus: "stay" });
      await waitFor(() => expect(details()).not.toBeNull());
      await frames(3);
      await expect(document.activeElement).toBe(list);
    });

    await step("A later opening without a push follows again", async () => {
      search2.details.setDetailsStatus("hidden");
      await waitFor(() => expect(details()).toBeNull());
      list.focus();
      search2.openGame(first.id);
      await waitFor(() => expect(details()).toHaveFocus());
    });
  },
};

export const DetailsRoundTrip: Story = {
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);
    const search2 = useSearch2State();
    await canvas.findByRole(
      "button",
      { name: "Star Courier" },
      { timeout: 5000 },
    );
    const list = canvas.getByRole("grid", { name: "Games" });
    const details = () =>
      canvas.getByRole("complementary", { name: "Details" });
    const first = search2.games.romAt(0);
    if (!first) throw new Error("no first game");
    search2.openGame(first.id, { detailsFocus: "stay" });
    await waitFor(() => expect(details()).toBeVisible());
    list.focus();
    await userEvent.keyboard("{ArrowRight}");
    const perLine = cellsPerLine(list);

    await step("Right from the last column enters the details", async () => {
      await userEvent.keyboard("{ArrowRight}".repeat(perLine));

      await waitFor(() => expect(details()).toContainElement(focused()));
    });

    await step("Left from the details returns to the games", async () => {
      await userEvent.keyboard("{ArrowLeft}");

      await waitFor(() => expect(document.activeElement).toBe(list));
    });

    await step("Right enters the details again", async () => {
      await userEvent.keyboard("{ArrowRight}");

      await waitFor(() => expect(details()).toContainElement(focused()));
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

    const list = canvas.getByRole("grid", { name: "Games" });
    const keyedAt = (position: number) =>
      waitFor(
        () =>
          expect(list).toHaveAttribute(
            "aria-activedescendant",
            search2GamesItemId(position),
          ),
        { timeout: 5000 },
      );

    await step("The first key lands on the first visible game", async () => {
      await canvas.findByRole("button", { name: "Star Courier" });
      list.focus();

      await userEvent.keyboard("{ArrowRight}");

      await keyedAt(0);
    });

    await step("Arrows move by item and by line", async () => {
      const perLine = cellsPerLine(list);

      await userEvent.keyboard("{ArrowRight}{ArrowDown}");

      await keyedAt(1 + perLine);
      await expect(document.activeElement).toBe(list);
    });

    await step("PageDown moves a screen of lines", async () => {
      const perLine = cellsPerLine(list);

      await userEvent.keyboard("{Home}{PageDown}");

      await waitFor(async () => {
        const position = keyedPosition(list);
        await expect(position).toBeGreaterThan(perLine);
        await expect(position % perLine).toBe(0);
      });
    });

    await step("End reaches the last game, unmounted or not", async () => {
      await userEvent.keyboard("{End}");

      await keyedAt(1799);
      await expect(
        canvas.getByRole("button", { name: "Grand Dawn of Velvet Circuit" }),
      ).toBeInTheDocument();
    });

    await step("Home returns to the first game", async () => {
      await userEvent.keyboard("{Home}");

      await keyedAt(0);
    });

    await step("Holding down keeps focus on the list", async () => {
      await userEvent.keyboard("{ArrowDown>30/}");

      await waitFor(() => expect(keyedPosition(list)).toBeGreaterThan(0));
      await expect(document.activeElement).toBe(list);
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

const pressBumper = (name: "lb" | "rb") => {
  const event = new CustomEvent("gamepad:buttondown", {
    cancelable: true,
    detail: { index: name === "lb" ? 4 : 5, name },
  });
  window.dispatchEvent(event);
  return event;
};

const expectHeadPinned = async (canvasElement: HTMLElement, label: string) => {
  const scroller = canvasElement.querySelector<HTMLElement>(
    ".search2-games__display",
  );
  if (!scroller) throw new Error("display did not render");
  await waitFor(() => {
    const head = canvasElement.querySelector(`[data-section-head="${label}"]`);
    if (!head) throw new Error(`no ${label} header`);
    const gap =
      head.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    return expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  });
};

export const SectionSkips: Story = {
  args: { sections: true, skipMotion: "cut" },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);
    const search2 = useSearch2State();
    await waitFor(
      () =>
        expect(
          canvasElement.querySelector('[data-section-head="B"]'),
        ).not.toBeNull(),
      { timeout: 5000 },
    );
    const list = canvas.getByRole("grid", { name: "Games" });
    list.focus();

    await step(
      "RB skips to the next section and claims the press",
      async () => {
        const event = pressBumper("rb");

        await expect(event.defaultPrevented).toBe(true);
        await expectHeadPinned(canvasElement, "C");
        const position = keyedPosition(list);
        await expect(search2.games.romAt(position)?.name?.charAt(0)).toBe("C");
      },
    );

    await step("LB from a section's start goes to the one before", async () => {
      pressBumper("lb");

      await expectHeadPinned(canvasElement, "B");
    });

    await step(
      "A header's skip lands focus on the same skip in the next header",
      async () => {
        const head = within(
          await waitFor(() => {
            const found = canvasElement.querySelector<HTMLElement>(
              '[data-section-head="B"]',
            );
            if (!found) throw new Error("no B header");
            return found;
          }),
        );
        head.getByRole("button", { name: "Cut to C" }).focus();

        await userEvent.keyboard("{Enter}");

        await expectHeadPinned(canvasElement, "C");
        await waitFor(() =>
          expect(focused()?.closest("[data-section-head]")).toHaveAttribute(
            "data-section-head",
            "C",
          ),
        );
        await expect(focused()).toHaveAccessibleName("Cut to D");
        await expect(getComputedStyle(focused() ?? list).outlineStyle).toBe(
          "solid",
        );
      },
    );
  },
};
