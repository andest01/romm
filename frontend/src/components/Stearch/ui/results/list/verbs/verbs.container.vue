<script setup lang="ts">
import GameActionButton from "@/components/GameActions/GameActionButton.vue";
import type { VerbsProps } from "../item.props";

defineProps<VerbsProps>();
</script>

<template>
  <span class="stearch-verbs" @click.stop>
    <GameActionButton
      v-if="!isCompact"
      :rom="rom"
      action="favorite"
      size="small"
      variant="bare"
    />
    <GameActionButton :rom="rom" action="more" size="small" variant="bare" />
  </span>
</template>

<style scoped>
.stearch-verbs {
  display: inline-flex;
  flex: none;
  align-items: center;
}
</style>
