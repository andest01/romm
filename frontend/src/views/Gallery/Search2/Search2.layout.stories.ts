import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { h, markRaw, reactive, watch } from "vue";
import type { Search2LayoutStatus } from "./Search2.layout";
import Search2Layout from "./Search2.layout.vue";
import { SEARCH2_DETAILS_VIEWS } from "./details/details";

const section = (label: string, token: string) =>
  markRaw(() =>
    h(
      "div",
      {
        class: "probe-section",
        style: {
          display: "flex",
          flexWrap: "wrap",
          alignContent: "center",
          justifyContent: "center",
          gap: "var(--r-space-2)",
          minHeight: "56px",
          position: "relative",
          zIndex: 10,
          padding: "var(--r-space-3)",
          color: "var(--r-color-fg)",
          background: `color-mix(in srgb, var(${token}) 18%, var(--r-color-bg))`,
        },
      },
      [1, 2, 3].map((n) =>
        h("button", { key: n, type: "button" }, `${label} ${n}`),
      ),
    ),
  );

const frameElement = (area: HTMLElement) => {
  const next = area.nextElementSibling;
  if (next?.classList.contains("search2-layout__frame") !== true) {
    throw new Error("the area has no frame beside it");
  }
  return next;
};

const frame = (area: HTMLElement) => getComputedStyle(frameElement(area));

const corners = (area: HTMLElement) =>
  getComputedStyle(frameElement(area), "::after");

const withInput = async (
  input: "mouse" | "key" | "pad",
  run: () => Promise<void>,
) => {
  const html = document.documentElement;
  const previous = html.dataset.input;
  html.dataset.input = input;
  try {
    await run();
  } finally {
    if (previous === undefined) delete html.dataset.input;
    else html.dataset.input = previous;
  }
};

const pad = (name: "lt" | "rt") =>
  window.dispatchEvent(
    new CustomEvent("gamepad:buttondown", { detail: { index: 0, name } }),
  );

const flick = (direction: "up" | "down" | "left" | "right") =>
  window.dispatchEvent(
    new CustomEvent("gamepad:rightstick", { detail: { index: 0, direction } }),
  );

const meta: Meta<typeof Search2Layout> = {
  title: "Search2/Search2.layout/test/Layout",
  component: Search2Layout,
  args: {
    query: section("query", "--r-color-brand-primary"),
    advancedSearch: section("advanced search", "--r-color-brand-secondary"),
    games: section("games", "--r-color-brand-accent"),
    details: {
      gameDetails: section("game details", "--r-color-brand-primary"),
      collectionDetails: section(
        "collection details",
        "--r-color-brand-secondary",
      ),
    },
    selectedDetail: "gameDetails",
    advancedSearchStatus: "revealed",
    detailsStatus: "hidden",
    queryText: "",
    onWaypoint: fn(),
    onClearQuery: fn(),
    onCloseAdvancedSearch: fn(),
    onCloseDetails: fn(),
  },
  argTypes: {
    advancedSearchStatus: {
      control: "inline-radio",
      options: ["revealed", "hidden"],
    },
    detailsStatus: {
      control: "inline-radio",
      options: ["revealed", "hidden"],
    },
    selectedDetail: {
      control: "inline-radio",
      options: SEARCH2_DETAILS_VIEWS,
    },
    query: { control: false },
    advancedSearch: { control: false },
    games: { control: false },
    details: { control: false },
    queryText: { control: false },
  },
  parameters: { layout: "fullscreen" },
  globals: { input: "live" },
  render: (args) => {
    const [, updateArgs] = useArgs();
    return {
      components: { Search2Layout },
      setup: () => {
        const statuses = reactive({
          advancedSearchStatus: args.advancedSearchStatus,
          detailsStatus: args.detailsStatus,
        });
        watch(
          () => [args.advancedSearchStatus, args.detailsStatus] as const,
          ([advancedSearchStatus, detailsStatus]) =>
            Object.assign(statuses, { advancedSearchStatus, detailsStatus }),
        );
        const set = (
          status: keyof typeof statuses,
          to: Search2LayoutStatus,
        ) => {
          statuses[status] = to;
          updateArgs({ [status]: to });
        };
        const flip = (status: keyof typeof statuses) =>
          set(status, statuses[status] === "revealed" ? "hidden" : "revealed");
        return {
          args,
          statuses,
          closeAdvancedSearch: () => set("advancedSearchStatus", "hidden"),
          closeDetails: () => set("detailsStatus", "hidden"),
          toggleAdvancedSearch: () => flip("advancedSearchStatus"),
          toggleDetails: () => flip("detailsStatus"),
        };
      },
      template: `
        <div style="height:100vh">
          <Search2Layout
            v-bind="{ ...args, ...statuses }"
            @close-advanced-search="closeAdvancedSearch"
            @close-details="closeDetails"
            @toggle-advanced-search="toggleAdvancedSearch"
            @toggle-details="toggleDetails"
          />
        </div>`,
    };
  },
};

export default meta;
type Story = StoryObj<typeof Search2Layout>;

const onTier = (tier: "xs" | "sm-and-down") =>
  document.documentElement.dataset.bp?.split(" ").includes(tier) ?? false;

const sizeTestFrame = async (width: number, height: number) => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(width, height).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

const panels = (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const games = canvasElement.querySelector<HTMLElement>(
    '[data-waypoint="games"]',
  );
  if (!games) throw new Error("the games area did not render");
  return {
    games,
    details: () => canvas.queryByRole("complementary", { name: "Details" }),
    advancedSearch: () =>
      canvas.queryByRole("complementary", { name: "Advanced search" }),
    close: () => canvas.queryByRole("button", { name: "Close" }),
  };
};

export const Default: Story = {
  play: async ({ canvasElement, args, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);

    await step("Each area is a landmark", async () => {
      await expect(canvas.getByRole("search")).toBeVisible();
      await expect(canvas.getByRole("region", { name: "Games" })).toBeVisible();
      if (args.advancedSearchStatus === "revealed") {
        await waitFor(() =>
          expect(
            canvas.getByRole("complementary", { name: "Advanced search" }),
          ).toBeVisible(),
        );
      }
    });

    await step("What drops into an area fills it, with no CSS", async () => {
      const games = canvas.getByRole("region", { name: "Games" });
      const filler = games.querySelector<HTMLElement>(".probe-section");
      if (!filler) throw new Error("games filler did not render");
      const area = games.getBoundingClientRect();
      const filled = filler.getBoundingClientRect();
      await expect(filled.width).toBeCloseTo(area.width, 0);
      await expect(filled.height).toBeCloseTo(area.height, 0);
    });

    await step("F6 walks the waypoints and reports each arrival", async () => {
      await userEvent.keyboard("{F6}");
      await expect(args.onWaypoint).toHaveBeenLastCalledWith("query");
      await userEvent.keyboard("{F6}");
      await expect(args.onWaypoint).toHaveBeenLastCalledWith(
        args.advancedSearchStatus === "revealed" ? "advancedSearch" : "games",
      );
    });

    await step(
      "The area holding focus wears the frame, over its content",
      async () => {
        const query = canvas.getByRole("search");
        const games = canvas.getByRole("region", { name: "Games" });
        if (args.advancedSearchStatus === "revealed") {
          await userEvent.keyboard("{F6}");
        }
        await expect(args.onWaypoint).toHaveBeenLastCalledWith("games");
        await userEvent.tab();
        await userEvent.tab();
        await expect(document.activeElement).toHaveTextContent("games 2");
        await expect(games.contains(document.activeElement)).toBe(true);
        await withInput("mouse", async () => {
          await waitFor(() => expect(frame(games).opacity).toBe("0"));
        });
        await withInput("key", async () => {
          await waitFor(() => expect(frame(games).opacity).toBe("1"));
          await expect(corners(games).borderTopWidth).toBe("3px");
          await waitFor(() =>
            expect(Number(getComputedStyle(query).opacity)).toBeLessThan(1),
          );
          await expect(frame(query).opacity).toBe("0");
        });
      },
    );

    await step("The right stick moves the frame and thickens it", async () => {
      await withInput("pad", async () => {
        const query = canvas.getByRole("search");
        flick("up");
        await expect(args.onWaypoint).toHaveBeenLastCalledWith("query");
        await waitFor(() => expect(frame(query).opacity).toBe("1"));
        await expect(corners(query).borderTopWidth).toBe("4px");
      });
    });
  },
};

export const DesktopBothOpen: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
  globals: { viewport: { value: "rommDesktopMd" } },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1024, 768);
    if (onTier("sm-and-down")) return;
    const { games, details, advancedSearch } = panels(canvasElement);

    await step("Both panels dock beside the games", async () => {
      await waitFor(() => expect(details()).toBeVisible());
      await expect(advancedSearch()).toBeVisible();
      await expect(games).toBeVisible();
      await expect(games.getBoundingClientRect().width).toBeGreaterThan(0);
    });

    await step(
      "Each panel has a header as tall as the query, with its own close",
      async () => {
        const query = within(canvasElement).getByRole("search");
        const queryHeight = query.getBoundingClientRect().height;
        for (const panel of [advancedSearch(), details()]) {
          if (!panel) throw new Error("a docked panel did not render");
          const header = panel.querySelector("header");
          if (!header) throw new Error("a docked panel has no header");
          await expect(header.getBoundingClientRect().height).toBeCloseTo(
            queryHeight,
            0,
          );
          await expect(
            within(header).getByRole("button", { name: "Close" }),
          ).toBeVisible();
        }
      },
    );
  },
};

export const TabletOneAtATime: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
  globals: { viewport: { value: "rommTabletSm" } },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(768, 1024);
    if (!onTier("sm-and-down") || onTier("xs")) return;
    const { games, details, advancedSearch, close } = panels(canvasElement);

    await step("Details covers the games and hides the filters", async () => {
      await waitFor(() => expect(details()).toBeVisible());
      await expect(advancedSearch()).toBeNull();
      await waitFor(() => expect(games).not.toBeVisible());
    });

    await step("Closing details brings the docked filters back", async () => {
      const button = close();
      if (!button) throw new Error("details has no close button");
      await userEvent.click(button);
      await waitFor(() => expect(details()).toBeNull());
      await waitFor(() => expect(advancedSearch()).toBeVisible());
      await waitFor(() => expect(games).toBeVisible());
    });
  },
};

export const PhoneOneAtATime: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
  globals: { viewport: { value: "rommPhoneXs" } },
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(390, 844);
    if (!onTier("xs")) return;
    const { games, details, advancedSearch, close } = panels(canvasElement);
    const closeTop = async () => {
      const button = close();
      if (!button) throw new Error("the cover has no close button");
      await userEvent.click(button);
    };

    await step("Details is on top", async () => {
      await waitFor(() => expect(details()).toBeVisible());
      await expect(advancedSearch()).toBeNull();
    });

    await step("Close peels details, then the filters", async () => {
      await closeTop();
      await waitFor(() => expect(advancedSearch()).toBeVisible());
      await waitFor(() => expect(games).not.toBeVisible());
      await closeTop();
      await waitFor(() => expect(games).toBeVisible());
    });
  },
};

const triggersPlay =
  (left: "Advanced search" | "Details", right: "Advanced search" | "Details") =>
  async ({
    canvasElement,
    step,
  }: {
    canvasElement: HTMLElement;
    step: (label: string, run: () => Promise<void>) => Promise<void> | void;
  }) => {
    await sizeTestFrame(1280, 800);
    if (onTier("sm-and-down")) return;
    const canvas = within(canvasElement);
    const panel = (name: string) => canvas.getByRole("complementary", { name });
    const tile = canvas.getByRole("button", { name: "games 2" });

    await withInput("pad", async () => {
      tile.focus();

      await step(`LT opens ${left} and focus goes in`, async () => {
        pad("lt");
        await waitFor(() => expect(panel(left)).toHaveFocus());
      });

      await step(`RT opens ${right} on top of that`, async () => {
        pad("rt");
        await waitFor(() => expect(panel(right)).toHaveFocus());
      });

      await step(
        "Each trigger closes its panel and hands focus back",
        async () => {
          pad("rt");
          await waitFor(() => expect(panel(left)).toHaveFocus());
          pad("lt");
          await waitFor(() => expect(tile).toHaveFocus());
        },
      );
    });
  };

export const TriggersToggleSidePanels: Story = {
  args: { advancedSearchStatus: "hidden", detailsStatus: "hidden" },
  globals: { viewport: { value: "steamDeck" } },
  play: triggersPlay("Advanced search", "Details"),
};

export const TriggersFollowReadingDirection: Story = {
  args: { advancedSearchStatus: "hidden", detailsStatus: "hidden" },
  globals: { viewport: { value: "steamDeck" } },
  decorators: [
    (): { template: string } => ({
      template: `<div dir="rtl" style="height:100vh"><story /></div>`,
    }),
  ],
  play: triggersPlay("Details", "Advanced search"),
};
