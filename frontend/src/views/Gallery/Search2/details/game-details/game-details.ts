import type { RomHLTBMetadata } from "@/__generated__/models/RomHLTBMetadata";
import type { InfoGridSection } from "@/components/GameDetails/InfoGrid.vue";
import {
  type Search2RomModel,
  search2RomModelTitle,
} from "@/views/Gallery/Search2/Search2.romModel";

export type Search2GameDetailsIcon =
  | "mdi-tag-outline"
  | "mdi-bookshelf"
  | "mdi-code-braces"
  | "mdi-domain"
  | "mdi-account-multiple-outline"
  | "mdi-account-group-outline"
  | "mdi-earth"
  | "mdi-translate";

interface Search2GameDetailsSectionSpec {
  readonly labelKey: string;
  readonly icon: Search2GameDetailsIcon;
  readonly items: (rom: Search2RomModel) => readonly string[] | undefined;
}

export const SEARCH2_GAME_DETAILS_SECTIONS: readonly Search2GameDetailsSectionSpec[] =
  [
    {
      labelKey: "rom.genres",
      icon: "mdi-tag-outline",
      items: (rom) => rom.metadatum?.genres,
    },
    {
      labelKey: "rom.franchises",
      icon: "mdi-bookshelf",
      items: (rom) => rom.metadatum?.franchises,
    },
    {
      labelKey: "rom.developers",
      icon: "mdi-code-braces",
      items: (rom) => rom.metadatum?.developers,
    },
    {
      labelKey: "rom.publishers",
      icon: "mdi-domain",
      items: (rom) => rom.metadatum?.publishers,
    },
    {
      labelKey: "rom.game-modes",
      icon: "mdi-account-multiple-outline",
      items: (rom) => rom.metadatum?.game_modes,
    },
    {
      labelKey: "rom.player-count",
      icon: "mdi-account-group-outline",
      items: (rom) =>
        [rom.metadatum?.player_count ?? ""].filter((count) => count !== ""),
    },
    {
      labelKey: "rom.regions",
      icon: "mdi-earth",
      items: (rom) => rom.regions,
    },
    {
      labelKey: "rom.languages",
      icon: "mdi-translate",
      items: (rom) => rom.languages,
    },
  ];

export interface Search2GameDetailsSection {
  readonly labelKey: string;
  readonly icon: Search2GameDetailsIcon;
  readonly items: readonly string[];
}

export interface Search2GameDetailsFacts {
  readonly title: string;
  readonly cover: Pick<Search2RomModel, "path_cover_small">;
  readonly platformName: string;
  readonly platformSlug: string | undefined;
  readonly platformFsSlug: string | undefined;
  readonly summary: string | null;
  readonly hltb: RomHLTBMetadata | null;
  readonly sections: readonly Search2GameDetailsSection[];
}

export function search2GameDetailsSections(
  rom: Search2RomModel,
): readonly Search2GameDetailsSection[] {
  return SEARCH2_GAME_DETAILS_SECTIONS.map(({ labelKey, icon, items }) => ({
    labelKey,
    icon,
    items: items(rom) ?? [],
  })).filter((section) => section.items.length > 0);
}

export function search2GameDetailsFacts(
  rom: Search2RomModel | null,
): Search2GameDetailsFacts | null {
  if (!rom) return null;
  const summary = rom.summary?.trim() ?? "";
  return {
    title: search2RomModelTitle(rom),
    cover: { path_cover_small: rom.path_cover_large ?? rom.path_cover_small },
    platformName: rom.platform_display_name,
    platformSlug: rom.platform_slug,
    platformFsSlug: rom.platform_fs_slug,
    summary: summary === "" ? null : summary,
    hltb: rom.hltb_metadata ?? null,
    sections: search2GameDetailsSections(rom),
  };
}

export function search2GameDetailsInfoGrid(
  facts: Pick<Search2GameDetailsFacts, "sections"> | null,
  translate: (key: string) => string,
): InfoGridSection[] {
  return (facts?.sections ?? []).map(({ labelKey, icon, items }) => ({
    label: translate(labelKey),
    icon,
    items: [...items],
  }));
}
