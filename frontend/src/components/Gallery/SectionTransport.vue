<script setup lang="ts">
// SectionTransport: steps between gallery sections or picks one from a list.
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { LetterRange } from "@/composables/useGalleryVirtualItems";
import { RButton, RSelect, RTag } from "@/lib";
import { adjacentSections, sectionCountText } from "./sectionTransportModel";

interface Props {
  /** Sections in gallery order, positions in games. */
  ranges: readonly LetterRange[];
  /** The section on screen. */
  current: string;
  /** Display text for a section key. */
  label: (section: string) => string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "pick", section: string): void;
}>();

const { t } = useI18n();

const adjacent = computed(() => adjacentSections(props.ranges, props.current));

function itemTitle(range: LetterRange): string {
  return props.label(range.letter);
}

function pickPrevious() {
  if (adjacent.value.previous !== null) emit("pick", adjacent.value.previous);
}

function pickNext() {
  if (adjacent.value.next !== null) emit("pick", adjacent.value.next);
}

function onSelect(section: string) {
  emit("pick", section);
}
</script>

<template>
  <div class="section-transport">
    <RButton
      variant="outlined"
      surface
      rounded="circle"
      icon="mdi-skip-previous"
      class="section-transport__step section-transport__previous"
      :disabled="adjacent.previous === null"
      :aria-label="t('gallery.previous-section')"
      :title="t('gallery.previous-section')"
      @click="pickPrevious"
    />
    <RSelect
      class="section-transport__select"
      :model-value="current"
      :items="ranges"
      :item-title="itemTitle"
      item-value="letter"
      density="comfortable"
      hide-details
      menu-location="bottom"
      :aria-label="t('gallery.jump-to-section')"
      @update:model-value="onSelect"
    >
      <template #selection="{ item }">
        <span class="section-transport__selection">
          <span class="section-transport__name">{{ item.title }}</span>
          <RTag
            size="x-small"
            tone="neutral"
            class="section-transport__count"
            :text="sectionCountText(item.raw)"
          />
        </span>
      </template>
      <template #item="{ item, props: itemProps }">
        <li v-bind="itemProps" class="section-transport__row">
          <span class="r-select__item-title">{{ item.title }}</span>
          <RTag
            size="x-small"
            tone="neutral"
            class="section-transport__count"
            :text="sectionCountText(item.raw)"
          />
        </li>
      </template>
    </RSelect>
    <RButton
      variant="outlined"
      surface
      rounded="circle"
      icon="mdi-skip-next"
      class="section-transport__step section-transport__next"
      :disabled="adjacent.next === null"
      :aria-label="t('gallery.next-section')"
      :title="t('gallery.next-section')"
      @click="pickNext"
    />
  </div>
</template>

<style scoped>
.section-transport {
  display: inline-flex;
  align-items: center;
  gap: var(--r-space-1);
  flex: none;
}
.section-transport__step {
  flex: none;
}
.section-transport__select {
  inline-size: 11rem;
}
.section-transport__selection {
  display: inline-flex;
  align-items: center;
  gap: var(--r-space-2);
  min-width: 0;
}
.section-transport__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.section-transport__count {
  flex-shrink: 0;
  margin-inline-start: auto;
}
</style>
