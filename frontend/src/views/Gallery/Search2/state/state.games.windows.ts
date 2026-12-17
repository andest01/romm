import type {
  Search2Position,
  Search2ResultSet,
  Search2RomWindows,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import { SEARCH2_STATE_SOURCE_WINDOW_SIZE } from "@/views/Gallery/Search2/state/state.source";

export const SEARCH2_STATE_GAMES_WINDOWS_MAX = 4;

export type Search2StateGamesWindowsStatuses =
  Search2RomWindows<Search2RomModel>["windows"];

export type Search2StateGamesWindowsIndex = Search2ResultSet["rom_id_index"];

export type Search2StateGamesWindowsPlaced = readonly (readonly [
  Search2Position,
  Search2RomModel,
])[];

export function search2StateGamesWindowsTotal(
  results: Search2ResultSet | null,
): number {
  return results?.total ?? results?.rom_id_index.length ?? 0;
}

export function search2StateGamesWindowsOffset(
  position: Search2Position,
): number {
  return (
    Math.floor(position / SEARCH2_STATE_SOURCE_WINDOW_SIZE) *
    SEARCH2_STATE_SOURCE_WINDOW_SIZE
  );
}

export function search2StateGamesWindowsPending(
  windows: Search2StateGamesWindowsStatuses,
): number {
  return Array.from(windows.values()).filter((status) => status === "pending")
    .length;
}

export function search2StateGamesWindowsRoom(
  windows: Search2StateGamesWindowsStatuses,
): number {
  return Math.max(
    0,
    SEARCH2_STATE_GAMES_WINDOWS_MAX - search2StateGamesWindowsPending(windows),
  );
}

export function search2StateGamesWindowsWanted(
  positions: Iterable<Search2Position>,
  total: number,
  windows: Search2StateGamesWindowsStatuses,
): readonly number[] {
  const offsets = Array.from(positions)
    .filter((position) => position >= 0 && position < total)
    .map(search2StateGamesWindowsOffset)
    .filter((offset) => {
      const status = windows.get(offset);
      return status === undefined || status === "failed";
    });
  return [...new Set(offsets)];
}

export function search2StateGamesWindowsIds(
  index: Search2StateGamesWindowsIndex,
  offset: number,
): Search2StateGamesWindowsIndex {
  return index.slice(offset, offset + SEARCH2_STATE_SOURCE_WINDOW_SIZE);
}

export function search2StateGamesWindowsPlace(
  index: Search2StateGamesWindowsIndex,
  offset: number,
  roms: readonly Search2RomModel[],
): Search2StateGamesWindowsPlaced {
  if (index.length === 0) {
    return roms.map((rom, i) => [offset + i, rom] as const);
  }
  const byId = new Map(roms.map((rom) => [rom.id, rom]));
  return search2StateGamesWindowsIds(index, offset).flatMap((id, i) => {
    const rom = byId.get(id);
    return rom === undefined ? [] : [[offset + i, rom] as const];
  });
}
