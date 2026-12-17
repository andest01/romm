import type { RomMetadataSchema } from "@/__generated__/models/RomMetadataSchema";
import {
  type Search2RomModel,
  search2RomModelTitle,
} from "@/views/Gallery/Search2/Search2.romModel";

const SEARCH2_FIXTURES_DETAILS_GENRES = [
  ["Adventure"],
  ["Racing"],
  ["Puzzle", "Platform"],
  ["Role-playing (RPG)"],
  ["Shooter", "Arcade"],
];

const SEARCH2_FIXTURES_DETAILS_STUDIOS = [
  "Lantern Works",
  "Brass Owl",
  "Tidepool Games",
  "Quiet Orbit Studio",
];

const SEARCH2_FIXTURES_DETAILS_MODES = [
  ["Single player"],
  ["Single player", "Multiplayer"],
  ["Co-operative", "Split screen"],
];

const SEARCH2_FIXTURES_DETAILS_PLAYERS = ["1", "1-2", "1-4"];

const SEARCH2_FIXTURES_DETAILS_LANGUAGES = [
  ["English"],
  ["English", "Japanese"],
  ["English", "French", "German"],
];

const pick = <T>(list: readonly T[], index: number, fallback: T): T =>
  list[index % list.length] ?? fallback;

function search2FixturesDetailsMetadatum(
  rom: Search2RomModel,
): RomMetadataSchema {
  const index = rom.id - 1;
  const studio = pick(SEARCH2_FIXTURES_DETAILS_STUDIOS, index, "");
  return {
    rom_id: rom.id,
    genres: pick(SEARCH2_FIXTURES_DETAILS_GENRES, index, []),
    franchises: index % 4 === 0 ? [search2RomModelTitle(rom)] : [],
    collections: [],
    companies: [studio],
    publishers: [pick(SEARCH2_FIXTURES_DETAILS_STUDIOS, index + 1, "")],
    developers: [studio],
    game_modes: pick(SEARCH2_FIXTURES_DETAILS_MODES, index, []),
    age_ratings: [],
    player_count: pick(SEARCH2_FIXTURES_DETAILS_PLAYERS, index, "1"),
    first_release_date: null,
    average_rating: null,
  };
}

export function search2FixturesDetails(rom: Search2RomModel): Search2RomModel {
  const index = rom.id - 1;
  const title = search2RomModelTitle(rom);
  return {
    ...rom,
    summary:
      index % 3 === 2
        ? null
        : `${title} is a ${rom.platform_display_name} game from the fixture library. Its details come from the in-memory source, so every field here is made up.`,
    languages: pick(SEARCH2_FIXTURES_DETAILS_LANGUAGES, index, []),
    metadatum: search2FixturesDetailsMetadatum(rom),
    hltb_metadata:
      index % 2 === 0
        ? {
            main_story: 36000 + index * 600,
            main_plus_extra: 54000 + index * 600,
            completionist: 90000 + index * 600,
          }
        : null,
  };
}
