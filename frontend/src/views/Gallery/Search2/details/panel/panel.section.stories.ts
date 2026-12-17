import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, within } from "storybook/test";
import { RButton } from "@/lib";
import Search2DetailsPanelSection from "./panel.section.vue";

interface Search2DetailsPanelSectionStoryArgs {
  label: string;
  icon: string;
  action: boolean;
}

const meta: Meta<Search2DetailsPanelSectionStoryArgs> = {
  title: "Search2/details/panel/panel.section",
  args: {
    label: "Resume from state",
    icon: "mdi-content-save-outline",
    action: false,
  },
  argTypes: {
    label: { control: "text" },
    icon: {
      control: "select",
      options: [
        "mdi-content-save-outline",
        "mdi-cast",
        "mdi-sd",
        "mdi-cog-outline",
        "mdi-information-outline",
        "mdi-bookmark-multiple-outline",
      ],
    },
    action: { control: "boolean" },
  },
  render: (args) => ({
    components: { Search2DetailsPanelSection, RButton },
    setup: () => ({ args }),
    template: `
      <div style="max-width: 360px">
        <Search2DetailsPanelSection :icon="args.icon" :label="args.label">
          <template v-if="args.action" #action>
            <RButton variant="text" size="x-small" icon="mdi-close" aria-label="Close" />
          </template>
          <p style="margin: 0">Panel body content.</p>
        </Search2DetailsPanelSection>
      </div>`,
  }),
};

export default meta;
type Story = StoryObj<Search2DetailsPanelSectionStoryArgs>;

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("region", { name: args.label }),
    ).toBeInTheDocument();
  },
};

export const Stacked: Story = {
  render: () => ({
    components: { Search2DetailsPanelSection },
    template: `
      <div style="display: flex; flex-direction: column; gap: 20px; max-width: 360px">
        <Search2DetailsPanelSection icon="mdi-cast" label="Streaming">
          <p style="margin: 0">Session details.</p>
        </Search2DetailsPanelSection>
        <Search2DetailsPanelSection icon="mdi-cog-outline" label="Settings">
          <p style="margin: 0">Play preferences.</p>
        </Search2DetailsPanelSection>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("region")).toHaveLength(2);
    await expect(
      canvas.getByRole("region", { name: "Settings" }),
    ).toBeInTheDocument();
  },
};
