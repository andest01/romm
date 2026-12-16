# Search2 navigation tutorial

A plan for teaching the Search2 navigation system to people, and for selling it to the team. Nothing here is built yet.

## Why

- The system is getting ahead of the people who have to own it. They need to catch up on the concepts before they judge the code.
- The team needs a reason to adopt it. That takes clear support and documentation that is fun to use.
- Our preconceptions about layout navigation need breaking. Strange layouts that a human can pick and play, like the test rooms game studios build to try a mechanic, do that better than prose.
- Less JavaScript where we can, and JavaScript only where it adds order and clear structure. The tutorial should show that split.

## The split between HTML, CSS and JavaScript

| Lives in                    | What                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| HTML                        | zones (`data-waypoint-zone="chrome"`), entry marks (`data-waypoint-entry`), focus keys (`data-focus-key`), landmarks and labels |
| CSS                         | the grid, generated from the matrix; frames, dimming and rings gated on `data-input`                                            |
| Data (TypeScript constants) | the matrix, the entry ladder, the back table                                                                                    |
| JavaScript                  | reads the data and moves focus; nothing else                                                                                    |

An "inspect" toggle in the tutorial overlays each element's `data-*` attributes on the stage, so people see the structure is in the markup.

## Prerequisite: one engine, any map

The real engine only knows Search2's four waypoints today. The Navigation lab runs a copy of it. Strange levels are only honest if they run the real engine, so:

- waypoint names become strings;
- the matrix and the ladders become inputs;
- Search2 becomes one map among many;
- the lab copy goes away.

## Structure

```
Search2/Search2.navigation
├─ Anatomy        labelled pictures of the parts, before any rules
├─ Tutorial       one chapter per rule
├─ Glossary       one line per term, one home per word
├─ Levels         the playground: one story, level picker in Controls, no play
└─ test           one test per chapter, proving its claim
```

## Anatomy lessons

Show the parts and their names before any rules. Each lesson is a live stage with callouts that switch on and off. The stage is a real layout, not a drawing.

1. **Anatomy of a layout:** the root, its areas, the grid lines, each area's frame, and the matrix drawn beside it with the same names. The point is that the CSS grid and the matrix are one thing written twice.
2. **Anatomy of an area:** the landmark, its chrome zone (a header with Close), its content, the marked entry control, the focusable controls in order, and their focus keys.
3. **Anatomy of a press:** one D-pad press traced through each step:
   1. The pad becomes an arrow key.
   2. A widget may claim the key.
   3. If not, a move inside the area.
   4. At the edge, the area's neighbor.
   5. The entry ladder picks the control.
   6. Focus lands, and the ring shows (key and pad only).
4. **Anatomy of a back press:** where you are, which rule applies, which step runs, where you end up.
5. **Anatomy of a cover:** the same layout docked and covered, side by side. What the cover hides, and what the escape stack holds.

## Tutorial chapters

1. The map
2. Two levels: move inside an area, cross at its edge
3. Walls: every press moves focus or visibly bumps
4. Jumps: F6, right stick, LT/RT
5. Memory: leave from tile 7, come back to tile 7; focus keys survive re-renders
6. The entry ladder, with the active rung lit
7. Recovery: the focused control vanishes or disables
8. The back table as a state machine you can watch
9. Covers and the escape stack
10. The cone: why "right" can mean up and right (the Close bug, as a lesson)
11. Modality: rings only for keyboard and pad

Each chapter has:

- a tiny stage of three to six chunky areas, nothing Search2-specific;
- a HUD that shows the data: the matrix with your cell lit, the ladder with its rung lit, a log of moves;
- a short "try it" list of goals that tick off as you do them;
- a Before/After switch: pixel-guess navigation against declared navigation, from the same start;
- a virtual pad for people without a controller;
- a paired test story under `test`.

## Levels

| Level           | What it challenges                                                 |
| --------------- | ------------------------------------------------------------------ |
| Donut           | an area surrounded by another: which one is the neighbor?          |
| L-shape         | one area with two edges facing the same neighbor                   |
| Staircase       | neighbors that look diagonal but are declared straight             |
| Needle          | a tall, narrow panel with a header button; reproduces the cone bug |
| Empty room      | nothing focusable; never trap                                      |
| Header-only     | only chrome; the ladder falls to the chrome rung                   |
| Hall of mirrors | the same map right to left                                         |
| Shrinking room  | content disappears under focus; recovery                           |
| One giant area  | no crossings; the second level never fires                         |

## Glossary

One line per term. Where the code uses two words for one idea, the glossary picks one and lists the other as an alias.

| Term            | Meaning                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| Area            | One named region of a layout (query, advanced search, games, details). Alias: waypoint, the name in code.     |
| Matrix          | The grid of area names for one layout state. The CSS grid and the neighbor map both come from it.             |
| Neighbor        | The area next to another in a direction, read from the matrix.                                                |
| Wall            | A direction with no neighbor. A press there bumps instead of moving.                                          |
| Crossing        | Leaving one area for its neighbor at the area's edge.                                                         |
| Two levels      | Moving inside an area first, and crossing only when there's nothing further that way.                         |
| Jump            | Moving straight to an area: F6, the right stick, LT and RT. Lands on the control you left there, or the area. |
| Memory          | The control each area last held, found again when you return.                                                 |
| Focus key       | A `data-focus-key` value that finds a remembered control after a re-render.                                   |
| Zone            | A part of an area with a role: chrome or content. Set in HTML with `data-waypoint-zone`.                      |
| Chrome          | An area's own controls, such as a panel's header and its Close button.                                        |
| Content         | What the area holds: the part the area exists for.                                                            |
| Entry mark      | `data-waypoint-entry`: the control a part wants focused first.                                                |
| Entry ladder    | The order used to pick a control when entering an area: remembered, marked, content, chrome, the area itself. |
| Rung            | One step of a ladder.                                                                                         |
| Recovery        | Putting focus back in an area when the focused control vanishes or is disabled.                               |
| Home            | The area pad focus lands on when nothing has focus.                                                           |
| Back table      | What B and Escape do, by where you are: close the panel, go to the search box, clear it, leave the page.      |
| Place           | Where you are, as the back table sees it (in details, in the query with text, and so on).                     |
| Last step       | What the back table does at the very end: leave the page, or stay.                                            |
| Docked          | A panel beside the games.                                                                                     |
| Cover           | A panel over the games, on smaller screens.                                                                   |
| Escape stack    | The open overlays, top first. Escape and B close only the top one.                                            |
| Claim           | A handler taking a key with `preventDefault`, so nothing else acts on it.                                     |
| Modality        | The input in use (mouse, touch, key, pad), set as `data-input` on `<html>`.                                   |
| Pinned and live | Storybook's Input setting: pinned holds one modality; live follows real devices.                              |
| Cone            | The 45 degree wedge a spatial move searches in.                                                               |
| Diagonal        | A candidate outside the cone, taken only when nothing lies inside it.                                         |

## The poster

One picture of the whole system, to hang in a PR, a docs page or a meeting. Light skin.

Candidate forms:

1. **Exploded layers.** The layout drawn as stacked layers pulled apart: HTML structure (areas, zones, marks), the CSS grid, the data (matrix, ladders), and a thin JavaScript layer on top. Shows the "less JavaScript" split at a glance.
2. **One press, traced.** A single D-pad press as a path from the controller to a focused control, branching at each decision: claimed, moved inside, wall, crossed, which rung.
3. **Subway map.** Areas as stations, neighbors as lines, walls as line ends, jumps as express lines. Easy to read, but it hides the inside-an-area level.
4. **State machine.** The back table alone, as places and steps.

Proposed poster, three bands:

- **Top: anatomy.** The exploded layers, labelled with glossary terms.
- **Middle: a press, traced.** The path from controller to focus, with the entry ladder as a small vertical ladder where the path lands.
- **Bottom: ladders and glossary.** The entry ladder and back table side by side, and a strip of the ten most important terms.

The poster's labels use the glossary's words exactly, and the tutorial's chapter titles match the poster's labels, so a reader can go from the picture to the chapter.

## Open questions

1. Generalize the engine first, or prototype on the lab copy to sell sooner?
2. MDX pages for the prose, or everything in `.stories.ts`?
3. First slice: Anatomy 1 to 3, chapters 1, 2 and 6, and the Donut, Needle, Empty room and Shrinking room levels?
4. Area or waypoint: which word do we teach? The code says waypoint; people say area.
5. Poster first, as the sales piece, or after the first slice so it shows real behavior?
6. The cone fix (sideways moves skip chrome, chrome only by Up, or a narrower cone): settle it before chapter 10, or let chapter 10 show the bug and its options?
