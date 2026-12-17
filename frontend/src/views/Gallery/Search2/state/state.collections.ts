import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import type {
  Search2CollectionModel,
  Search2CollectionModelSmart,
  Search2CollectionModelTarget,
} from "@/views/Gallery/Search2/Search2.collectionModel";
import type { Search2LoadingState } from "@/views/Gallery/Search2/Search2.interface";
import {
  search2StateCollectionsListSelected,
  search2StateCollectionsListSorted,
} from "@/views/Gallery/Search2/state/state.collections.list";
import {
  search2StateCollectionsApiSource,
  type Search2StateCollectionsSource,
} from "@/views/Gallery/Search2/state/state.collections.source";
import { useSearch2StateCollectionsWrites } from "@/views/Gallery/Search2/state/state.collections.writes";

export function search2StateCollectionsStore(id: string) {
  return defineStore(id, () => {
    const source = shallowRef<Search2StateCollectionsSource>(
      search2StateCollectionsApiSource,
    );
    const collections = shallowRef<readonly Search2CollectionModel[]>([]);
    const smartCollections = shallowRef<readonly Search2CollectionModelSmart[]>(
      [],
    );
    const collectionsLoadingState = ref<Search2LoadingState>("uninitialized");
    const selectedCollection = shallowRef<Search2CollectionModelTarget | null>(
      null,
    );
    const latestLoad = shallowRef<symbol | null>(null);

    const selectCollection = (target: Search2CollectionModelTarget | null) => {
      selectedCollection.value = target;
    };

    const writes = useSearch2StateCollectionsWrites({
      source,
      collections,
      setCollections: (next) => {
        collections.value = next;
      },
      select: selectCollection,
    });

    const selected = computed(() =>
      search2StateCollectionsListSelected(
        collections.value,
        smartCollections.value,
        selectedCollection.value,
      ),
    );

    function setSource(next: Search2StateCollectionsSource) {
      source.value = next;
    }

    async function fetchCollections() {
      const load = Symbol("load");
      latestLoad.value = load;
      collectionsLoadingState.value = "loading";
      try {
        const [regular, smart] = await Promise.all([
          source.value.collections(),
          source.value.smartCollections(),
        ]);
        if (latestLoad.value !== load) return;
        collections.value = search2StateCollectionsListSorted(regular);
        smartCollections.value = search2StateCollectionsListSorted(smart);
        collectionsLoadingState.value = "success";
      } catch {
        if (latestLoad.value !== load) return;
        collectionsLoadingState.value = "error";
      }
    }

    return {
      ...writes,
      collections,
      smartCollections,
      collectionsLoadingState,
      selectedCollection,
      selected,
      setSource,
      selectCollection,
      fetchCollections,
    };
  });
}

export const useSearch2StateCollections =
  search2StateCollectionsStore("search2Collections");
