import type { GroupByMode } from "@/composables/useGalleryMode";
import type { GalleryOrderKey } from "@/stores/galleryRoms";

export type Grouping = "off" | "letter" | "year" | "platform";

export interface GroupingOption {
  id: Grouping;
  icon: string;
  labelKey: string;
}

export interface GroupingChoice {
  groupBy: GroupByMode;
  orderBy: GalleryOrderKey | null;
}

const ORDER_BY_GROUPING: Record<Exclude<Grouping, "off">, GalleryOrderKey> = {
  letter: "name",
  year: "first_release_date",
  platform: "platform_id",
};

const GROUPING_BY_ORDER: Partial<Record<GalleryOrderKey, Grouping>> = {
  name: "letter",
  first_release_date: "year",
  platform_id: "platform",
};

const OPTIONS: readonly GroupingOption[] = [
  { id: "off", icon: "mdi-view-agenda-outline", labelKey: "gallery.group-off" },
  {
    id: "letter",
    icon: "mdi-alphabetical-variant",
    labelKey: "gallery.group-letter",
  },
  { id: "year", icon: "mdi-calendar-blank", labelKey: "gallery.group-year" },
  {
    id: "platform",
    icon: "mdi-controller",
    labelKey: "gallery.group-platform",
  },
];

/** The grouping on screen, or null when the sort groups by a label the picker
 *  does not offer (a size range, a rating). */
export function groupingOf(
  orderBy: GalleryOrderKey | null,
  groupBy: GroupByMode,
): Grouping | null {
  if (groupBy !== "letter") return "off";
  return (orderBy && GROUPING_BY_ORDER[orderBy]) ?? null;
}

/** The mode and sort a pick applies. A null `orderBy` leaves the sort alone. */
export function groupingChoice(choice: Grouping): GroupingChoice {
  if (choice === "off") return { groupBy: "none", orderBy: null };
  return { groupBy: "letter", orderBy: ORDER_BY_GROUPING[choice] };
}

/** The groupings a gallery offers; a single-platform one has nothing to group
 *  by platform. */
export function groupingOptions(
  singlePlatform: boolean,
): readonly GroupingOption[] {
  return singlePlatform
    ? OPTIONS.filter((option) => option.id !== "platform")
    : OPTIONS;
}
