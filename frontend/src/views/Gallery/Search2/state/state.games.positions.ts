import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type {
  Search2StateGamesWindowsIndex,
  Search2StateGamesWindowsPlaced,
} from "@/views/Gallery/Search2/state/state.games.windows";

export type Search2StateGamesPositions = ReadonlyMap<
  Search2RomModel["id"],
  Search2Position
>;

export function search2StateGamesPositionsIndex(
  index: Search2StateGamesWindowsIndex,
): Search2StateGamesPositions {
  return new Map(
    index.map((id, position) => [id, position] as const).reverse(),
  );
}

export function search2StateGamesPositionsMissing(
  positions: Search2StateGamesPositions,
  placed: Search2StateGamesWindowsPlaced,
): Search2StateGamesWindowsPlaced {
  const first = new Map(
    placed.map(([position, rom]) => [rom.id, position] as const).reverse(),
  );
  return placed.filter(
    ([position, rom]) =>
      !positions.has(rom.id) && first.get(rom.id) === position,
  );
}

export function search2StateGamesPositionsRom(
  byPosition: ReadonlyMap<Search2Position, Search2RomModel>,
  positions: Search2StateGamesPositions,
  id: Search2RomModel["id"] | null,
): Search2RomModel | null {
  if (id === null) return null;
  const position = positions.get(id);
  if (position === undefined) return null;
  return byPosition.get(position) ?? null;
}
