<script setup lang="ts">
import { computed } from "vue";
import {
  type Search2GamesGameEmits,
  type Search2GamesProps,
  search2GamesShown,
} from "@/views/Gallery/Search2/games/games";

const props = defineProps<Search2GamesProps>();

const emit = defineEmits<Search2GamesGameEmits>();

defineOptions({ inheritAttrs: false });

const shown = computed(() => search2GamesShown(props));
</script>

<template>
  <div v-bind="$attrs" class="search2-games" :data-display="display">
    <component
      :is="shown"
      v-if="shown"
      v-bind="listing"
      @open="emit('open', $event)"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/games.css"></style>
