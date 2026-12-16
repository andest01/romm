import type { Search2NavigationMatrix } from "@/views/Gallery/Search2/Search2.navigation";

export interface WaypointsTutorialArea {
  label: string;
  chrome?: readonly string[];
  content: readonly string[];
  entry?: string;
}

export interface WaypointsTutorialMap {
  id: string;
  title: string;
  blurb: string;
  matrix: Search2NavigationMatrix<string>;
  areas: Readonly<Record<string, WaypointsTutorialArea>>;
  home: string;
  columns?: string;
  rows?: string;
}

const tiles = (count: number) =>
  Array.from({ length: count }, (_, i) => `Tile ${i + 1}`);

export const WAYPOINTS_TUTORIAL_MAPS = {
  classic: {
    id: "classic",
    title: "Classic",
    blurb:
      "A search bar, a filters panel, a grid of games and an info panel. The shape Search2 has.",
    matrix: [
      ["filters", "bar", "info"],
      ["filters", "grid", "info"],
    ],
    columns: "minmax(200px, 1fr) minmax(0, 3fr) minmax(200px, 1fr)",
    rows: "auto minmax(0, 1fr)",
    home: "grid",
    areas: {
      bar: { label: "Bar", content: ["Search", "Sort", "View"] },
      filters: {
        label: "Filters",
        chrome: ["Close"],
        content: ["Nintendo 64", "PlayStation", "Mega Drive", "Clear filters"],
      },
      grid: { label: "Grid", content: tiles(160) },
      info: {
        label: "Info",
        chrome: ["Close"],
        content: ["Rate", "Share", "Play"],
        entry: "Play",
      },
    },
  },
  pinwheel: {
    id: "pinwheel",
    title: "Pinwheel",
    blurb:
      "Four arms around a core, each arm turning the corner. Grid areas must be rectangles, so a donut becomes a pinwheel. Who is next to whom?",
    matrix: [
      ["north", "north", "east"],
      ["west", "core", "east"],
      ["west", "south", "south"],
    ],
    columns: "1fr 1fr 1fr",
    rows: "1fr 1fr 1fr",
    home: "core",
    areas: {
      north: { label: "North", content: ["N1", "N2", "N3"] },
      east: { label: "East", content: ["E1", "E2", "E3"] },
      south: { label: "South", content: ["S1", "S2", "S3"] },
      west: { label: "West", content: ["W1", "W2", "W3"] },
      core: { label: "Core", content: ["Core"] },
    },
  },
  needle: {
    id: "needle",
    title: "Needle",
    blurb:
      "A tall, narrow panel with a Close button in its header. Press Right from a filter and watch where focus goes.",
    matrix: [
      ["needle", "bar"],
      ["needle", "main"],
    ],
    columns: "180px minmax(0, 1fr)",
    rows: "auto minmax(0, 1fr)",
    home: "main",
    areas: {
      needle: {
        label: "Needle",
        chrome: ["Close"],
        content: ["Nintendo 64", "PlayStation", "Mega Drive", "Game Boy"],
      },
      bar: { label: "Bar", content: ["Search"] },
      main: { label: "Main", content: tiles(9) },
    },
  },
  emptyRoom: {
    id: "emptyRoom",
    title: "Empty room",
    blurb:
      "The middle room has nothing to focus. Walk into it: you should land on the room itself, never get stuck, and be able to walk out.",
    matrix: [["left", "empty", "right"]],
    columns: "1fr 1fr 1fr",
    rows: "minmax(0, 1fr)",
    home: "left",
    areas: {
      left: { label: "Left", content: ["L1", "L2"] },
      empty: { label: "Empty", content: [] },
      right: { label: "Right", content: ["R1", "R2"] },
    },
  },
  staircase: {
    id: "staircase",
    title: "Staircase",
    blurb:
      "Each step overlaps the next by one column. Down from the top step: does it go to the step below, or fall to the floor?",
    matrix: [
      ["one", "one", "two", "two"],
      ["floor", "three", "three", "two"],
      ["floor", "floor", "floor", "four"],
    ],
    columns: "1fr 1fr 1fr 1fr",
    rows: "1fr 1fr 1fr",
    home: "one",
    areas: {
      one: { label: "Step 1", content: ["A", "B"] },
      two: { label: "Step 2", content: ["C", "D"] },
      three: { label: "Step 3", content: ["E", "F"] },
      four: { label: "Step 4", content: ["G"] },
      floor: { label: "Floor", content: ["H", "I", "J"] },
    },
  },
  hallOfMirrors: {
    id: "hallOfMirrors",
    title: "Hall of mirrors",
    blurb:
      "Two rooms with the same buttons. Focus keys are per area, so leaving one room and coming back lands where you left that room, not the other.",
    matrix: [["mirror", "glass"]],
    columns: "1fr 1fr",
    rows: "minmax(0, 1fr)",
    home: "mirror",
    areas: {
      mirror: { label: "Mirror", content: ["One", "Two", "Three", "Four"] },
      glass: { label: "Glass", content: ["One", "Two", "Three", "Four"] },
    },
  },
  headerOnly: {
    id: "headerOnly",
    title: "Header only",
    blurb:
      "A panel whose content is empty, so only its Close is left. The ladder skips content and settles on the chrome rung.",
    matrix: [["list", "panel"]],
    columns: "minmax(0, 2fr) minmax(200px, 1fr)",
    rows: "minmax(0, 1fr)",
    home: "list",
    areas: {
      list: { label: "List", content: tiles(6) },
      panel: { label: "Panel", chrome: ["Close"], content: [] },
    },
  },
  oneGiantArea: {
    id: "oneGiantArea",
    title: "One giant area",
    blurb:
      "A single area fills the room. Every edge is a wall, F6 has nowhere to go, and all movement is the inside level.",
    matrix: [["everything"]],
    columns: "minmax(0, 1fr)",
    rows: "minmax(0, 1fr)",
    home: "everything",
    areas: {
      everything: { label: "Everything", content: tiles(16) },
    },
  },
} as const satisfies Record<string, WaypointsTutorialMap>;

export type WaypointsTutorialMapId = keyof typeof WAYPOINTS_TUTORIAL_MAPS;

export const WAYPOINTS_TUTORIAL_MAP_IDS = Object.keys(
  WAYPOINTS_TUTORIAL_MAPS,
) as WaypointsTutorialMapId[];

export function waypointsTutorialOrder(map: WaypointsTutorialMap): string[] {
  return [...new Set(map.matrix.flat())];
}

export function waypointsTutorialGridAreas(map: WaypointsTutorialMap): string {
  return map.matrix.map((row) => `"${row.join(" ")}"`).join(" ");
}
