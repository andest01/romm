import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect } from "storybook/test";
import { defineComponent, h } from "vue";
import GameFactTileLayout from "./GameFactTile.layout.vue";

const Section = defineComponent({
  props: {
    label: { type: String, required: true },
    token: { type: String, required: true },
    width: { type: String, required: true },
    height: { type: String, required: true },
  },
  setup: (props) => () =>
    h(
      "div",
      {
        style: {
          display: "grid",
          placeItems: "center",
          width: props.width,
          height: props.height,
          fontSize: "var(--r-font-size-sm)",
          color: "var(--r-color-fg)",
          background: `color-mix(in srgb, var(${props.token}) 18%, transparent)`,
        },
      },
      props.label,
    ),
});

const meta: Meta<typeof GameFactTileLayout> = {
  title: "Gallery/GameFactTile.layout",
  component: GameFactTileLayout,
  globals: { viewport: { value: "mobile1" } },
};

export default meta;
type Story = StoryObj<typeof GameFactTileLayout>;

export const Default: Story = {
  render: () => ({
    components: { GameFactTileLayout, Section },
    template: `
      <GameFactTileLayout style="height: var(--r-list-row-h); padding: 0 var(--r-row-pad)">
        <template #picture><Section label="picture" token="--r-color-brand-primary" width="48px" height="64px" /></template>
        <template #title><Section label="title" token="--r-color-brand-secondary" width="100%" height="20px" /></template>
        <template #facts><Section label="facts" token="--r-color-brand-accent" width="60%" height="16px" /></template>
        <template #badges><Section label="badges" token="--r-color-fav" width="40%" height="16px" /></template>
      </GameFactTileLayout>`,
  }),
  play: async ({ canvasElement }) => {
    for (const area of ["picture", "title", "facts", "badges"]) {
      const cell = canvasElement.querySelector<HTMLElement>(
        `.game-fact-tile-layout__${area}`,
      );
      if (!cell) throw new Error(`${area} did not render`);
      await expect(getComputedStyle(cell).gridRowStart).toBe(area);
    }
  },
};
