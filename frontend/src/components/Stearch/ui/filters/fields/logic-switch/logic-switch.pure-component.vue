<script setup lang="ts">
import { RButton } from "@/lib";
import type { StearchAction } from "../../../../store/stearch.actions";
import type { LogicPreview } from "../../filters-fields.props";

defineProps<{ options: readonly LogicPreview[] }>();

defineEmits<{ press: [actions: readonly StearchAction[]] }>();
</script>

<template>
  <div class="stearch-logic">
    <RButton
      v-for="option in options"
      :key="option.id"
      :variant="option.isActive ? 'outlined' : 'text'"
      :aria-pressed="option.isActive"
      @click="$emit('press', option.actions)"
    >
      {{ option.label }}
    </RButton>
  </div>
</template>

<style scoped>
.stearch-logic {
  display: flex;
  gap: 4px;
}
</style>
