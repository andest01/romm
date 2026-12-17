import { FOCUS_KEY_ATTRIBUTE } from "@/utils/spatialNav";
import type { WaypointsTutorialKey } from "@/waypoints/tutorial/tutorial.key";
import { WAYPOINTS_ENTRY_ATTRIBUTE } from "@/waypoints/waypoints.entry";
import {
  WAYPOINTS_ATTRIBUTE,
  WAYPOINTS_ZONE_ATTRIBUTE,
} from "@/waypoints/waypoints.matrix";

export interface WaypointsTutorialTerm {
  term: string;
  meaning: string;
  alias?: string;
  where?: string;
  key?: WaypointsTutorialKey;
}

export interface WaypointsTutorialTermGroup {
  title: string;
  terms: readonly WaypointsTutorialTerm[];
}

export const WAYPOINTS_TUTORIAL_GLOSSARY: readonly WaypointsTutorialTermGroup[] =
  [
    {
      title: "The map",
      terms: [
        {
          term: "Area",
          alias: "waypoint (in code)",
          meaning: "One named region of a layout, such as the bar or the grid.",
          where: WAYPOINTS_ATTRIBUTE,
        },
        {
          term: "Matrix",
          meaning:
            "The grid of area names for one layout state. The CSS grid and the neighbor map both come from it.",
          where: "WaypointsMatrix",
        },
        {
          term: "Neighbor",
          meaning:
            "The area next to another in a direction, read from the matrix.",
        },
        {
          term: "Wall",
          meaning:
            "A direction with no neighbor. A press there bumps instead of moving.",
          key: "wall",
        },
        {
          term: "Here",
          meaning:
            "The area and zone that hold focus now, written as a path such as info.content.",
          key: "here",
        },
      ],
    },
    {
      title: "Moving",
      terms: [
        {
          term: "Two levels",
          meaning:
            "Move inside an area first; cross to a neighbor only when nothing is left that way.",
        },
        {
          term: "Crossing",
          meaning: "Leaving one area for its neighbor at the area's edge.",
        },
        {
          term: "Claim",
          meaning:
            "Waypoints taking an arrow press. It leaves the press to a text field until the caret reaches the edge, to a widget that uses arrows itself, and to anything under an open dialog.",
          where: "waypointsEngineClaimsArrow",
        },
        {
          term: "Lined up",
          meaning:
            "When an area has several neighbors that way, crossing picks the one level with the control you left from.",
          where: "waypointsEngineAligned",
        },
        {
          term: "Jump",
          meaning:
            "Going straight to an area: F6, the right stick, LT and RT. Lands on the control you left there, or on the area itself.",
        },
        {
          term: "Cone",
          meaning: "The 45 degree wedge a move searches in.",
        },
        {
          term: "Diagonal",
          meaning:
            "A candidate outside the cone, taken only when nothing lies inside it.",
        },
      ],
    },
    {
      title: "Inside an area",
      terms: [
        {
          term: "Zone",
          meaning:
            "A part of an area with a role: chrome or content. Zones nest inside areas the way areas sit in the matrix, so moving between them is the same exercise one level down.",
          where: WAYPOINTS_ZONE_ATTRIBUTE,
          key: "zone",
        },
        {
          term: "Path",
          meaning:
            "An area and a zone joined by a dot, such as info.chrome. Debug names read as paths so the hierarchy shows.",
          where: "waypointsPath",
        },
        {
          term: "Chrome",
          meaning:
            "The area's own controls, such as a header and its Close button.",
        },
        {
          term: "Content",
          meaning: "What the area holds; the part it exists for.",
        },
        {
          term: "Entry mark",
          meaning: "The control an area asks to be focused first.",
          where: WAYPOINTS_ENTRY_ATTRIBUTE,
          key: "marked",
        },
        {
          term: "Focus key",
          meaning:
            "A name on a control that finds it again after it re-renders.",
          where: FOCUS_KEY_ATTRIBUTE,
        },
      ],
    },
    {
      title: "Entering",
      terms: [
        {
          term: "Memory",
          meaning:
            "The control each area and each zone last held, used when you come back.",
          where: "useWaypointsEngineMemory",
          key: "remembered",
        },
        {
          term: "Lands next",
          meaning:
            "Where entering an area would put focus right now. The engine works it out with the same function the arrow keys use, so the prediction cannot drift from the behaviour.",
          where: "waypoints.peek",
          key: "lands",
        },
        {
          term: "Entry ladder",
          meaning:
            "How a control is picked on entering an area: remembered, marked, content, chrome, then the area itself.",
          where: "WAYPOINTS_ENTRY_LADDER",
        },
        {
          term: "Rung",
          meaning: "One step of a ladder.",
        },
        {
          term: "Recovery",
          meaning:
            "Putting focus back in an area when the focused control vanishes or is disabled.",
        },
        {
          term: "Home",
          meaning: "The area a pad lands on when nothing has focus.",
        },
      ],
    },
    {
      title: "Going back",
      terms: [
        {
          term: "Back table",
          meaning:
            "What B and Escape do, by where you are: close a panel, go to the search box, clear it, leave.",
          where: "SEARCH2_NAVIGATION_BACK_TABLE",
        },
        {
          term: "Place",
          meaning: "Where you are, as the back table sees it.",
        },
        {
          term: "Last step",
          meaning: "What happens at the very end: leave the page, or stay.",
        },
        {
          term: "Cover",
          meaning: "A panel over the main area on a small screen.",
        },
        {
          term: "Escape stack",
          meaning: "The open overlays, top first. B closes only the top one.",
        },
      ],
    },
    {
      title: "Input",
      terms: [
        {
          term: "Claim",
          meaning:
            "A handler taking a key with preventDefault, so nothing else acts on it.",
        },
        {
          term: "Modality",
          meaning: "The input in use: mouse, touch, key or pad.",
          where: "data-input on <html>",
        },
        {
          term: "Pinned and live",
          meaning:
            "Storybook's Input setting. Pinned holds one modality; live follows real devices.",
        },
      ],
    },
  ];
