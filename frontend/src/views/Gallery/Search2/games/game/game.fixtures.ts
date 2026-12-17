import type { ArgTypes } from "@storybook/vue3-vite";
import { fn } from "storybook/test";
import {
  SEARCH2_FIXTURES_PLATFORMS,
  search2FixturesRom,
} from "@/views/Gallery/Search2/Search2.fixtures";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2GamesGameProps } from "@/views/Gallery/Search2/games/games";

const search2GamesGameFixturesCover = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#7a5cff"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 4}" fill="#ffd166"/></svg>`,
  )}`;

export const SEARCH2_GAMES_GAME_FIXTURES_COVERS = {
  none: "",
  box: search2GamesGameFixturesCover(3, 4),
  square: search2GamesGameFixturesCover(1, 1),
  wide: search2GamesGameFixturesCover(16, 9),
} as const;

export type Search2GamesGameFixturesArgs = Omit<
  Search2GamesGameProps,
  "rom"
> & {
  name: string;
  fileName: string;
  platform: (typeof SEARCH2_FIXTURES_PLATFORMS)[number];
  cover: string;
  onOpen: (id: Search2RomModel["id"]) => void;
};

export function search2GamesGameFixturesRom(
  args: Search2GamesGameFixturesArgs,
): Search2RomModel {
  return {
    ...search2FixturesRom(1),
    name: args.name || null,
    fs_name_no_tags: args.fileName,
    platform_id: SEARCH2_FIXTURES_PLATFORMS.indexOf(args.platform) + 1,
    platform_display_name: args.platform,
    path_cover_small: args.cover || null,
  };
}

export const SEARCH2_GAMES_GAME_FIXTURES_ARGS: Search2GamesGameFixturesArgs = {
  name: "Moss Knight",
  fileName: "Moss Knight",
  platform: "Mega Drive",
  cover: "none",
  current: false,
  selected: false,
  onOpen: fn(),
};

export const SEARCH2_GAMES_GAME_FIXTURES_LONG_NAME =
  "Legends of the Brass Golem: The Complete Clockwork Bay Chronicles Anniversary Edition";

export const SEARCH2_GAMES_GAME_FIXTURES_ARG_TYPES: Partial<
  ArgTypes<Search2GamesGameFixturesArgs>
> = {
  name: {
    control: "text",
    description: "The display name. Empty falls back to the file name.",
  },
  fileName: {
    control: "text",
    description: "The file name without tags, shown when there is no name.",
  },
  platform: {
    control: "select",
    options: [...SEARCH2_FIXTURES_PLATFORMS],
  },
  cover: {
    control: "select",
    options: Object.keys(SEARCH2_GAMES_GAME_FIXTURES_COVERS),
    mapping: SEARCH2_GAMES_GAME_FIXTURES_COVERS,
    description: "The small cover, in a few shapes.",
  },
  current: {
    description:
      "The game open in details, marked with aria-current. Pressing is the :active toolbar state.",
  },
  selected: { description: "Part of the selection." },
};
