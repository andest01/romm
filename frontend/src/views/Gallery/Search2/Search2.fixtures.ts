import type { Platform } from "@/stores/platforms";
import { platformFixture } from "@/utils/platform.fixtures";
import { search2FixturesDetails } from "@/views/Gallery/Search2/Search2.fixtures.details";
import type { Search2Params } from "@/views/Gallery/Search2/Search2.interface";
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

const SEARCH2_FIXTURES_PLATFORM_SLUGS = [
  "n64",
  "psx",
  "gba",
  "genesis-slash-megadrive",
] as const;

export const SEARCH2_FIXTURES_PLATFORM_MODELS: readonly Platform[] =
  SEARCH2_FIXTURES_PLATFORMS.map((name, index) =>
    platformFixture({
      id: index + 1,
      name,
      slug: SEARCH2_FIXTURES_PLATFORM_SLUGS[index] ?? "platform",
      rom_count: 450,
    }),
  );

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
    platform_slug: SEARCH2_FIXTURES_PLATFORM_SLUGS[platformIndex] ?? "platform",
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
  ).map((name, index) =>
    search2FixturesDetails(search2FixturesRom(index + 1, name)),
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

function search2FixturesMatchesList(
  values: readonly string[],
  wanted: readonly string[] | null | undefined,
  logic: string | null | undefined,
): boolean {
  if (!wanted || wanted.length === 0) return true;
  if (logic === "all") return wanted.every((w) => values.includes(w));
  if (logic === "none") return !wanted.some((w) => values.includes(w));
  return wanted.some((w) => values.includes(w));
}

export function search2FixturesMatches(
  rom: Search2RomModel,
  params: Search2Params,
): boolean {
  const text = params.searchTerm?.trim().toLowerCase() ?? "";
  const platformIds = params.platformIds ?? [];
  const onPlatform =
    platformIds.length === 0 ||
    platformIds.includes(rom.platform_id) !==
      (params.platformsLogic === "none");
  return (
    (text === "" || (rom.name ?? "").toLowerCase().includes(text)) &&
    onPlatform &&
    search2FixturesMatchesList(
      rom.regions ?? [],
      params.selectedRegions,
      params.regionsLogic,
    )
  );
}

function search2FixturesPool(count: number): readonly Search2RomModel[] {
  const base = SEARCH2_FIXTURES_ROMS.length;
  if (count <= base) return SEARCH2_FIXTURES_ROMS.slice(0, count);
  return Array.from(
    { length: count },
    (_, index) =>
      SEARCH2_FIXTURES_ROMS[index] ??
      search2FixturesRom(
        index + 1,
        `${SEARCH2_FIXTURES_ROMS[index % base]?.name ?? "Game"} ${Math.floor(index / base) + 1}`,
      ),
  );
}

const SEARCH2_FIXTURES_COLLATOR = new Intl.Collator("en", {
  sensitivity: "base",
});

function search2FixturesByName(
  roms: readonly Search2RomModel[],
): Search2RomModel[] {
  return [...roms].sort((a, b) =>
    SEARCH2_FIXTURES_COLLATOR.compare(a.name ?? "", b.name ?? ""),
  );
}

export function search2FixturesCharIndex(
  roms: readonly Search2RomModel[],
): Record<string, number> {
  const index: Record<string, number> = {};
  roms.forEach((rom, position) => {
    const letter = (rom.name ?? "").charAt(0).toUpperCase();
    const label = /[A-Z]/.test(letter) ? letter : "#";
    index[label] ??= position;
  });
  return index;
}

export interface Search2FixturesSourceOptions {
  sections?: boolean;
}

export function search2FixturesSource(
  delayMs = 150,
  count = SEARCH2_FIXTURES_ROMS.length,
  { sections = false }: Search2FixturesSourceOptions = {},
): Search2StateSource {
  const sized = search2FixturesPool(count);
  const pool = sections ? search2FixturesByName(sized) : sized;
  const byId = new Map(pool.map((rom) => [rom.id, rom]));
  return {
    filterValues: (params, signal) =>
      search2FixturesAfter(delayMs, signal, () => {
        const scoped = pool.filter((rom) =>
          search2FixturesMatches(rom, {
            searchTerm: params.searchTerm ?? null,
            platformIds: params.platformIds ?? null,
            platformsLogic: params.platformsLogic ?? null,
          }),
        );
        return {
          regions: [...new Set(scoped.flatMap((rom) => rom.regions ?? []))],
          platforms: [...new Set(scoped.map((rom) => rom.platform_id))],
        };
      }),
    search: (params, signal) =>
      search2FixturesAfter(delayMs, signal, () => {
        const matches = pool.filter((rom) =>
          search2FixturesMatches(rom, params),
        );
        return {
          total: matches.length,
          char_index: sections ? search2FixturesCharIndex(matches) : {},
          rom_id_index: matches.map((rom) => rom.id),
          items: matches
            .slice(0, SEARCH2_STATE_SOURCE_WINDOW_SIZE)
            .map(search2FixturesDetails),
        };
      }),
    roms: (ids, signal) =>
      search2FixturesAfter(delayMs, signal, () =>
        ids.flatMap((id) => {
          const rom = byId.get(id);
          return rom ? [search2FixturesDetails(rom)] : [];
        }),
      ),
  };
}
