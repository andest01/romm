import type {
  FilterLogicOperator,
  FilterType,
  PlatformFilterLogic,
} from "@/stores/galleryFilter";
import type { Platform } from "@/stores/platforms";
import { METADATA_PROVIDER_FILTER_OPTIONS } from "@/utils/metadataProviders";

export interface FilterDrawerPanelBool {
  readonly id:
    | "filterMatched"
    | "filterFavorites"
    | "filterDuplicates"
    | "filterPlayables"
    | "filterMissing"
    | "filterPhysical"
    | "filterVerified"
    | "filterRA"
    | "filterSaves"
    | "filterStates"
    | "filterSoundtrack"
    | "filterOwnedOnSteam";
  readonly label: string;
  readonly icon: string;
  readonly yesIcon: string;
  readonly noIcon: string;
  readonly yesAria: string;
  readonly noAria: string;
}

export type FilterDrawerPanelBoolId = FilterDrawerPanelBool["id"];

export const FILTER_DRAWER_PANEL_BOOLS: readonly FilterDrawerPanelBool[] = [
  {
    id: "filterMatched",
    label: "platform.show-matched",
    icon: "mdi-link-variant",
    yesIcon: "mdi-link-variant",
    noIcon: "mdi-link-variant-off",
    yesAria: "platform.show-matched-only",
    noAria: "platform.show-unmatched-only",
  },
  {
    id: "filterFavorites",
    label: "platform.show-favorites",
    icon: "mdi-star",
    yesIcon: "mdi-star",
    noIcon: "mdi-star-outline",
    yesAria: "platform.show-favorites-only",
    noAria: "platform.show-not-favorites-only",
  },
  {
    id: "filterDuplicates",
    label: "platform.show-duplicates",
    icon: "mdi-content-duplicate",
    yesIcon: "mdi-content-duplicate",
    noIcon: "mdi-checkbox-multiple-blank-outline",
    yesAria: "platform.show-duplicates-only",
    noAria: "platform.show-not-duplicates-only",
  },
  {
    id: "filterPlayables",
    label: "platform.show-playables",
    icon: "mdi-controller",
    yesIcon: "mdi-controller",
    noIcon: "mdi-controller-off",
    yesAria: "platform.show-playables-only",
    noAria: "platform.show-not-playables-only",
  },
  {
    id: "filterMissing",
    label: "platform.show-missing",
    icon: "mdi-file-question-outline",
    yesIcon: "mdi-file-question-outline",
    noIcon: "mdi-file-check-outline",
    yesAria: "platform.show-missing-only",
    noAria: "platform.show-not-missing-only",
  },
  {
    id: "filterPhysical",
    label: "platform.show-physical",
    icon: "mdi-cube-outline",
    yesIcon: "mdi-cube-outline",
    noIcon: "mdi-cube-off-outline",
    yesAria: "platform.show-physical-only",
    noAria: "platform.show-not-physical-only",
  },
  {
    id: "filterVerified",
    label: "platform.show-verified",
    icon: "mdi-check-decagram",
    yesIcon: "mdi-check-decagram",
    noIcon: "mdi-check-decagram-outline",
    yesAria: "platform.show-verified-only",
    noAria: "platform.show-not-verified-only",
  },
  {
    id: "filterRA",
    label: "platform.show-ra",
    icon: "mdi-trophy",
    yesIcon: "mdi-trophy",
    noIcon: "mdi-trophy-outline",
    yesAria: "platform.show-ra-only",
    noAria: "platform.show-not-ra-only",
  },
  {
    id: "filterSaves",
    label: "platform.has-saves",
    icon: "mdi-content-save-outline",
    yesIcon: "mdi-content-save-outline",
    noIcon: "mdi-content-save-off-outline",
    yesAria: "platform.show-saves-only",
    noAria: "platform.show-not-saves-only",
  },
  {
    id: "filterStates",
    label: "platform.has-states",
    icon: "mdi-camera-outline",
    yesIcon: "mdi-camera-outline",
    noIcon: "mdi-camera-off-outline",
    yesAria: "platform.show-states-only",
    noAria: "platform.show-not-states-only",
  },
  {
    id: "filterSoundtrack",
    label: "platform.has-soundtrack",
    icon: "mdi-music-note",
    yesIcon: "mdi-music-note",
    noIcon: "mdi-music-note-off",
    yesAria: "platform.show-soundtrack-only",
    noAria: "platform.show-no-soundtrack-only",
  },
  {
    id: "filterOwnedOnSteam",
    label: "platform.show-owned-on-steam",
    icon: "mdi-steam",
    yesIcon: "mdi-steam",
    noIcon: "mdi-minus-circle-outline",
    yesAria: "platform.show-owned-on-steam-only",
    noAria: "platform.show-not-owned-on-steam-only",
  },
];

export type FilterDrawerPanelTitle = "status" | "releaseType" | "provider";

export interface FilterDrawerPanelSection {
  readonly id: FilterType;
  readonly label: string;
  readonly icon: string;
  readonly title?: FilterDrawerPanelTitle;
  readonly fixedItems?: boolean;
}

export const FILTER_DRAWER_PANEL_SECTIONS: readonly FilterDrawerPanelSection[] =
  [
    { id: "genres", label: "platform.genre", icon: "mdi-shape-outline" },
    { id: "franchises", label: "platform.franchise", icon: "mdi-bookshelf" },
    {
      id: "collections",
      label: "platform.collection",
      icon: "mdi-bookmark-outline",
    },
    { id: "companies", label: "platform.company", icon: "mdi-domain" },
    { id: "publishers", label: "platform.publisher", icon: "mdi-bank-outline" },
    { id: "developers", label: "platform.developer", icon: "mdi-code-tags" },
    {
      id: "ageRatings",
      label: "platform.age-rating",
      icon: "mdi-account-child",
    },
    { id: "regions", label: "platform.region", icon: "mdi-earth" },
    { id: "languages", label: "platform.language", icon: "mdi-translate" },
    { id: "tags", label: "platform.tag", icon: "mdi-tag-outline" },
    {
      id: "releaseTypes",
      label: "platform.release-type",
      icon: "mdi-shape-plus-outline",
      title: "releaseType",
    },
    {
      id: "playerCounts",
      label: "platform.player-count",
      icon: "mdi-account-group",
    },
    {
      id: "metadataProviders",
      label: "platform.metadata-provider",
      icon: "mdi-database-outline",
      title: "provider",
      fixedItems: true,
    },
    {
      id: "statuses",
      label: "platform.status",
      icon: "mdi-flag-outline",
      title: "status",
      fixedItems: true,
    },
  ];

export const FILTER_DRAWER_PANEL_BOOL_IDS: readonly FilterDrawerPanelBoolId[] =
  FILTER_DRAWER_PANEL_BOOLS.map((b) => b.id);

export const FILTER_DRAWER_PANEL_SECTION_IDS: readonly FilterType[] =
  FILTER_DRAWER_PANEL_SECTIONS.map((s) => s.id);

export function filterDrawerPanelRecord<K extends string, V>(
  keys: readonly K[],
  valueOf: (key: K) => V,
): Record<K, V> {
  return Object.fromEntries(keys.map((key) => [key, valueOf(key)])) as Record<
    K,
    V
  >;
}

export interface FilterDrawerPanelValue {
  bools: Readonly<Record<FilterDrawerPanelBoolId, boolean | null>>;
  platformIds: number[];
  platformsLogic: PlatformFilterLogic;
  selected: Readonly<Record<FilterType, string[]>>;
  logic: Readonly<Record<FilterType, FilterLogicOperator>>;
  lengthMinHours: number | null;
  lengthMaxHours: number | null;
}

export type FilterDrawerPanelItems = Readonly<
  Partial<Record<Exclude<FilterType, "metadataProviders">, readonly string[]>>
>;

export interface FilterDrawerPanelOptions {
  items: FilterDrawerPanelItems;
  platforms: Platform[];
  showPlatforms: boolean;
  showOwnedOnSteam: boolean;
  loading: boolean;
}

export interface FilterDrawerPanelProps {
  value: FilterDrawerPanelValue;
  options: FilterDrawerPanelOptions;
}

export interface FilterDrawerPanelEmits {
  bool: [id: FilterDrawerPanelBoolId, value: boolean | null];
  platformIds: [ids: number[]];
  platformsLogic: [logic: PlatformFilterLogic];
  selected: [id: FilterType, values: string[]];
  logic: [id: FilterType, logic: FilterLogicOperator];
  length: [min: number | null, max: number | null];
}

export const FILTER_DRAWER_PANEL_PROVIDER_ITEMS: readonly string[] =
  METADATA_PROVIDER_FILTER_OPTIONS.map((p) => p.value);

export function filterDrawerPanelItems(
  id: FilterType,
  items: FilterDrawerPanelItems,
): readonly string[] {
  if (id === "metadataProviders") return FILTER_DRAWER_PANEL_PROVIDER_ITEMS;
  return items[id] ?? [];
}

export function filterDrawerPanelBools(
  showOwnedOnSteam: boolean,
): readonly FilterDrawerPanelBool[] {
  return showOwnedOnSteam
    ? FILTER_DRAWER_PANEL_BOOLS
    : FILTER_DRAWER_PANEL_BOOLS.filter((b) => b.id !== "filterOwnedOnSteam");
}

export function filterDrawerPanelShowsOwnedOnSteam(
  steamId: string | null | undefined,
  value: boolean | null | undefined,
): boolean {
  return Boolean(steamId) || (value !== null && value !== undefined);
}

export function filterDrawerPanelHasLength(
  value: Pick<FilterDrawerPanelValue, "lengthMinHours" | "lengthMaxHours">,
): boolean {
  return value.lengthMinHours !== null || value.lengthMaxHours !== null;
}

export function filterDrawerPanelActiveCount(
  value: FilterDrawerPanelValue,
): number {
  let n = 0;
  for (const v of Object.values(value.bools)) if (v !== null) n += 1;
  if (value.platformIds.length > 0) n += 1;
  for (const v of Object.values(value.selected)) if (v.length > 0) n += 1;
  if (filterDrawerPanelHasLength(value)) n += 1;
  return n;
}

export type FilterDrawerPanelTri = "all" | "yes" | "no";

export function filterDrawerPanelTri(v: boolean | null): FilterDrawerPanelTri {
  if (v === true) return "yes";
  if (v === false) return "no";
  return "all";
}

export function filterDrawerPanelTriBool(
  v: FilterDrawerPanelTri,
): boolean | null {
  if (v === "yes") return true;
  if (v === "no") return false;
  return null;
}

export function filterDrawerPanelLengthInput(value: number | null): string {
  return value === null ? "" : String(value);
}

export function filterDrawerPanelLengthBound(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
