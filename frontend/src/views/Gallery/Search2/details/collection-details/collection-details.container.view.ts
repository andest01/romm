import { computed, type ComputedRef } from "vue";
import { useI18n } from "vue-i18n";
import { useWebpSupport } from "@/composables/useWebpSupport";
import { collectionCoverList } from "@/utils/collectionCovers";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";
import {
  search2CollectionDetailsHeading,
  search2CollectionDetailsKey,
  search2CollectionDetailsOptions,
  search2CollectionDetailsShowsEmpty,
  search2CollectionDetailsTargets,
  search2CollectionDetailsView,
} from "@/views/Gallery/Search2/details/collection-details/collection-details";
import type { Search2ContainerState } from "@/views/Gallery/Search2/search2.container";
import { search2StateGamesSelectionFind } from "@/views/Gallery/Search2/state/state.games.selection";

export interface Search2CollectionDetailsContainerView {
  targets: ComputedRef<readonly Search2RomModel["id"][]>;
  heading: ComputedRef<string>;
  selectedKey: ComputedRef<ReturnType<typeof search2CollectionDetailsKey>>;
  options: ComputedRef<ReturnType<typeof search2CollectionDetailsOptions>>;
  view: ComputedRef<ReturnType<typeof search2CollectionDetailsView>>;
  showsEmpty: ComputedRef<boolean>;
}

export function useSearch2CollectionDetailsContainerView(
  search2: Search2ContainerState,
): Search2CollectionDetailsContainerView {
  const { t } = useI18n();
  const { toWebp } = useWebpSupport();
  const targets = computed(() =>
    search2CollectionDetailsTargets(
      search2.games.selectedRomIds,
      search2.games.activeRomId,
    ),
  );
  const heading = computed(() =>
    search2CollectionDetailsHeading(
      targets.value,
      (id) =>
        search2StateGamesSelectionFind(search2.games.romWindows.byPosition, id),
      {
        count: (n) => t("rom.selection-count", { n }),
        empty: t("gallery.pick-a-game-first"),
      },
    ),
  );
  const selectedKey = computed(() =>
    search2CollectionDetailsKey(search2.collections.selectedCollection),
  );
  const options = computed(() =>
    search2CollectionDetailsOptions(
      search2.collections.collections,
      search2.collections.smartCollections,
      t("common.smart-collection"),
    ),
  );
  const view = computed(() =>
    search2CollectionDetailsView({
      selected: search2.collections.selected,
      targets: targets.value,
      pending: search2.collections.pendingCollectionIds,
      membershipOf: (collection, romIds) =>
        search2.collections.membershipOf(collection, romIds),
      covers: (collection) => collectionCoverList(collection, toWebp),
    }),
  );
  const showsEmpty = computed(() =>
    search2CollectionDetailsShowsEmpty(
      search2.collections.collectionsLoadingState,
      search2.collections.collections,
    ),
  );
  return { targets, heading, selectedKey, options, view, showsEmpty };
}
