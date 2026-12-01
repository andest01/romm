<script setup lang="ts">
import GameListRow from "@/components/Gallery/GameListRow.vue";
import type { ItemEmits, ItemProps } from "../item.props";

const props = defineProps<ItemProps>();
const emit = defineEmits<ItemEmits>();

function highlight(): void {
  if (props.row) emit("press", props.row.hoverActions);
}

// The row forwards `$attrs` to its root but declares neither listener.
const listeners = { onMouseenter: highlight, onFocusin: highlight };
</script>

<template>
  <GameListRow :rom="row" v-bind="listeners" />
</template>
