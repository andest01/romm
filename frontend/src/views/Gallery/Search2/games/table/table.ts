import { type Component, markRaw } from "vue";
import Search2GamesTableCellCover from "@/views/Gallery/Search2/games/table/cell/cell.cover.vue";
import Search2GamesTableCellName from "@/views/Gallery/Search2/games/table/cell/cell.name.vue";
import Search2GamesTableCellPlatform from "@/views/Gallery/Search2/games/table/cell/cell.platform.vue";

export interface Search2GamesTableColumn {
  readonly id: string;
  readonly label: string;
  readonly hideLabel: boolean;
  readonly track: string;
  readonly cell: Component;
}

export const SEARCH2_GAMES_TABLE_COLUMNS: readonly Search2GamesTableColumn[] = [
  {
    id: "cover",
    label: "gallery.column-cover",
    hideLabel: true,
    track: "40px",
    cell: markRaw(Search2GamesTableCellCover),
  },
  {
    id: "name",
    label: "settings.title-header",
    hideLabel: false,
    track: "minmax(0, 2fr)",
    cell: markRaw(Search2GamesTableCellName),
  },
  {
    id: "platform",
    label: "common.platform",
    hideLabel: false,
    track: "minmax(0, 1fr)",
    cell: markRaw(Search2GamesTableCellPlatform),
  },
];

export const SEARCH2_GAMES_TABLE_TEMPLATE = SEARCH2_GAMES_TABLE_COLUMNS.map(
  (column) => column.track,
).join(" ");

export const SEARCH2_GAMES_TABLE_ROW_HEIGHT = 48;

export const SEARCH2_GAMES_TABLE_BODY_ATTRS = { role: "table" } as const;

export const SEARCH2_GAMES_TABLE_STYLE = {
  "--search2-games-table-template": SEARCH2_GAMES_TABLE_TEMPLATE,
  "--search2-games-table-column-gap": "var(--r-space-3)",
  "--search2-games-table-row-h": `${SEARCH2_GAMES_TABLE_ROW_HEIGHT}px`,
} as const;
