import { expect, waitFor, within } from "storybook/test";
import { focusFromInput } from "@/utils/autofocus";
import * as Script from "./Search2.layout.navigation.stories";

type Story = typeof Script.AreaMap;

const meta: typeof Script.default = {
  ...Script.default,
  title: "Search2/Search2.layout/test/Navigation with focusgroup",
  args: {
    ...Script.default.args,
    engine: "focusgroup",
    label: "Declared navigation (focusgroup)",
  },
  parameters: {
    ...Script.default.parameters,
    docs: {
      description: {
        component:
          "The same stories and plays as Navigation, on the declarative engine. Areas carry data-nav-* attributes generated from the matrix; the filters and the query's buttons use the native focusgroup attribute. One listener crosses only when the browser did not move focus. Pad keys are synthetic, so they fall back to script.",
      },
    },
  },
};

export default meta;

export const AreaMap: Story = { ...Script.AreaMap };
const { play: _comparedOnlyByEye, ...pixelGuessVsDeclared } =
  Script.PixelGuessVsDeclared;

export const PixelGuessVsDeclared: Story = {
  ...pixelGuessVsDeclared,
  parameters: {
    ...pixelGuessVsDeclared.parameters,
    docs: {
      description: {
        story:
          "For looking only. The pixel guess on the left installs a window-wide arrow listener, and focusgroup lets the browser try each arrow first, so that listener answers keys pressed on the right too.",
      },
    },
  },
};
export const DeclaredNeighbors: Story = { ...Script.DeclaredNeighbors };
export const AreaMemory: Story = { ...Script.AreaMemory };
export const EntryPoints: Story = { ...Script.EntryPoints };
export const MemorySurvivesReorder: Story = { ...Script.MemorySurvivesReorder };
export const Walls: Story = { ...Script.Walls };
export const BackLadder: Story = { ...Script.BackLadder };
export const YTogglesAdvancedSearch: Story = {
  ...Script.YTogglesAdvancedSearch,
};
export const AdvancedSearchHidden: Story = { ...Script.AdvancedSearchHidden };
export const EmptyArea: Story = { ...Script.EmptyArea };
export const PromptBar: Story = { ...Script.PromptBar };
export const GlidingFrame: Story = { ...Script.GlidingFrame };
export const VirtualPad: Story = { ...Script.VirtualPad };
export const PhoneCovered: Story = { ...Script.PhoneCovered };

export const WithoutNativeSupport: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A browser without focusgroup (Firefox, Safari today) leaves the key alone. The lab sees focus did not move and makes the move itself, so up and down through the filters still work.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const trusted = await import("vitest/browser")
      .then(({ userEvent }) => userEvent)
      .catch(() => null);
    if (!trusted) return;
    const canvas = within(canvasElement);
    const platform = canvas.getByRole("button", { name: "Platform" });
    platform.closest("[focusgroup]")?.setAttribute("focusgroup", "none");
    focusFromInput(platform);
    await trusted.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("button", { name: "Genre" })).toHaveFocus();
    await trusted.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("button", { name: "Year" })).toHaveFocus();
    await trusted.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("button", { name: "Genre" })).toHaveFocus();
  },
};

export const NativeMovesInsideArea: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Down inside the filters is handled by the browser's focusgroup: the lab never claims the key. At the bottom the browser does nothing, and the lab crosses on keyup.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const trusted = await import("vitest/browser")
      .then(({ userEvent }) => userEvent)
      .catch(() => null);
    if (!trusted) return;
    const canvas = within(canvasElement);
    const claimed: boolean[] = [];
    const watch = (event: KeyboardEvent) =>
      claimed.push(event.defaultPrevented);
    window.addEventListener("keydown", watch);
    try {
      focusFromInput(canvas.getByRole("button", { name: "Platform" }));
      await trusted.keyboard("{ArrowDown}");
      await expect(canvas.getByRole("button", { name: "Genre" })).toHaveFocus();
      await trusted.keyboard("{ArrowDown}");
      await expect(canvas.getByRole("button", { name: "Year" })).toHaveFocus();
      await expect(claimed).toEqual([false, false]);
      focusFromInput(canvas.getByRole("button", { name: "Reset" }));
      await trusted.keyboard("{ArrowDown}");
      await waitFor(() =>
        expect(canvas.getByTestId("lab-log")).toHaveTextContent("wall: down"),
      );
    } finally {
      window.removeEventListener("keydown", watch);
    }
  },
};
