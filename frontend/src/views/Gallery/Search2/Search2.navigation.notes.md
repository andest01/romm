# Search2.navigation notes

How a gamer moves around Search2, written down exactly as it works today.

> "How can we create a good system that allows a gamer to navigate this panel, cogently and consistently, using their gamepad."
> "we can help them solve their website as a game engine system."
> "I feel that the layout file is an excellent way to lay down broad guarantees of navigation and a11y and keyboard capabilities."

| Piece                                            | File                                             | Status                  |
| ------------------------------------------------ | ------------------------------------------------ | ----------------------- |
| The rules (pure, no Vue)                         | `Search2.navigation.ts`, `waypoints.matrix.ts`   | Built, unit tested      |
| F6 and right stick jumps, landmarks, focus frame | `Search2.layout.vue`, `waypoints.engine.ts`      | Built, in the layout    |
| D-pad crossing, memory, walls, back table, Y     | `Search2.layout.vue`, `Search2.back.ts`          | Built, in the layout    |
| LT / RT open and close the panels                | `Search2.panels.ts`                              | Built, in the layout    |
| Transition event, wall feel                      | `src/waypoints/`                                 | Built, in the layout    |
| Prompt bar, gliding frame                        | `Search2.layout.navigation.stories.ts` (the lab) | Prototype, stories only |

## 1. Why

Today the pad is a keyboard (`useGamepad`), and focus moves to whatever control is nearest in pixels (`useSpatialNav`). That gives every control pad support for free. Seen as a game designer would see it, it has six faults:

1. **Moves between areas are guessed from pixels.** The same press lands somewhere different as scroll and window size change.
2. **No area remembers where you were.**
3. **B falls through to `router.back()`**, so one press can leave the page.
4. **Who owns the arrow keys is implicit:** a role list plus listener order.
5. **Nothing says what the buttons do.**
6. **An edge gives no feedback.** A press that goes nowhere feels broken.

The `PixelGuessVsDeclared` story shows fault 1 next to the fix.

## 2. The map is one matrix

The layout describes itself as a matrix of areas. Everything else is derived from it, so the CSS grid and the navigation can never disagree.

```mermaid
flowchart LR
  M["Matrix<br/>(one per layout state)"]
  M --> A["CSS grid-template-areas<br/>search2NavigationGridAreas"]
  M --> N["Neighbors per direction<br/>waypointsNeighbors"]
  M --> O["F6 order<br/>waypointsOrder"]
```

There are three matrices; `search2NavigationMatrixFor(status, coversGames)` picks one.

| State   | Matrix                                 | When                                                    |
| ------- | -------------------------------------- | ------------------------------------------------------- |
| Docked  | `query query` / `advancedSearch games` | Advanced search revealed, wide screen                   |
| Hidden  | `query` / `games`                      | Advanced search hidden                                  |
| Covered | `query` / `advancedSearch`             | Advanced search revealed on a phone, covering the games |

### Neighbors in the docked matrix

```mermaid
flowchart TB
  Q["query"]
  AS["advancedSearch"]
  G["games"]
  Q -- down --> AS
  Q -- "down (if you came from games)" --> G
  AS -- up --> Q
  AS -- right --> G
  G -- up --> Q
  G -- left --> AS
```

Every other direction is a **wall**: up from the query, left from the advanced search, right and down from the games.

**The neighbor rule.** Start from every cell the area occupies and step in the direction until you reach a different area. Collect what you find in reading order. If the area you came from is among them, go back there; otherwise take the first. If nothing was found, it's a wall.

## 3. What one key press does

The lab runs this for every key press inside the layout. Widgets and grids get the key first: anything they already claimed (`defaultPrevented`) is left alone.

```mermaid
flowchart TD
  K[Key press] --> C{Already claimed?}
  C -- yes --> Z[Leave it alone]
  C -- no --> E{Escape / pad B?}
  E -- yes --> B[Back table, section 5]
  E -- no --> R{Arrow key?}
  R -- no --> Z
  R -- yes --> T{Left / right in a text field?}
  T -- yes --> Z
  T -- no --> F{Focus on the area itself?}
  F -- "yes, and it has controls" --> IN[Enter the area: memory, entry, first control]
  F -- "no, or the area is empty" --> S{Spatial move inside this area finds a control?}
  S -- yes --> MV[Move there]
  S -- no --> NB{Declared neighbor?}
  NB -- yes --> X[Cross to the neighbor and enter it]
  NB -- no --> W[Wall: nudge the frame, rumble the pad]
```

F6 and the right stick skip all of this and jump straight to an area: F6 to the next or previous one, the stick to the neighbor it points at. Both resume the same way: if the area remembers a control, focus lands on it, so A picks up where you left off. Otherwise focus lands on the area itself, so a screen reader announces it.

> "When i use the Right Stick to enter into a region, if there is a "remembered" item i would like it to be focused if possible."

> "harmony between F6 and sticks should be achieved. sticks go first"

## 4. Entering an area

When focus crosses into an area, it lands on the first of these that exists:

1. **Memory:** the control you last focused there. It's kept by `data-focus-key` when the control has one, so it survives a reload or a reorder (`MemorySurvivesReorder`).
2. **The entry point:** the control marked `data-waypoint-entry` (`EntryPoints`).
3. **The first visible control.**
4. **The area itself**, so an empty area still takes focus and never traps you (`EmptyArea`).

```mermaid
sequenceDiagram
  actor P as Player
  participant L as Lab (layout to be)
  participant G as games
  participant AS as advancedSearch
  P->>G: focus Game 9
  Note over L: memory[games] = rom-9
  P->>L: ← (no control further left inside games)
  L->>AS: cross to the neighbor, focus Platform
  P->>L: →
  L->>G: cross back, memory says rom-9
  Note over P,G: Focus is on Game 9 again
```

## 5. The back table

B always walks one rung toward home and says in advance what it will do (`B will:` in the HUD, the B label in the prompt bar). `search2NavigationBackStep` decides the rung.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Covered: advanced search covers the games
  [*] --> Elsewhere: focus in games or advanced search
  [*] --> QueryWithText: focus in the query, text typed
  [*] --> QueryEmpty: focus in the query, no text
  Covered --> Elsewhere: B closes the advanced search
  Elsewhere --> QueryWithText: B goes to the query
  QueryWithText --> QueryEmpty: B clears the text
  QueryEmpty --> Left: B, if lastStep is "leave"
  QueryEmpty --> QueryEmpty: B, if lastStep is "stay" (wall)
  Left --> [*]
```

## 6. Button grammar

| Button         | Meaning                                                    |
| -------------- | ---------------------------------------------------------- |
| D-pad / stick  | Move (section 3)                                           |
| A              | Activate the focused control                               |
| B              | One rung back (section 5)                                  |
| LT / RT        | Open / close the advanced search / details                 |
| Right stick    | Jump to the area it points at (section 3)                  |
| Y              | Toggle the advanced search; focus goes in, then comes back |
| X              | The current area's own action (games: shuffle in the lab)  |
| LB / RB, Start | Stay with AppNav                                           |

## 7. Seeing where you are

In keyboard and pad modes only, the area holding focus gets a thin full ring, an inner brand glow and bold corner brackets. The other areas dim to 62%. A wall nudges the frame 4px toward the press. The frame is drawn by the layout above the content, so nothing inside an area can hide it. The `GlidingFrame` story glides the frame between areas with a View Transition. See `Search2.layout.notes.md`.

## 8. Safety rules

- **Never trap.** Every area is reachable, and an empty area still takes focus.
- **Never leave silently.** B leaves the page only from the last step, and only if that rung is "leave".
- **Never focus a hidden control.** The covered games drop out of the matrix.
- **Never steal a key a widget claimed.**
- **A reload never loses your place.**
- **Every press either moves focus or hits a visible wall.**

## 9. Where the state lives (and what it cost the store)

Navigation adds **nothing** to the Search2 store. `Search2.interface.ts` is unchanged by this work.

```mermaid
flowchart LR
  subgraph Store["Search2 store (Search2.interface.ts)"]
    S1[advancedSearchChoice]
    S2[activeRomId]
    S3["params (search term)"]
  end
  subgraph Layout["Layout (DOM-local, never stored)"]
    L1[current area]
    L2[came-from area]
    L3[memory per area]
  end
  Y[Y button] -- toggleAdvancedSearch --> S1
  CL[B: clear the query] -. "needs an action, see below" .-> S3
  L3 -. "games memory should become" .-> S2
```

What navigation needs from the store, and where the store comes up short:

| Need                                      | Store today                                                                | Verdict                                                                                                 |
| ----------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Y toggles the advanced search             | `toggleAdvancedSearch()`, `advancedSearchChoice`                           | Fits as is                                                                                              |
| Phones cover, wide screens dock           | `advancedSearchChoice: "auto"`, decided by the layout's breakpoint         | Fits as is                                                                                              |
| B clears the query                        | No search-term field or clear action; the term sits inside `Search2Params` | **Gap:** a `clearQuery` action (or a term in the draft params)                                          |
| Memory in the games                       | `activeRomId` already names the current game                               | **Overlap:** the games' memory should read `activeRomId`, not keep a second copy ("one home per value") |
| Current area, came-from, memory elsewhere | Nothing                                                                    | Belongs in the layout, not the store: it's focus, not search state                                      |

## 10. Open decisions (settle them by playing the stories)

- B's last step: leave the page, or stay at the empty query (`BackTable`, the `lastStep` control).
- Do Y and X mean the right things (`VirtualPad`, `PromptBar`)?
- ~~Edge logic in Search2 only, or a `nav:edge` hook in `useSpatialNav` for the whole app?~~ Walls stay walls. Nothing falls through to AppNav.

  > "walls have excellent feedback now, so leave the walls as walls. they tell the user "no" and users are satisfied."

- The prompt bar now or later?

## 11. Phases

- **P0 (done):** this spec, the pure rules, the lab stories, and the panel focus treatment.
- **P1 (done):** the layout's CSS areas come from the matrix, and D-pad edges cross to declared neighbors.
- **P2 (done, one gap):** memory and entry points in the layout. The games' memory does not read `activeRomId` yet.
- **P3 (done):** the back table and Y (a `toggleAdvancedSearch` emit), plus a `clearQuery` emit.
- **P4:** the prompt bar and the gliding frame.
- ~~**P5:** propose `nav:edge` upstream to `useSpatialNav`.~~ Dropped: walls stay walls.

## 12. The lab stories

`Search2/Search2.layout/Navigation` renders the real `Search2Layout` with lo-fi areas: a search box and two buttons; six filters and Reset; a toolbar and 12 game tiles. The HUD shows the matrix with the current area lit, the area, the focused control, what B will do, and a log. The virtual pad sends the same events a real pad does, so anyone can play without one.

| Story                  | What to try                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| AreaMap                | F6 lights each area in order                                                                         |
| PixelGuessVsDeclared   | Focus Reset on each side, press →                                                                    |
| DeclaredNeighbors      | → from a filter, then ↑, then ↓                                                                      |
| AreaMemory             | ← from Game 9, then →                                                                                |
| EntryPoints            | → from a filter lands on Game 1                                                                      |
| MemorySurvivesReorder  | X on a game, and focus follows it                                                                    |
| Walls                  | ← from a filter, ↑ from the search box                                                               |
| BackTable              | Type, focus a game, press Escape four times                                                          |
| YTogglesAdvancedSearch | Y three times from a game                                                                            |
| AdvancedSearchHidden   | ← from Game 1 is a wall                                                                              |
| EmptyArea              | → into empty games, then ↑                                                                           |
| PromptBar              | Move around and watch the labels                                                                     |
| GlidingFrame           | Cross areas with the D-pad                                                                           |
| VirtualPad             | Free play                                                                                            |
| PhoneCovered           | B closes the cover first (kept last: its phone viewport leaks into later stories in the test runner) |
