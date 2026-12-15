<script setup lang="ts">
import { computed } from "vue";
import type { Search2GamesProps } from "@/views/Gallery/Search2/games/games";

defineOptions({ inheritAttrs: false });

const props = defineProps<Search2GamesProps>();

const shown = computed(() => props.displays[props.display] ?? props.fallback);
</script>

<template>
  <div v-bind="$attrs" class="search2-games" :data-display="display">
    <component :is="shown" v-if="shown" />
  </div>
</template>

<style scoped>
.search2-games {
  min-width: 0;
  min-height: 0;
}
</style>
