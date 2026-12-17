<script setup lang="ts">
import { useId } from "vue";
import { RCard, RIcon } from "@/lib";

export interface Search2DetailsPanelSectionProps {
  icon: string;
  label: string;
}

defineProps<Search2DetailsPanelSectionProps>();

defineSlots<{
  default?: () => unknown;
  action?: () => unknown;
}>();

defineOptions({ inheritAttrs: false });

const headingId = useId();
</script>

<template>
  <RCard
    v-bind="$attrs"
    variant="flat"
    role="region"
    class="search2-details-panel-section"
    :aria-labelledby="headingId"
  >
    <div class="search2-details-panel-section__head">
      <RIcon :icon="icon" size="14" />
      <h3 :id="headingId" class="search2-details-panel-section__label">
        {{ label }}
      </h3>
      <slot name="action" />
    </div>
    <div class="search2-details-panel-section__body">
      <slot />
    </div>
  </RCard>
</template>

<style
  scoped
  src="@/views/Gallery/Search2/details/panel/panel.section.css"
></style>
