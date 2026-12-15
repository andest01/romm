import type { VNode } from "vue";

export type GameFactTileArea = "picture" | "title" | "facts" | "badges";

export type GameFactTileLayoutSlots = {
  [Area in GameFactTileArea]?: () => VNode[];
};
