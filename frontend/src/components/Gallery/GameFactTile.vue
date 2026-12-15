<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import GameFactTileLayout from "@/components/Gallery/GameFactTile.layout.vue";
import GameCard, { type CoverRatio } from "@/components/GameCard/GameCard.vue";
import PlatformIcon from "@/components/shared/PlatformIcon.vue";
import { RCheckbox, RIcon } from "@/lib";
import type { SimpleRom } from "@/stores/galleryRoms";
import { releaseYear } from "@/utils/time";

defineOptions({ inheritAttrs: false });

export interface GameFactTileProps {
  rom: SimpleRom;
  webp?: boolean;
  showPlatform?: boolean;
  selectable?: boolean;
  selected?: boolean;
  favorited?: boolean;
}

const props = withDefaults(defineProps<GameFactTileProps>(), {
  webp: false,
  showPlatform: true,
  selectable: false,
  selected: false,
  favorited: false,
});

export interface GameFactTileEmits {
  select: [event: MouseEvent];
  open: [event: MouseEvent];
  nameKeydown: [event: KeyboardEvent];
  nameContextmenu: [event: MouseEvent];
  ratio: [payload: CoverRatio];
}

const emit = defineEmits<GameFactTileEmits>();

defineSlots<{
  badges?: () => unknown;
  actions?: () => unknown;
}>();

const { t } = useI18n();

const name = computed<string>(() => props.rom.name ?? props.rom.fs_name_no_ext);
const platformName = computed<string | null>(() =>
  props.showPlatform
    ? props.rom.platform_custom_name || props.rom.platform_display_name
    : null,
);
const year = computed<number | null>(() =>
  releaseYear(props.rom.metadatum?.first_release_date),
);
</script>

<template>
  <div
    v-bind="$attrs"
    class="game-fact-tile r-list-compact"
    :class="{ 'game-fact-tile--selected': selected }"
  >
    <div class="game-fact-tile__select">
      <RCheckbox
        v-if="selectable"
        class="game-fact-tile__check"
        :model-value="selected"
        shape="circle"
        size="sm"
        color="primary"
        bare
        hide-details
        decorative
        @click="emit('select', $event)"
      />
    </div>

    <GameFactTileLayout class="game-fact-tile__layout">
      <template #picture>
        <div class="game-fact-tile__cover">
          <GameCard
            :rom="rom"
            size="xs"
            :webp="webp"
            decorative
            :show-title="false"
            :show-platform-icon="showPlatform"
            @ratio="emit('ratio', $event)"
          />
        </div>
      </template>

      <template #title>
        <a
          :href="`/rom/${rom.id}`"
          class="game-fact-tile__name"
          @click="emit('open', $event)"
          @keydown="emit('nameKeydown', $event)"
          @contextmenu="emit('nameContextmenu', $event)"
        >
          {{ name }}
        </a>
      </template>

      <template #facts>
        <div class="r-list-compact__facts">
          <template v-if="platformName">
            <PlatformIcon
              class="game-fact-tile__facts-icon"
              :slug="rom.platform_slug"
              :fs-slug="rom.platform_fs_slug"
              :alt="platformName"
              :size="14"
              :show-tooltip="false"
            />
            <span>{{ platformName }}</span>
          </template>
          <span v-if="platformName && year" class="r-list-compact__dot">·</span>
          <span v-if="year">{{ year }}</span>
          <template v-if="favorited">
            <span v-if="platformName || year" class="r-list-compact__dot"
              >·</span
            >
            <RIcon
              icon="mdi-heart"
              size="11"
              class="game-fact-tile__fav"
              :aria-label="t('rom.favorite')"
            />
          </template>
        </div>
      </template>

      <template v-if="$slots.badges" #badges>
        <div class="game-fact-tile__badges" @click.stop>
          <slot name="badges" />
        </div>
      </template>
    </GameFactTileLayout>

    <div v-if="$slots.actions" class="game-fact-tile__actions" @click.stop>
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.game-fact-tile {
  position: relative;
}

.game-fact-tile__select {
  flex: none;
  width: var(--r-list-select-w);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}

.game-fact-tile__check {
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--r-motion-fast) var(--r-motion-ease-out);
}
.game-fact-tile:hover .game-fact-tile__check,
.game-fact-tile:focus-within .game-fact-tile__check,
.game-fact-tile--selected .game-fact-tile__check {
  opacity: 1;
  pointer-events: auto;
}

.game-fact-tile__layout {
  align-self: stretch;
}

.game-fact-tile__cover {
  display: flex;
  align-items: center;
  justify-content: center;
}
.game-fact-tile__cover :deep(.r-gc__art) {
  max-width: var(--r-card-art-h);
}
.game-fact-tile__cover :deep(.r-gc__art > img) {
  object-fit: contain !important;
}

.game-fact-tile__name {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  min-width: 0;
  line-height: 1.25;
  font-size: var(--r-font-size-md);
  font-weight: var(--r-font-weight-medium);
  color: var(--r-color-fg);
  text-decoration: none;
}
.game-fact-tile__name::after {
  content: "";
  position: absolute;
  inset: 0;
}
.game-fact-tile__check,
.game-fact-tile__badges,
.game-fact-tile__actions {
  position: relative;
  z-index: 1;
}

.game-fact-tile__name:focus-visible {
  outline: none;
}
html:not([data-input]) .game-fact-tile:has(.game-fact-tile__name:focus-visible),
html[data-input="key"] .game-fact-tile:has(.game-fact-tile__name:focus-visible),
html[data-input="pad"]
  .game-fact-tile:has(.game-fact-tile__name:focus-visible) {
  box-shadow: inset 0 0 0 var(--r-focus-ring-width) var(--r-color-focus);
}

.game-fact-tile__facts-icon,
.game-fact-tile__fav {
  flex-shrink: 0;
}
.game-fact-tile__fav {
  color: var(--r-color-brand-primary);
}

.game-fact-tile__badges,
.game-fact-tile__actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
</style>
