import {
  computed,
  ref,
  shallowRef,
  type ComputedRef,
  type Ref,
  type ShallowRef,
} from "vue";
import type { Search2Position } from "@/views/Gallery/Search2/Search2.interface";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";

export type Search2StateGamesSelectionRomId = Search2RomModel["id"];

export type Search2StateGamesSelectionRomOf = (
  id: Search2StateGamesSelectionRomId | null,
) => Search2RomModel | null;

export type Search2StateGamesSelectionIds =
  ReadonlySet<Search2StateGamesSelectionRomId>;

export type Search2StateGamesSelectionByPosition = ReadonlyMap<
  Search2Position,
  Search2RomModel
>;

export interface Search2StateGamesSelection {
  activeRomId: Ref<Search2StateGamesSelectionRomId | null>;
  selectedRomIds: ShallowRef<Search2StateGamesSelectionIds>;
  activeRom: ComputedRef<Search2RomModel | null>;
  isSelected: (id: Search2StateGamesSelectionRomId) => boolean;
  setActiveRom: (id: Search2StateGamesSelectionRomId | null) => void;
  setSelected: (id: Search2StateGamesSelectionRomId, selected: boolean) => void;
  clearSelection: () => void;
}

export function useSearch2StateGamesSelection(
  romOf: Search2StateGamesSelectionRomOf,
): Search2StateGamesSelection {
  const activeRomId = ref<Search2StateGamesSelectionRomId | null>(null);
  const selectedRomIds = shallowRef<Search2StateGamesSelectionIds>(new Set());

  return {
    activeRomId,
    selectedRomIds,
    activeRom: computed(() => romOf(activeRomId.value)),
    isSelected: (id) => selectedRomIds.value.has(id),
    setActiveRom: (id) => {
      activeRomId.value = id;
    },
    setSelected: (id, selected) => {
      selectedRomIds.value = search2StateGamesSelectionToggled(
        selectedRomIds.value,
        id,
        selected,
      );
    },
    clearSelection: () => {
      selectedRomIds.value = new Set();
    },
  };
}

export function search2StateGamesSelectionFind(
  byPosition: Search2StateGamesSelectionByPosition,
  id: Search2StateGamesSelectionRomId | null,
): Search2RomModel | null {
  if (id === null) return null;
  return Array.from(byPosition.values()).find((rom) => rom.id === id) ?? null;
}

export function search2StateGamesSelectionToggled(
  selected: Search2StateGamesSelectionIds,
  id: Search2StateGamesSelectionRomId,
  on: boolean,
): Search2StateGamesSelectionIds {
  if (selected.has(id) === on) return selected;
  return on
    ? new Set([...selected, id])
    : new Set([...selected].filter((other) => other !== id));
}
