import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, userEvent, within } from "storybook/test";
import { computed, ref, watch } from "vue";
import type { LetterRange } from "@/composables/useGalleryVirtualItems";
import SectionTransport from "./SectionTransport.vue";

type LabelStyle = "letters" | "years" | "platforms";

interface Args {
  groupCount: number;
  currentIndex: number;
  labelStyle: LabelStyle;
}

const LETTERS = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const PLATFORMS: Record<string, string> = {
  "3do": "3DO Interactive Multiplayer",
  arcade: "Arcade",
  atari2600: "Atari 2600",
  dc: "Dreamcast",
  gb: "Game Boy",
  gba: "Game Boy Advance",
  gbc: "Game Boy Color",
  genesis: "Sega Genesis",
  n64: "Nintendo 64",
  nds: "Nintendo DS",
  nes: "Nintendo Entertainment System",
  ngc: "Nintendo GameCube",
  ps2: "PlayStation 2",
  psp: "PlayStation Portable",
  psx: "PlayStation",
  saturn: "Sega Saturn",
  sms: "Sega Master System",
  snes: "Super Nintendo Entertainment System",
  tg16: "TurboGrafx-16",
  wii: "Wii",
};

const PLATFORM_KEYS = Object.keys(PLATFORMS);

const MAX_GROUPS: Record<LabelStyle, number> = {
  letters: LETTERS.length,
  years: 40,
  platforms: PLATFORM_KEYS.length,
};

function sectionKey(style: LabelStyle, index: number): string {
  if (style === "letters") return LETTERS[index]!;
  if (style === "years") return String(1980 + index);
  return PLATFORM_KEYS[index]!;
}

function mockRanges(style: LabelStyle, count: number): LetterRange[] {
  const total = Math.min(Math.max(count, 1), MAX_GROUPS[style]);
  const ranges: LetterRange[] = [];
  let start = 0;
  for (let i = 0; i < total; i++) {
    const size = 5 + ((i * 37 + 11) % 240);
    ranges.push({ letter: sectionKey(style, i), start, end: start + size });
    start += size;
  }
  return ranges;
}

function labelFor(style: LabelStyle) {
  return (section: string) =>
    style === "platforms" ? (PLATFORMS[section] ?? section) : section;
}

const meta: Meta<Args> = {
  title: "Gallery/SectionTransport",
  parameters: { layout: "padded" },
  args: {
    groupCount: 15,
    currentIndex: 3,
    labelStyle: "years",
  },
  argTypes: {
    groupCount: { control: { type: "range", min: 1, max: 40, step: 1 } },
    currentIndex: { control: { type: "range", min: 0, max: 39, step: 1 } },
    labelStyle: {
      control: "select",
      options: ["letters", "years", "platforms"] satisfies LabelStyle[],
    },
  },
  render: (args) => ({
    components: { SectionTransport },
    setup() {
      const ranges = computed(() =>
        mockRanges(args.labelStyle, args.groupCount),
      );
      const label = computed(() => labelFor(args.labelStyle));
      const current = ref("");
      watch(
        () => [ranges.value, args.currentIndex] as const,
        ([list, index]) => {
          current.value = list[Math.min(index, list.length - 1)]?.letter ?? "";
        },
        { immediate: true },
      );
      function pick(section: string) {
        current.value = section;
      }
      return { ranges, label, current, pick };
    },
    template: `<SectionTransport :ranges="ranges" :current="current" :label="label" @pick="pick" />`,
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const combobox = canvas.getByRole("combobox");

    await step("forward steps to the next year", async () => {
      await userEvent.click(
        canvas.getByRole("button", { name: "Next section" }),
      );
      await expect(combobox).toHaveTextContent("1984");
    });

    await step("back returns to the year before", async () => {
      await userEvent.click(
        canvas.getByRole("button", { name: "Previous section" }),
      );
      await expect(combobox).toHaveTextContent("1983");
    });
  },
};
