import { shallowRef, type Ref, type ShallowRef } from "vue";
import {
  type ManageCollectionsDialogMembership,
  manageCollectionsDialogMembership,
  manageCollectionsDialogNextMembership,
} from "@/components/Dialogs/ManageCollectionsDialog.membership";
import type {
  Search2CollectionModel,
  Search2CollectionModelTarget,
} from "@/views/Gallery/Search2/Search2.collectionModel";
import type {
  Search2CollectionsCreateResult,
  Search2CollectionsToggleResult,
} from "@/views/Gallery/Search2/Search2.interface";
import {
  search2StateCollectionsListAdded,
  search2StateCollectionsListNameTaken,
  search2StateCollectionsListReplaced,
  search2StateCollectionsListToggled,
  search2StateCollectionsListWithout,
} from "@/views/Gallery/Search2/state/state.collections.list";
import type {
  Search2StateCollectionsSource,
  Search2StateCollectionsSourceRomIds,
} from "@/views/Gallery/Search2/state/state.collections.source";

type Search2StateCollectionsWritesId = Search2CollectionModel["id"];

export interface Search2StateCollectionsWritesOptions {
  source: Readonly<Ref<Search2StateCollectionsSource>>;
  collections: Readonly<Ref<readonly Search2CollectionModel[]>>;
  setCollections: (next: readonly Search2CollectionModel[]) => void;
  select: (target: Search2CollectionModelTarget) => void;
}

export interface Search2StateCollectionsWrites {
  pendingCollectionIds: ShallowRef<
    ReadonlySet<Search2StateCollectionsWritesId>
  >;
  membershipOf: (
    collection: Pick<Search2CollectionModel, "id" | "rom_ids">,
    romIds: Search2StateCollectionsSourceRomIds,
  ) => ManageCollectionsDialogMembership;
  toggleCollectionRoms: (
    id: Search2StateCollectionsWritesId,
    romIds: Search2StateCollectionsSourceRomIds,
  ) => Promise<Search2CollectionsToggleResult>;
  createCollection: (
    name: string,
    isPublic: boolean,
  ) => Promise<Search2CollectionsCreateResult>;
}

export function useSearch2StateCollectionsWrites({
  source,
  collections,
  setCollections,
  select,
}: Search2StateCollectionsWritesOptions): Search2StateCollectionsWrites {
  const pendingCollectionIds = shallowRef<
    ReadonlySet<Search2StateCollectionsWritesId>
  >(new Set());
  const overrides = shallowRef<
    ReadonlyMap<
      Search2StateCollectionsWritesId,
      ManageCollectionsDialogMembership
    >
  >(new Map());

  const membershipOf: Search2StateCollectionsWrites["membershipOf"] = (
    collection,
    romIds,
  ) =>
    overrides.value.get(collection.id) ??
    manageCollectionsDialogMembership(collection.rom_ids, romIds);

  const hold = (
    id: Search2StateCollectionsWritesId,
    next: ManageCollectionsDialogMembership | null,
  ) => {
    overrides.value =
      next === null
        ? search2StateCollectionsListWithout(overrides.value, id)
        : new Map(overrides.value).set(id, next);
    pendingCollectionIds.value = search2StateCollectionsListToggled(
      pendingCollectionIds.value,
      id,
      next !== null,
    );
  };

  const write = async (
    id: Search2StateCollectionsWritesId,
    romIds: Search2StateCollectionsSourceRomIds,
    adding: boolean,
  ): Promise<Search2CollectionsToggleResult> => {
    hold(id, adding ? "all" : "off");
    try {
      const updated = adding
        ? await source.value.addRoms(id, romIds)
        : await source.value.removeRoms(id, romIds);
      setCollections(
        search2StateCollectionsListReplaced(collections.value, updated),
      );
      return adding ? "added" : "removed";
    } catch {
      return adding ? "addFailed" : "removeFailed";
    } finally {
      hold(id, null);
    }
  };

  const toggleCollectionRoms: Search2StateCollectionsWrites["toggleCollectionRoms"] =
    async (id, romIds) => {
      const collection = collections.value.find((c) => c.id === id);
      if (!collection || romIds.length === 0) return "skipped";
      if (pendingCollectionIds.value.has(id)) return "skipped";
      const next = manageCollectionsDialogNextMembership(
        membershipOf(collection, romIds),
      );
      return write(id, romIds, next === "all");
    };

  const createCollection: Search2StateCollectionsWrites["createCollection"] =
    async (name, isPublic) => {
      const trimmed = name.trim();
      if (trimmed === "") return { status: "failed" };
      if (search2StateCollectionsListNameTaken(collections.value, trimmed))
        return { status: "exists" };
      try {
        const created = await source.value.create(trimmed, isPublic);
        setCollections(
          search2StateCollectionsListAdded(collections.value, created),
        );
        select({ kind: "regular", id: created.id });
        return { status: "created", collection: created };
      } catch {
        return { status: "failed" };
      }
    };

  return {
    pendingCollectionIds,
    membershipOf,
    toggleCollectionRoms,
    createCollection,
  };
}
