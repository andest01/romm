<script setup lang="ts">
// GalleryGroupPicker: one menu for how the grid is grouped into sections.
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { RButton, RMenu, RMenuItem } from "@/lib";
import type { Grouping, GroupingOption } from "./galleryGrouping";

interface Props {
  /** The grouping on screen; null when none of the options is. */
  value: Grouping | null;
  options: readonly GroupingOption[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "pick", grouping: Grouping): void;
}>();

const { t } = useI18n();

const activeIcon = computed(
  () =>
    props.options.find((option) => option.id === props.value)?.icon ??
    "mdi-format-list-group",
);

function variantOf(option: GroupingOption) {
  return option.id === props.value ? ("active" as const) : ("default" as const);
}
</script>

<template>
  <RMenu location="bottom end" :offset="8" width="220px">
    <template #activator="{ props: activatorProps }">
      <RButton
        v-bind="activatorProps"
        variant="outlined"
        surface
        rounded="circle"
        :icon="activeIcon"
        :aria-label="t('gallery.group-by')"
        :title="t('gallery.group-by')"
      />
    </template>
    <RMenuItem
      v-for="option in options"
      :key="option.id"
      :label="t(option.labelKey)"
      :icon="option.icon"
      :variant="variantOf(option)"
      @click="emit('pick', option.id)"
    />
  </RMenu>
</template>
