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
├─ waypoints.entry.ts            zones, the entry ladder, the entry mark attribute
├─ waypoints.matrix.ts           matrix type, neighbors, order, zone matrix, path, header, area attributes
├─ waypoints.matrix.test.ts      the matrix rules on a made-up room
├─ waypoints.engine.ts           useWaypoints: the ladder, entering, crossing, F6, the right stick
├─ waypoints.back.ts             useWaypointsBack: runs a page's back table on Escape
├─ waypoints.feel.ts             shake + rumble on a wall, from the event
├─ engine/                       the parts useWaypoints puts together, each with a unit test
│  ├─ engine.mdx                 Waypoints/Engine/Overview: the parts explained, stories embedded
│  ├─ arrows/arrows.ts           does waypoints take this arrow press (and why not), which neighbor lines up
│  ├─ memory/memory.ts           useWaypointsEngineMemory: what each area and zone last held, re-entry
│  ├─ panels/panels.ts           useWaypointsEnginePanels: focus into a panel and back out
│  ├─ registry/registry.ts       createWaypointsEngineRegistry: marks each engine's root; find the engine in a container
│  ├─ dom/dom.ts                 element queries the others share
│  ├─ claim/, alignment/         stories only: the arrows rules, seen and played
│  └─ each folder                <part>.test.ts, and where a story helps: <part>.story.vue + .css, <part>.stories.ts, <part>.tests.stories.ts
└─ tutorial/
   ├─ tutorial.maps.ts           the maps: Classic, Pinwheel, Needle, Empty room, strange levels
   ├─ tutorial.stage.ts          renders a map with the real engine
   ├─ tutorial.hud.ts            The Matrix, the ladder, the log, marks; reads only the engine
   ├─ tutorial.key.ts            the colour key: here, lands, remembered, marked, zone, wall
   ├─ tutorial.glossary.ts       one line per term
   └─ *.stories.ts               Waypoints/Anatomy, Levels, Glossary, and their tests
```

Search2 keeps `Search2.layout.hud.stories.ts`: its own Playground with this HUD beside it. Search2 uses waypoints; waypoints never imports a Search2 layout.

## See it in Storybook

Run `npm run storybook` in `frontend/`; the links assume the default port.

| To understand           | Open                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| the words               | [Waypoints/Glossary](http://localhost:6006/?path=/story/waypoints-glossary--glossary)                  |
| a layout, area, press   | [Waypoints/Anatomy](http://localhost:6006/?path=/story/waypoints-anatomy--a-layout)                    |
| the engine's parts      | [Waypoints/Engine/Overview](http://localhost:6006/?path=/docs/waypoints-engine-overview--docs)         |
| memory and re-entry     | [Waypoints/Engine/Memory](http://localhost:6006/?path=/story/waypoints-engine-memory--memory)          |
| which presses it takes  | [Waypoints/Engine/Claim](http://localhost:6006/?path=/story/waypoints-engine-claim--claim)             |
| which neighbor lines up | [Waypoints/Engine/Alignment](http://localhost:6006/?path=/story/waypoints-engine-alignment--alignment) |
| everything at once      | [Waypoints/Levels](http://localhost:6006/?path=/story/waypoints-levels--levels)                        |
| a real page             | [Search2 Playground](http://localhost:6006/?path=/story/search2-search2-layout-playground--playground) |

## What a page brings

Waypoints imports nothing from Search2. The only arrow left points the right way: a type test proves Search2's back steps merge into `WaypointsBackStep`.

| Search2 file                    | What it gives the system                                              |
| ------------------------------- | --------------------------------------------------------------------- |
| `Search2.layout.ts`             | its waypoint names and their F6 order (`SEARCH2_WAYPOINTS`)           |
| `Search2.navigation.ts`         | its six matrices, the CSS area names, the back table and its places   |
| `Search2.layout.vue`            | `useWaypoints<Search2Waypoint>(root, matrix, …)` plus the area markup |
| `Search2.back.ts`               | its steps (close panel, to query, clear) on `useWaypointsBack`        |
| `Search2.waypoints.register.ts` | `search2: Search2NavigationBackStep` merged into `WaypointsBackSteps` |

A second page needs the same five things and nothing else.

## Walls: the feel

> "fwiw i like the "shake" when it can't do it and i like the haptic feedback you give when you can't do it."

The shake nudges the frame toward the pressed direction (skipped under reduced motion). The rumble is a 60 ms `dual-rumble`, strong 0.4, weak 0.2. Both live in `waypoints.feel.ts` and fire from the transition event, in the real layout, the tutorial and the lab.

> "walls have excellent feedback now, so leave the walls as walls. they tell the user "no" and users are satisfied."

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
- The engine breaks it on purpose: `waypoints.engine.ts` claims the arrow before it knows it will move, so a wall stays a wall.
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
- **Back steps** come from a registry: `WaypointsBackSteps` holds `waypoints: "stay"`, and Search2 adds `search2: Search2NavigationBackStep` by declaration merging in `Search2.waypoints.register.ts`. `WaypointsBackStep` is the union of every owner's steps. Waypoints never imports Search2's step list, and a type test proves the merge (`expectTypeOf<WaypointsBackStep>().toEqualTypeOf<Search2NavigationBackStep>()`).
- **The engine** wraps arrows, F6 and the right stick. `Search2.back.ts` wraps each back step with `waypoints.transition(...)`. "leave" fires nothing: the page leaves.
- **The feel** (`waypoints.feel.ts`) is one home for the nudge and the rumble. Search2.layout.vue, the tutorial stage and the lab story all use it.
- **Walls stay deliberate**: the engine claims every arrow it handles, and nothing falls through to AppNav (decision 2).
- **Jumps resume**: F6 and the right stick land on the area's remembered control when it has one, and on the area itself when it does not. One function, `resume`, serves both.

`observe` is gone: the transition event is the one way the engine reports. The registry (`createWaypointsEngineRegistry` in `engine/registry/registry.ts`) stays, because the HUD's matrix and marks read the engine through it. Each engine marks its root with `data-waypoints-root`, and the registry keeps a `WeakMap` from that element to the engine, so `find` returns the first marked root inside a container in document order, and an entry goes away with its element.

## Open decisions

1. ~~One `waypoints:transition` event, or three?~~ One, built.
2. ~~Which edges fall through to the rest of the app (AppNav) and which are deliberate walls?~~ Walls stay walls.
3. `chrome` or `header` for the zone name?
4. ~~F6 focuses the area container and skips the entry ladder.~~ F6 resumes like the right stick: the remembered control, else the area.
5. ~~Production panel bodies are not marked as content.~~ Marked; HardwarePad passes.
6. Climbing (B up a level) and descending (A on an area container): the next rungs of the back table.
7. ~~Order of the breakout.~~ Done: event first, then the engine, matrix, attributes and back runner.
8. Prove it on a second, small page with one matrix and no panels.
