<script setup lang="ts">
import { RBadge, RButton, RIcon, RSegmentedControl, RTextField } from "@/lib";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import {
  search2QueryContainerHandlers,
  useSearch2QueryContainerView,
} from "@/views/Gallery/Search2/query/query.container";

defineOptions({ inheritAttrs: false });

const search2 = useSearch2State();
const on = search2QueryContainerHandlers(search2);
const view = useSearch2QueryContainerView(search2);
</script>

<template>
  <div v-bind="$attrs" class="search2-query">
    <RTextField
      :model-value="view.text"
      :placeholder="view.placeholder"
      :aria-label="view.searchLabel"
      type="search"
      density="comfortable"
      prefix-label="inline"
      clearable
      hide-details
      class="search2-query__search"
      @update:model-value="on.text"
    >
      <template #prefix-label>
        <RIcon icon="mdi-magnify" size="16" />
      </template>
    </RTextField>
    <RBadge
      :model-value="view.filter.badged"
      :content="view.filter.count"
      color="primary"
      :inset="3"
    >
      <RButton
        variant="outlined"
        surface
        icon="mdi-filter-variant"
        rounded="circle"
        :active="view.filter.pressed"
        :aria-pressed="view.filter.pressed"
        :aria-label="view.filter.label"
        @click="on.filters"
      />
    </RBadge>
    <div class="search2-query__controls">
      <span class="search2-query__count" role="status">{{ view.count }}</span>
      <RSegmentedControl
        :model-value="view.display"
        :items="view.displays"
        variant="segmented"
        :aria-label="view.displaysLabel"
        @update:model-value="on.display"
      />
    </div>
  </div>
</template>

<style scoped src="@/views/Gallery/Search2/query/query.container.css"></style>
