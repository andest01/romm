import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, userEvent, within } from "storybook/test";
import { ref } from "vue";
import { RIcon } from "@/lib";
import GameFactTile from "./GameFactTile.vue";
import { rom } from "./listRowFixture";

const meta: Meta<typeof GameFactTile> = {
  title: "Gallery/GameFactTile",
  component: GameFactTile,
  args: {
    rom: rom(),
    showPlatform: true,
    selectable: true,
    favorited: false,
  },
  argTypes: {
    selected: { control: false },
  },
  globals: { viewport: { value: "mobile1" } },
};

export default meta;
type Story = StoryObj<typeof GameFactTile>;

export const Default: Story = {
  render: (args) => ({
    components: { GameFactTile, RIcon },
    setup: () => {
      const selected = ref(false);
      return { args, selected };
    },
    template: `
      <GameFactTile
        v-bind="args"
        :selected="selected"
        style="height: var(--r-list-row-h)"
        @select="selected = !selected"
        @open="$event.preventDefault()"
      >
        <template #badges><RIcon icon="mdi-play-circle" size="14" /></template>
        <template #actions><RIcon icon="mdi-dots-vertical" size="18" /></template>
      </GameFactTile>`,
  }),
  play: async ({ canvasElement, step }) => {
    const tile = canvasElement.querySelector<HTMLElement>(".game-fact-tile");
    const check = canvasElement.querySelector<HTMLElement>(
      ".game-fact-tile__check",
    );
    if (!tile || !check) throw new Error("tile did not render");

    await step("The checkbox shows on hover and selects", async () => {
      await userEvent.hover(tile);
      await userEvent.click(check);
      await expect(tile).toHaveClass("game-fact-tile--selected");
    });

    await step("Pressing it again clears the selection", async () => {
      await userEvent.click(check);
      await expect(tile).not.toHaveClass("game-fact-tile--selected");
    });

    await step("The name stays a link to the game", async () => {
      const link = within(canvasElement).getByRole("link");
      await expect(link).toHaveAttribute("href", `/rom/${rom().id}`);
    });
  },
};

const tableRoms = [
  rom({ id: 1, name: "Chrono Trigger" }),
  rom({
    id: 2,
    name: "The Legend of Zelda: A Link to the Past & Four Swords (Europe) (En,Fr,De)",
    platform_display_name: "Game Boy Advance",
  }),
  rom({ id: 3, name: "Secret of Mana" }),
  rom({ id: 4, name: null, fs_name_no_ext: "Final Fantasy VI (Japan)" }),
  rom({ id: 5, name: "EarthBound" }),
];

export const InTable: Story = {
  render: (args) => ({
    components: { GameFactTile, RIcon },
    setup: () => {
      const selected = ref<ReadonlySet<number>>(new Set([3]));
      const toggle = (id: number) => {
        const next = new Set(selected.value);
        if (!next.delete(id)) next.add(id);
        selected.value = next;
      };
      return { args, roms: tableRoms, selected, toggle };
    },
    template: `
      <div role="grid" style="display: flex; flex-direction: column">
        <div v-for="(r, index) in roms" :key="r.id" role="row">
          <GameFactTile
            v-bind="args"
            :rom="r"
            :selected="selected.has(r.id)"
            :favorited="index === 1"
            role="gridcell"
            style="height: var(--r-list-row-h); border-bottom: 1px solid var(--r-color-border)"
            @select="toggle(r.id)"
            @open="$event.preventDefault()"
          >
            <template v-if="index === 0" #badges><RIcon icon="mdi-play-circle" size="14" /></template>
            <template #actions><RIcon icon="mdi-dots-vertical" size="18" /></template>
          </GameFactTile>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("gridcell")).toHaveLength(
      tableRoms.length,
    );
    await expect(canvas.getAllByRole("link")).toHaveLength(tableRoms.length);
  },
};
