import { onMounted, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { useSnackbar } from "@/composables/useSnackbar";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import {
  search2CollectionDetailsFailure,
  search2CollectionDetailsTargetOf,
} from "@/views/Gallery/Search2/details/collection-details/collection-details";
import type { Search2ContainerState } from "@/views/Gallery/Search2/search2.container";

export type Search2CollectionDetailsContainerTargets =
  () => readonly Search2RomModel["id"][];

export type Search2CollectionDetailsContainerReport = (key: string) => void;

export function useSearch2CollectionDetailsContainerReport(): Search2CollectionDetailsContainerReport {
  const { t } = useI18n();
  const snackbar = useSnackbar();
  return (key) => snackbar.error(t(key), { icon: "mdi-close-circle" });
}

export function useSearch2CollectionDetailsContainerLoad(
  search2: Search2ContainerState,
): void {
  onMounted(() => {
    if (search2.collections.collectionsLoadingState === "uninitialized")
      void search2.collections.fetchCollections();
  });
}

export interface Search2CollectionDetailsContainerHandlers {
  select: (key: unknown) => void;
  toggle: () => Promise<void>;
}

export function search2CollectionDetailsContainerHandlers(
  search2: Search2ContainerState,
  targets: Search2CollectionDetailsContainerTargets,
  report: Search2CollectionDetailsContainerReport,
): Search2CollectionDetailsContainerHandlers {
  return {
    select: (key) =>
      search2.collections.selectCollection(
        search2CollectionDetailsTargetOf(key),
      ),
    toggle: async () => {
      const selected = search2.collections.selected;
      if (selected?.kind !== "regular") return;
      const result = await search2.collections.toggleCollectionRoms(
        selected.collection.id,
        targets(),
      );
      const failure = search2CollectionDetailsFailure(result);
      if (failure !== null) report(failure);
    },
  };
}

export interface Search2CollectionDetailsContainerCreate {
  expanded: Ref<boolean>;
  name: Ref<string>;
  isPublic: Ref<boolean>;
  creating: Ref<boolean>;
  submit: () => Promise<void>;
  cancel: () => void;
}

const SEARCH2_COLLECTION_DETAILS_CREATE_FAILURES = {
  exists: "collection.name-exists",
  failed: "collection.create-failed",
} as const;

export function useSearch2CollectionDetailsContainerCreate(
  search2: Search2ContainerState,
  on: Search2CollectionDetailsContainerHandlers,
  report: Search2CollectionDetailsContainerReport,
): Search2CollectionDetailsContainerCreate {
  const expanded = ref(false);
  const name = ref("");
  const isPublic = ref(false);
  const creating = ref(false);
  const cancel = () => {
    expanded.value = false;
    name.value = "";
    isPublic.value = false;
  };
  const submit = async () => {
    if (creating.value) return;
    creating.value = true;
    const result = await search2.collections.createCollection(
      name.value,
      isPublic.value,
    );
    creating.value = false;
    if (result.status !== "created") {
      report(SEARCH2_COLLECTION_DETAILS_CREATE_FAILURES[result.status]);
      return;
    }
    cancel();
    await on.toggle();
  };
  return { expanded, name, isPublic, creating, submit, cancel };
}
