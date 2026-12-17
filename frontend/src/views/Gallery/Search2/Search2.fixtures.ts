import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import {
  SEARCH2_STATE_SOURCE_WINDOW_SIZE,
  type Search2StateSource,
} from "@/views/Gallery/Search2/state/state.source";

export const SEARCH2_FIXTURES_PLATFORMS = [
  "Nintendo 64",
  "PlayStation",
  "Game Boy Advance",
  "Mega Drive",
] as const;

const SEARCH2_FIXTURES_TITLES = [
  "Star Courier",
  "Moss Knight",
  "Tidal Racer",
  "Lantern Hollow",
  "Brass Golem",
  "Cloud Harbor",
  "Ember Trail",
  "Quiet Orbit",
  "Paper Fortress",
  "Saltwind",
  "Clockwork Bay",
  "Neon Atoll",
  "Frost Relay",
  "Hollow Crown",
  "Pixel Meadow",
  "Iron Lagoon",
  "Comet Garden",
  "Velvet Circuit",
] as const;

const SEARCH2_FIXTURES_REGIONS = [
  ["USA"],
  ["Europe"],
  ["Japan"],
  ["USA", "Europe"],
];

const SEARCH2_FIXTURES_SERIES = [
  "",
  "Return to ",
  "Beyond ",
  "Legends of ",
  "Echoes of ",
  "Tales of ",
  "Rise of ",
  "Shadows of ",
  "Songs of ",
  "Dawn of ",
] as const;

const SEARCH2_FIXTURES_EDITIONS = [
  "",
  "Super ",
  "Neo ",
  "Ultra ",
  "Mega ",
  "Hyper ",
  "Turbo ",
  "Retro ",
  "Pocket ",
  "Grand ",
] as const;

export function search2FixturesRom(
  id: number,
  name = `Game ${id}`,
): Search2RomModel {
  const platformIndex = (id - 1) % SEARCH2_FIXTURES_PLATFORMS.length;
  return {
    id,
    name,
    fs_name_no_tags: name,
    platform_id: platformIndex + 1,
    platform_display_name:
      SEARCH2_FIXTURES_PLATFORMS[platformIndex] ??
      SEARCH2_FIXTURES_PLATFORMS[0],
    path_cover_small: null,
    regions:
      SEARCH2_FIXTURES_REGIONS[(id - 1) % SEARCH2_FIXTURES_REGIONS.length] ??
      [],
  };
}

export const SEARCH2_FIXTURES_ROMS: readonly Search2RomModel[] =
  SEARCH2_FIXTURES_EDITIONS.flatMap((edition) =>
    SEARCH2_FIXTURES_SERIES.flatMap((series) =>
      SEARCH2_FIXTURES_TITLES.map((title) => `${edition}${series}${title}`),
    ),
  ).map((name, index) => search2FixturesRom(index + 1, name));

const SEARCH2_FIXTURES_BY_ID = new Map(
  SEARCH2_FIXTURES_ROMS.map((rom) => [rom.id, rom]),
);

function search2FixturesAfter<T>(
  delayMs: number,
  signal: AbortSignal,
  value: () => T,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(value()), delayMs);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

export function search2FixturesSource(
  delayMs = 150,
  count = SEARCH2_FIXTURES_ROMS.length,
): Search2StateSource {
  const pool = SEARCH2_FIXTURES_ROMS.slice(0, count);
  return {
    search: (params, signal) =>
      search2FixturesAfter(delayMs, signal, () => {
        const text = params.searchTerm?.trim().toLowerCase() ?? "";
        const matches = pool.filter(
          (rom) => text === "" || (rom.name ?? "").toLowerCase().includes(text),
        );
        return {
          total: matches.length,
          char_index: {},
          rom_id_index: matches.map((rom) => rom.id),
          items: matches.slice(0, SEARCH2_STATE_SOURCE_WINDOW_SIZE),
        };
      }),
    roms: (ids, signal) =>
      search2FixturesAfter(delayMs, signal, () =>
        ids.flatMap((id) => {
          const rom = SEARCH2_FIXTURES_BY_ID.get(id);
          return rom ? [rom] : [];
        }),
      ),
  };
}
