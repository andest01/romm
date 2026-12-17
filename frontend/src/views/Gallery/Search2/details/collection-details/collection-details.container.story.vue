<script setup lang="ts">
import { watch } from "vue";
import { search2FixturesSource } from "@/views/Gallery/Search2/Search2.fixtures";
import { search2FixturesCollectionsSource } from "@/views/Gallery/Search2/Search2.fixtures.collections";
import { search2CollectionDetailsTargetOf } from "@/views/Gallery/Search2/details/collection-details/collection-details";
import Search2CollectionDetailsContainer from "@/views/Gallery/Search2/details/collection-details/collection-details.container.vue";
import { useSearch2StateCollections } from "@/views/Gallery/Search2/state/state.collections";
import { useSearch2StateGames } from "@/views/Gallery/Search2/state/state.games";

const props = defineProps<{
  delayMs: number;
  collection: string;
  activeRomId: number;
  selected: number;
}>();

const games = useSearch2StateGames();
const collections = useSearch2StateCollections();
games.setSource(search2FixturesSource(0));
games.startSearch({});

watch(
  () => props.delayMs,
  (delayMs) => {
    collections.setSource(search2FixturesCollectionsSource(delayMs));
    void collections.fetchCollections();
  },
  { immediate: true },
);

watch(
  () => props.collection,
  (key) => collections.selectCollection(search2CollectionDetailsTargetOf(key)),
  { immediate: true },
);

watch(
  () => [props.activeRomId, props.selected] as const,
  ([activeRomId, selected]) => {
    games.setActiveRom(activeRomId === 0 ? null : activeRomId);
    games.clearSelection();
    Array.from({ length: selected }, (_, index) => index + 1).forEach((id) =>
      games.setSelected(id, true),
    );
  },
  { immediate: true },
);
</script>

<template>
  <div class="collection-details-story">
    <Search2CollectionDetailsContainer
      class="collection-details-story__panel"
    />
  </div>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/details/collection-details/collection-details.container.story.css"
></style>
