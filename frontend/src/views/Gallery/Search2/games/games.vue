<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import {
  type Search2GamesDisplayEmits,
  type Search2GamesProps,
  search2GamesShown,
} from "@/views/Gallery/Search2/games/games";
import {
  type Search2GamesDisplayHandle,
  search2GamesDisplayHandle,
} from "@/views/Gallery/Search2/games/games.handle";

const props = defineProps<Search2GamesProps>();

const emit = defineEmits<Search2GamesDisplayEmits>();

defineOptions({ inheritAttrs: false });

const shown = computed(() => search2GamesShown(props));

const shownDisplay = useTemplateRef<Search2GamesDisplayHandle>("shownDisplay");

defineExpose(search2GamesDisplayHandle(shownDisplay));
</script>

<template>
  <div v-bind="$attrs" class="search2-games" :data-display="display">
    <component
      :is="shown"
      v-if="shown"
      ref="shownDisplay"
      v-bind="{ ...listAttrs, ...listing }"
      class="search2-games__display"
      @open="emit('open', $event)"
      @rendered="emit('rendered', $event)"
      @visible="emit('visible', $event)"
    />
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/games/games.css"></style>
