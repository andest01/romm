import type { Search2CollectionModelSelected } from "@/views/Gallery/Search2/Search2.collectionModel";
import {
  type Search2RomModel,
  search2RomModelTitle,
} from "@/views/Gallery/Search2/Search2.romModel";

type Search2CollectionDetailsGamesId = Search2RomModel["id"];

export interface Search2CollectionDetailsGamesRow {
  readonly id: Search2CollectionDetailsGamesId;
  readonly title: string;
  readonly platform: string;
  readonly picked: boolean;
}

export function search2CollectionDetailsGamesMembers(
  selected: Search2CollectionModelSelected | null,
): readonly Search2CollectionDetailsGamesId[] {
  return selected?.kind === "regular" ? selected.collection.rom_ids : [];
}

export function search2CollectionDetailsGamesRows(
  roms: readonly Search2RomModel[],
  picked: ReadonlySet<Search2CollectionDetailsGamesId>,
): readonly Search2CollectionDetailsGamesRow[] {
  return roms
    .map((rom) => ({
      id: rom.id,
      title: search2RomModelTitle(rom),
      platform: rom.platform_display_name,
      picked: picked.has(rom.id),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function search2CollectionDetailsGamesKept(
  picked: ReadonlySet<Search2CollectionDetailsGamesId>,
  members: readonly Search2CollectionDetailsGamesId[],
): ReadonlySet<Search2CollectionDetailsGamesId> {
  const kept = [...picked].filter((id) => members.includes(id));
  return kept.length === picked.size ? picked : new Set(kept);
}

export interface Search2CollectionDetailsGamesBar {
  readonly count: number;
  readonly removeDisabled: boolean;
}

export function search2CollectionDetailsGamesBar(
  picked: ReadonlySet<Search2CollectionDetailsGamesId>,
  target: { readonly busy: boolean } | null,
): Search2CollectionDetailsGamesBar {
  return {
    count: picked.size,
    removeDisabled: picked.size === 0 || (target?.busy ?? true),
  };
}
