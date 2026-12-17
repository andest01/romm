import { expect, userEvent, waitFor, within } from "storybook/test";
import { defineComponent, markRaw } from "vue";
import { useSpatialNav } from "@/composables/useSpatialNav";
import { RButton } from "@/lib";
import { search2FixturesSource } from "@/views/Gallery/Search2/Search2.fixtures";
import Search2QueryContainer from "@/views/Gallery/Search2/query/query.container.vue";
import Search2Container from "@/views/Gallery/Search2/search2.container.vue";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";
import { useSearch2StateQuery } from "@/views/Gallery/Search2/state/state.query";
import * as Query from "./query.container.stories";

type Story = typeof Query.Container;

const meta: typeof Query.default = {
  ...Query.default,
  title: "Search2/query/query.container/test",
  args: { ...Query.default.args, delayMs: 0, count: 120 },
  globals: { input: "live", viewport: { value: "steamDeck" } },
};

export default meta;

const sizeTestFrame = async (width: number, height: number) => {
  const resized = await import("vitest/browser")
    .then(({ page }) => page.viewport(width, height).then(() => true))
    .catch(() => false);
  if (resized) await new Promise((done) => setTimeout(done, 50));
};

export const TypesAndClears: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole("searchbox", { name: "Search games" });
    const storeText = canvas.getByTestId("query-story-text");

    await step("The count reads the first search", async () => {
      await waitFor(() => expect(canvas.getByText("120 games")).toBeVisible());
    });

    await step("Typing writes the store's queryText", async () => {
      await userEvent.type(box, "moss");
      await expect(useSearch2StateQuery().queryText).toBe("moss");
      await expect(storeText).toHaveTextContent("moss");
    });

    await step("The clear button empties it", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
      await expect(useSearch2StateQuery().queryText).toBe("");
      await expect(box).toHaveValue("");
    });

    await step("The display toggle writes the store", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "List" }));
      await expect(canvas.getByTestId("query-story-display")).toHaveTextContent(
        "table",
      );
      await expect(
        canvas.getByRole("button", { name: "List" }),
      ).toHaveAttribute("aria-pressed", "true");
    });

    await step("The filter disc toggles the advanced search", async () => {
      const filters = canvas.getByRole("button", { name: "Filters" });
      await userEvent.click(filters);
      await expect(
        canvas.getByTestId("query-story-advanced"),
      ).toHaveTextContent("revealed");
      await expect(filters).toHaveAttribute("aria-pressed", "true");
    });
  },
};

const StubArea = markRaw(defineComponent({ template: "<div />" }));

const StubGames = markRaw(
  defineComponent({
    components: { RButton },
    template: `<RButton variant="text">Stub game</RButton>`,
  }),
);

export const ArrowsWalkTheControls: Story = {
  render: () => ({
    components: { Search2Container },
    setup() {
      useSpatialNav().install();
      useSearch2StateGames().setSource(search2FixturesSource(0, 40));
      return {
        areas: {
          query: Search2QueryContainer,
          advancedSearch: StubArea,
          games: StubGames,
          details: { gameDetails: StubArea, collectionDetails: StubArea },
        },
      };
    },
    template: `<div style="height:100vh"><Search2Container v-bind="areas" /></div>`,
  }),
  play: async ({ canvasElement, step }) => {
    await sizeTestFrame(1280, 800);
    const canvas = within(canvasElement);
    const box = canvas.getByRole("searchbox", { name: "Search games" });
    const filters = canvas.getByRole("button", { name: "Filters" });
    const displays = ["Small tiles", "Grid", "List"].map((name) =>
      canvas.getByRole("button", { name }),
    );

    await step("Left and Right move the caret inside the text", async () => {
      await userEvent.click(box);
      await userEvent.keyboard("ab{ArrowLeft}");
      await expect(box).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(box).toHaveFocus();
    });

    await step("Right at the text's edge walks every control", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(filters).toHaveFocus();
      for (const display of displays) {
        await userEvent.keyboard("{ArrowRight}");
        await expect(display).toHaveFocus();
      }
    });

    await step("Left walks back into the field", async () => {
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
      await expect(filters).toHaveFocus();
      await userEvent.keyboard("{ArrowLeft}");
      await expect(box).toHaveFocus();
    });

    await step("Down leaves the field and Up comes back", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() =>
        expect(canvas.getByRole("button", { name: "Stub game" })).toHaveFocus(),
      );
      await userEvent.keyboard("{ArrowUp}");
      await waitFor(() => expect(box).toHaveFocus());
    });
  },
};
