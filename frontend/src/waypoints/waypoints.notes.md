# Waypoints

Focus navigation for keyboard, mouse and gamepad, as a system a page uses rather than code a page owns. Search2 is its first user.

> "we might want to turn this into a separate system or break this out... so far this is nice for navigation with kb and mouse and gamepad."

> "It's a heavy concept, so i feel like it needs a directory. i don't think components, composable, or islands is a perfect fit."

## Why a top-level folder

| Folder         | Why not                                                                                 |
| -------------- | --------------------------------------------------------------------------------------- |
| `components/`  | Waypoints is not a component. It is an engine, a vocabulary, a debugger and a tutorial. |
| `composables/` | One `useX` per folder. Waypoints has an engine plus types, maps, a HUD and stories.     |
| `islands/`     | Islands are features (music, netplay). Waypoints is infrastructure every page can use.  |
| `lib/`         | Primitives are `R*` components with no domain. Close in spirit, wrong in shape.         |

`src/waypoints/` sits beside `tokens/` and `router/`: one cross-cutting subsystem, one folder. "Waypoint" is the word the engine already uses, and it avoids `navigation`, which already means AppNav, the router and the `navigation` locale namespace.

## What lives here today

```
waypoints/
├─ waypoints.notes.md            this file
├─ waypoints.tutorial.notes.md   the teaching plan: anatomy, chapters, levels, glossary, poster
├─ waypoints.events.ts           the typed transition event (built, see "Built" below)
├─ waypoints.events.test.ts      type tests and emit/wall tests
├─ waypoints.feel.ts             shake + rumble on a wall, from the event
└─ tutorial/
   ├─ tutorial.maps.ts           the maps: Classic, Pinwheel, Needle, Empty room, strange levels
   ├─ tutorial.stage.ts          renders a map with the real engine
   ├─ tutorial.hud.ts            The Matrix, the ladder, the log, marks; reads only the engine
   ├─ tutorial.key.ts            the colour key: here, lands, remembered, marked, zone, wall
   ├─ tutorial.glossary.ts       one line per term
   └─ *.stories.ts               Waypoints/Anatomy, Levels, Glossary, and their tests
```

Search2 keeps `Search2.layout.hud.stories.ts`: its own Playground with this HUD beside it. Search2 uses waypoints; waypoints never imports a Search2 layout.

## What still lives in Search2, and moves next

| File                    | Generic half (moves here)                                                  | Search2 half (stays)                           |
| ----------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- |
| `Search2.waypoints.ts`  | the whole engine: matrix, zones, entry ladder, memory, registry, `observe` | nothing                                        |
| `Search2.navigation.ts` | matrix type, neighbor, zones, path, header, entry ladder, attributes       | the three Search2 matrices, the back table     |
| `Search2.back.ts`       | running a back table and claiming Escape                                   | Search2's steps (close panel, to query, clear) |

Until then the tutorial imports from `@/views/Gallery/Search2/`. That arrow points the wrong way and is the first thing to fix.

## Walls: the feel

> "fwiw i like the "shake" when it can't do it and i like the haptic feedback you give when you can't do it."

The shake nudges the frame toward the pressed direction (skipped under reduced motion). The rumble is a 60 ms `dual-rumble`, strong 0.4, weak 0.2. Both live only in the lab story (`Search2.layout.navigation.stories.ts`, `wall()` and `rumble()`). The tutorial only logs "Up: wall", and only by noticing focus did not move.

## Three ways to tell the page what happened

### 1. The engine broadcasts

The engine catches every arrow and announces through `observe()`: new kinds `blocked`, `jumped`, `stepped`, `climbed`.

- Every listener needs the engine object (the registry).
- Walls exist only inside Search2.

### 2. Silence means wall (the claim rule)

A press climbs the DOM. Each handler claims it with `preventDefault()` only if it did something. If nothing claimed it, a last listener on `window` calls it a wall, shakes and rumbles.

```
  press ↑ on "Close"
 ┌─────────────────────┐
 │ widget (listbox…)   │  uses arrows itself?        no → let it fall
 │ Search2 engine      │  moved focus?               no → let it fall
 │ useSpatialNav       │  found a neighbor?          no → let it fall
 │ window (last)       │  still unclaimed?  ← WALL
 └─────────────────────┘
```

- This is RomM's existing rule. `Search2.back.ts` already works this way for Escape.
- The engine breaks it today: `Search2.waypoints.ts` claims the arrow before it knows it will move.
- Leaving a wall unclaimed lets `useSpatialNav` carry focus on (Up from the search box could reach AppNav). Each edge becomes a choice: fall through, or a deliberate wall.
- It carries no data. "Unclaimed" is all a listener learns.

### 3. Events climb the tree, carrying data

> "yeah im surprised we dont' ahve a concept of "trees" and custom events here which carry their own data up the handlers or whatever."

The DOM is the tree, and `CustomEvent` with `bubbles: true` carries a `detail` up it. The engine fires from the focused element; anything above listens.

```
window                                  app: rumble
└─ document
   └─ main "Classic"                    HUD: log
      └─ section waypoint=info          area: could shake itself
         └─ div zone=content
            └─ button "Share" ★         the event starts here
```

`useGamepad` already augments `WindowEventMap` for `gamepad:buttondown` and `gamepad:rightstick`, so listeners get typed `detail`s. Same trick, extended to `HTMLElementEventMap` and `DocumentEventMap`.

|                           | 1. broadcast    | 2. silence | 3. tree events |
| ------------------------- | --------------- | ---------- | -------------- |
| carries data              | ✓               | ✗          | ✓              |
| tree-shaped               | ✗               | ✓          | ✓              |
| listener needs the engine | ✓               | ✗          | ✗              |
| new API                   | `observe` kinds | none       | event names    |

## It is a state machine

> "Can we align the custom event with our stateful machine to create a better harmony? can it use typescript to bind them together on more than just vibes?"

> "this sounds like a FSM to me. Entered, wall, back."

```
 STATE        where focus is            info.content › Share
 INPUT        what you pressed          ↑ ↓ ← → B F6 R-stick
 TRANSITION   state + input → state     Share ─↑→ Close
 OUTPUT       what we announce          the transition itself
```

Entered, wall and back are transitions, not states:

```
 entered   state changed            Share ──↑──► Close        (rung "remembered")
 wall      state did not change     Close ──↑──► Close        (no neighbor)
 back      state changed by B       Rate  ──B──► search box   (step "toQuery")
```

A machine that outputs on every transition is a Mealy machine. Memory is its context (extra data beside the state), which makes it an extended state machine. The state is read from the DOM on each press and never stored, so it cannot go stale.

### The disharmony

One focus position has two names today:

```
 arrows think in PATHS        info.content › Share
 B thinks in PLACES           outsideQuery
```

`outsideQuery` is "a path not under `query`" plus a page fact. Harmony means one state name, the path, with places derived from path plus facts (what `search2NavigationBackPlace` already does).

### One event, one union

```ts
type WaypointsInput =
  | { kind: "arrow"; direction: SpatialDirection }
  | { kind: "jump"; direction: SpatialDirection }
  | { kind: "step"; by: 1 | -1 }
  | { kind: "back"; step: BackStep };

interface WaypointsTransition {
  from: string;
  to: string;
  input: WaypointsInput;
  rung: EntryRung | null;
}

interface WaypointsEventMap {
  "waypoints:transition": CustomEvent<WaypointsTransition>;
}
```

```
 from              input          to                rung
 ────────────────  ─────────────  ────────────────  ──────────
 info.content      arrow ↑        info.chrome       remembered
 info.chrome       arrow ↑        info.chrome       —            ← wall: from === to
 grid.content      back toQuery   bar.content       marked
 grid.content      jump →         info.content      remembered
```

That table is the HUD log and a state machine trace at once.

### What TypeScript binds

- `detail` types are built from the machine's own types (`BackMove`, `EntryRung`), never restated.
- One typed `emit(el, name, detail)`: a wrong detail does not compile.
- Every listener that labels or runs a step uses `satisfies Record<BackStep, …>`, or a `switch (input.kind)` with no default. A new step or input (climb, descend) fails to compile until every listener handles it.
- Types cannot prove the table tells the truth about where a step leads. The existing test does: after the step, the facts put you in `goesTo`.

## Built

One event, `waypoints:transition`, in [waypoints.events.ts](waypoints.events.ts).

```
 press ──► engine.transition(input, run)
             1. note where focus is            (from)
             2. run the move                   (arrow, F6, right stick, or a back step)
             3. wait one macrotask             (panel close restores focus after a watcher tick)
             4. note where focus is now        (to), and the rung the move used
             5. fire from the focused element, bubbling
                         │
         ┌───────────────┼──────────────────┐
         ▼               ▼                  ▼
   useWaypointsFeel   tutorial HUD       any listener
   wall → shake area  one log line       typed detail, no cast
   + rumble the pad
```

- **The state** is `WaypointsFocus { path, element }`. The path alone is not enough: Share → Rate stays in `info.content`, so a wall is `from.element === to.element` (`waypointsIsWall`).
- **Inputs** are a discriminated union: `arrow`, `jump`, `step`, `back`. The HUD names them with a `switch` that has no default, so a new kind fails to compile until the HUD can name it.
- **Back steps** come from a registry: `WaypointsBackSteps` holds `waypoints: "stay"`, and Search2 adds `search2: Search2NavigationBackStep` by declaration merging in `Search2.navigation.ts`. `WaypointsBackStep` is the union of every owner's steps. Waypoints never imports Search2's step list, and a type test proves the merge (`expectTypeOf<WaypointsBackStep>().toEqualTypeOf<Search2NavigationBackStep>()`).
- **The engine** wraps arrows, F6 and the right stick. `Search2.back.ts` wraps each back step with `waypoints.transition(...)`. "leave" fires nothing: the page leaves.
- **The feel** (`waypoints.feel.ts`) is one home for the nudge and the rumble. Search2.layout.vue, the tutorial stage and the lab story all use it.
- **Walls stay deliberate**: the engine still claims every arrow it handles. Falling through to AppNav is still open (decision 2).

Still here and not yet replaced: `observe` and the `search2WaypointsIn` registry. The HUD no longer uses `observe` for its log; the matrix and marks still read the engine through the registry.

## Open decisions

1. ~~One `waypoints:transition` event, or three?~~ One, built.
2. Which edges fall through to the rest of the app (AppNav) and which are deliberate walls?
3. `chrome` or `header` for the zone name?
4. F6 focuses the area container and skips the entry ladder. Keep or route it through the ladder?
5. Production panel bodies are not marked `data-search2-zone="content"`, so HardwarePad lands on Close from Nintendo 64.
6. Climbing (B up a level) and descending (A on an area container): the next rungs of the back table.
7. Order of the breakout: move the engine first, or land the transition event in Search2 first and move after?
