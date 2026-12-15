import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { h, markRaw } from "vue";
import Search2Layout from "./Search2.layout.vue";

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
  if (!next?.classList.contains("search2-layout__frame")) {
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

const meta: Meta<typeof Search2Layout> = {
  title: "Search2/Search2.layout/Layout",
  component: Search2Layout,
  args: {
    query: section("query", "--r-color-brand-primary"),
    advancedSearch: section("advanced search", "--r-color-brand-secondary"),
    games: section("games", "--r-color-brand-accent"),
    advancedSearchStatus: "revealed",
    onWaypoint: fn(),
    onCloseAdvancedSearch: fn(),
  },
  argTypes: {
    advancedSearchStatus: {
      control: "inline-radio",
      options: ["revealed", "hidden"],
    },
    query: { control: false },
    advancedSearch: { control: false },
    games: { control: false },
  },
  parameters: { layout: "fullscreen" },
  globals: { input: "live" },
  render: (args) => {
    const [, updateArgs] = useArgs();
    return {
      components: { Search2Layout },
      setup: () => {
        const closeAdvancedSearch = () =>
          updateArgs({ advancedSearchStatus: "hidden" });
        return { args, closeAdvancedSearch };
      },
      template: `
        <div style="height:100vh">
          <Search2Layout v-bind="args" @close-advanced-search="closeAdvancedSearch" />
        </div>`,
    };
  },
};

export default meta;
type Story = StoryObj<typeof Search2Layout>;

export const Default: Story = {
  play: async ({ canvasElement, args, step }) => {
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

    await step("Pad triggers move the frame and thicken it", async () => {
      await withInput("pad", async () => {
        const query = canvas.getByRole("search");
        pad("rt");
        await expect(args.onWaypoint).toHaveBeenLastCalledWith("query");
        await waitFor(() => expect(frame(query).opacity).toBe("1"));
        await expect(corners(query).borderTopWidth).toBe("4px");
      });
    });
  },
};
