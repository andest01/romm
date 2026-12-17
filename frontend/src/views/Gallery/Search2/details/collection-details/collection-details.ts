import type { ManageCollectionsDialogMembership } from "@/components/Dialogs/ManageCollectionsDialog.membership";
import type {
  Search2CollectionModel,
  Search2CollectionModelSelected,
  Search2CollectionModelSmart,
  Search2CollectionModelTarget,
} from "@/views/Gallery/Search2/Search2.collectionModel";
import type {
  Search2CollectionsToggleResult,
  Search2LoadingState,
} from "@/views/Gallery/Search2/Search2.interface";
import {
  type Search2RomModel,
  search2RomModelTitle,
} from "@/views/Gallery/Search2/Search2.romModel";

type Search2CollectionDetailsRomId = Search2RomModel["id"];

export type Search2CollectionDetailsCovers = (
  collection: Pick<
    Search2CollectionModel,
    "path_cover_small" | "path_covers_small"
  >,
) => string[];

export function search2CollectionDetailsTargets(
  selectedRomIds: ReadonlySet<Search2CollectionDetailsRomId>,
  activeRomId: Search2CollectionDetailsRomId | null,
): readonly Search2CollectionDetailsRomId[] {
  if (selectedRomIds.size > 0) return [...selectedRomIds];
  return activeRomId === null ? [] : [activeRomId];
}

export interface Search2CollectionDetailsHeadingLabels {
  count: (count: number) => string;
  empty: string;
}

export function search2CollectionDetailsHeading(
  targets: readonly Search2CollectionDetailsRomId[],
  findRom: (id: Search2CollectionDetailsRomId) => Search2RomModel | null,
  labels: Search2CollectionDetailsHeadingLabels,
): string {
  const [only, ...rest] = targets;
  if (only === undefined) return labels.empty;
  const rom = rest.length === 0 ? findRom(only) : null;
  return rom ? search2RomModelTitle(rom) : labels.count(targets.length);
}

export type Search2CollectionDetailsKey =
  `${Search2CollectionModelTarget["kind"]}:${number}`;

export function search2CollectionDetailsKey(
  target: Search2CollectionModelTarget | null,
): Search2CollectionDetailsKey | null {
  return target === null ? null : `${target.kind}:${target.id}`;
}

export function search2CollectionDetailsTargetOf(
  key: unknown,
): Search2CollectionModelTarget | null {
  if (typeof key !== "string") return null;
  const [kind, id] = key.split(":");
  const parsed = Number(id);
  if (!Number.isInteger(parsed)) return null;
  if (kind === "regular" || kind === "smart") return { kind, id: parsed };
  return null;
}

export interface Search2CollectionDetailsOption {
  readonly title: string;
  readonly value: Search2CollectionDetailsKey;
}

export function search2CollectionDetailsOptions(
  collections: readonly Search2CollectionModel[],
  smartCollections: readonly Search2CollectionModelSmart[],
  smartLabel: string,
): readonly Search2CollectionDetailsOption[] {
  return [
    ...collections.map((c) => ({
      title: c.name,
      value: `regular:${c.id}` as const,
    })),
    ...smartCollections.map((c) => ({
      title: `${c.name} · ${smartLabel}`,
      value: `smart:${c.id}` as const,
    })),
  ];
}

export interface Search2CollectionDetailsRegular {
  readonly id: Search2CollectionModel["id"];
  readonly name: string;
  readonly count: number;
  readonly covers: string[];
  readonly state: ManageCollectionsDialogMembership;
  readonly isPublic: boolean;
  readonly busy: boolean;
}

export interface Search2CollectionDetailsSmart {
  readonly name: string;
  readonly count: number;
  readonly covers: string[];
  readonly summary: string;
}

export interface Search2CollectionDetailsView {
  readonly regular: Search2CollectionDetailsRegular | null;
  readonly smart: Search2CollectionDetailsSmart | null;
}

export interface Search2CollectionDetailsViewInput {
  selected: Search2CollectionModelSelected | null;
  targets: readonly Search2CollectionDetailsRomId[];
  pending: ReadonlySet<Search2CollectionModel["id"]>;
  membershipOf: (
    collection: Search2CollectionModel,
    romIds: readonly Search2CollectionDetailsRomId[],
  ) => ManageCollectionsDialogMembership;
  covers: Search2CollectionDetailsCovers;
}

export function search2CollectionDetailsView({
  selected,
  targets,
  pending,
  membershipOf,
  covers,
}: Search2CollectionDetailsViewInput): Search2CollectionDetailsView {
  if (selected === null) return { regular: null, smart: null };
  const { collection } = selected;
  const shared = {
    name: collection.name,
    count: collection.rom_count,
    covers: covers(collection),
  };
  if (selected.kind === "smart")
    return {
      regular: null,
      smart: { ...shared, summary: selected.collection.filter_summary },
    };
  return {
    regular: {
      ...shared,
      id: selected.collection.id,
      state: membershipOf(selected.collection, targets),
      isPublic: selected.collection.is_public ?? false,
      busy: pending.has(selected.collection.id),
    },
    smart: null,
  };
}

export function search2CollectionDetailsShowsEmpty(
  loadingState: Search2LoadingState,
  collections: readonly Search2CollectionModel[],
): boolean {
  return loadingState === "success" && collections.length === 0;
}

const SEARCH2_COLLECTION_DETAILS_FAILURES: Partial<
  Record<Search2CollectionsToggleResult, string>
> = {
  addFailed: "rom.collection-add-failed",
  removeFailed: "rom.collection-remove-failed",
};

export function search2CollectionDetailsFailure(
  result: Search2CollectionsToggleResult,
): string | null {
  return SEARCH2_COLLECTION_DETAILS_FAILURES[result] ?? null;
}
