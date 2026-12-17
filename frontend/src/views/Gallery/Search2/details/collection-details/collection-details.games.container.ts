import { computed, shallowRef, watch, type ShallowRef } from "vue";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import { search2CollectionDetailsFailure } from "@/views/Gallery/Search2/details/collection-details/collection-details";
import type { Search2CollectionDetailsContainerReport } from "@/views/Gallery/Search2/details/collection-details/collection-details.container";
import {
  search2CollectionDetailsGamesKept,
  search2CollectionDetailsGamesMembers,
} from "@/views/Gallery/Search2/details/collection-details/collection-details.games";
import type { Search2ContainerState } from "@/views/Gallery/Search2/search2.container";
import { search2StateCollectionsListToggled } from "@/views/Gallery/Search2/state/state.collections.list";

type Search2CollectionDetailsGamesContainerId = Search2RomModel["id"];

export interface Search2CollectionDetailsGamesContainer {
  roms: ShallowRef<readonly Search2RomModel[]>;
  picked: ShallowRef<ReadonlySet<Search2CollectionDetailsGamesContainerId>>;
  pick: (id: Search2CollectionDetailsGamesContainerId, on: unknown) => void;
  removePicked: () => Promise<void>;
}

export function useSearch2CollectionDetailsGamesContainer(
  search2: Search2ContainerState,
  report: Search2CollectionDetailsContainerReport,
): Search2CollectionDetailsGamesContainer {
  const roms = shallowRef<readonly Search2RomModel[]>([]);
  const picked = shallowRef<
    ReadonlySet<Search2CollectionDetailsGamesContainerId>
  >(new Set());
  const members = computed(() =>
    search2CollectionDetailsGamesMembers(search2.collections.selected),
  );

  watch(
    members,
    (ids, _previous, onCleanup) => {
      picked.value = search2CollectionDetailsGamesKept(picked.value, ids);
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      if (ids.length === 0) return void (roms.value = []);
      search2.games.source
        .roms(ids, controller.signal)
        .then((found) => {
          roms.value = found;
        })
        .catch(() => undefined);
    },
    { immediate: true },
  );

  const pick: Search2CollectionDetailsGamesContainer["pick"] = (id, on) => {
    picked.value = search2StateCollectionsListToggled(
      picked.value,
      id,
      on === true,
    );
  };

  const removePicked = async () => {
    const selected = search2.collections.selected;
    if (selected?.kind !== "regular" || picked.value.size === 0) return;
    const result = await search2.collections.toggleCollectionRoms(
      selected.collection.id,
      [...picked.value],
    );
    const failure = search2CollectionDetailsFailure(result);
    if (failure !== null) report(failure);
  };

  return { roms, picked, pick, removePicked };
}
