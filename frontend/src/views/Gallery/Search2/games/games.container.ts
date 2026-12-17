import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import type { Search2GamesProps } from "@/views/Gallery/Search2/games/games";
import Search2GamesGrid from "@/views/Gallery/Search2/games/grid/grid.vue";
import Search2GamesTable from "@/views/Gallery/Search2/games/table/table.vue";
import Search2GamesTile from "@/views/Gallery/Search2/games/tile/tile.vue";

export const SEARCH2_GAMES_CONTAINER_DISPLAYS: Search2GamesProps["displays"] = {
  tile: Search2GamesTile,
  grid: Search2GamesGrid,
  table: Search2GamesTable,
};

export function search2GamesContainerPositions(total: number): number[] {
  return Array.from({ length: total }, (_, position) => position);
}

export function search2GamesContainerRoms(
  total: number,
  romAt: (position: number) => Search2RomModel | null,
): Search2RomModel[] {
  const roms: Search2RomModel[] = [];
  for (let position = 0; position < total; position++) {
    const rom = romAt(position);
    if (rom) roms.push(rom);
  }
  return roms;
}
