# Search2 tasks: selection, search panels, side panels

Working plan for a long-running, multi-agent pass. Pick tasks by id. F1 lands first; every other task builds on its interface.

## Ground rules for every agent

- Usefulness decides what a panel does, not parity with the old screen. Cut features that do not serve "search to do what?".
- How it looks must match the existing app. Before styling, open the shared component the task names and copy its tokens, sizes, radii, type scale and spacing. Search2 pieces do not match today; see V1.
- Search2 is its own small world. Do not refactor shared gallery code so Search2 can use it. Lift a shared component or helper in only when it drops in whole; otherwise build a Search2 piece that looks like it.
- Read `frontend-components`, `frontend-input` and `frontend-theming` skills before editing.
- No code comments or docstrings. Names and types carry it.
- Templates only bind. Derive flags in pure, tested `.ts` next to the `.vue`.
- Prefer nested state slices and nested story groups. Few stories, controls first.
- Up/Down leave the search field; Left/Right move the caret, then leave at the text's edge.
- Light and dark themes, mouse, touch, keyboard and gamepad all checked in Storybook before handoff.
- Stay inside the files listed under "Owns". Ask the lead before touching a file another task owns.
- Run `npm run typecheck`, the vitest files you touched, and `trunk check` on your files. Do not commit.

## How the app already does selection (surveyed 2026-12-17)

| Pattern                                    | Where                                                                                                       | Shape                                                                                           | Range                                             | Select all                                                                               | Input                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `useIdSelection<T extends { id: number }>` | `composables/useIdSelection`; FilesTab, SaveDataTab (x2), FirmwareTab, DeleteFirmwareDialog                 | `shallowRef<ReadonlySet<number>>`; `selected: T[]` derived from the live list                   | none                                              | `toggleAll`, tri-state `allSelected` / `someSelected`                                    | checkbox only                                                                                |
| `gallerySelection` store                   | `stores/gallerySelection.ts`; GalleryShell, GameCard, GameListRow, GameListHeader, SelectionBar, useRomSync | `Map<id, SimpleRom>` (holds the items, insertion order), `lastSelectedPosition` anchor, `epoch` | direction-aware, by position in the sparse result | `useGallerySelectAll`: loaded rows at once, then fetches the rest of the filtered result | `useGallerySelectionInput`: modifier click, long-press on touch, drag-paint with edge scroll |
| Single pick                                | `AssetList` / `AssetStrip` (`selectedId: number \| null`), RSelect single                                   | one id or null                                                                                  | n/a                                               | n/a                                                                                      | click                                                                                        |
| RSelect `multiple`                         | `lib/forms/RSelect`                                                                                         | array model; single mode is normalised to `[value]` internally                                  | none                                              | "all" option                                                                             | menu                                                                                         |
| Search2 today                              | `state/state.games.selection.ts`                                                                            | `Set` of ids plus a separate `activeRomId`                                                      | none                                              | none                                                                                     | none                                                                                         |

What Search2 takes from it:

- "One item is an array of one" is what RSelect already does inside.
- Hold items, not ids, as `gallerySelection` does, because Search2's result is sparse and virtualised too: a window can be evicted before an action runs.
- Store a `Map`, not an array: `isSelected` runs per visible tile, and an array makes that a scan.
- Anchor on position, as the gallery does.
- Not taken: whole-result select all (shelved), and the gallery's input composable (tied to gallery state; Search2 writes its own small handlers and can lift pieces later).
- Intentional divergence: in the gallery a plain click navigates unless you are already selecting. In Search2 a plain click selects one, because the details panel is the destination.

## The selection model

Readers see an ordered array; storage is an insertion-ordered `Map`, so membership stays O(1). One generic for games and collections:

```ts
export interface Selection<TItem extends { id: PropertyKey }> {
  readonly byId: ReadonlyMap<TItem["id"], TItem>;
  readonly anchor: number | null;
}
export const selectionItems = <TItem extends { id: PropertyKey }>(
  s: Selection<TItem>,
): readonly TItem[] => [...s.byId.values()];
```

- Plain select (click, Enter, A): becomes `[item]`; the anchor is its position.
- Toggle (checkbox, Space, Ctrl+click, X): adds or removes one item.
- Range (Shift+click, Shift+arrows): replaces the selection with every loaded item between the anchor and the target, so Shift can shrink back toward the anchor; positions not loaded are skipped; the anchor stays. (Decided 2026-12-17: replace, not the gallery's add-to; the owner plans to revisit.)
- Clear (Escape, Back, the bar's close button).
- A new search clears the anchor and drops items not in the new result.
- Select all is shelved.
- `activeRomId` goes away as state. Details follow the selection (0 / 1 / many). Where the cursor sits stays the waypoint memory's job, which is focus, not selection.
- Games use `Selection<TRomModel>`; collections use `Selection<Search2CollectionModel>`.
- The functions live inside Search2 (`state/state.selection.ts`).

## Remaining debts

| #   | Debt                                                                                  | Resolved by |
| --- | ------------------------------------------------------------------------------------- | ----------- |
| D1  | Uncommitted work, plus stray files to keep out of commits (see "Before agents start") | the owner   |
| D2  | The waypoint panel engine moves focus into a panel the moment it appears              | U4          |
| D5  | Search2 games have no id to position index; `activeRom` is a full scan                | U7          |

Dropped: reusing the gallery's input composable (Search2 builds its own), whole-result select all (shelved), mounting the full details tabs (P2 is cut down, so no `DetailedRom` fetch). `Search2.gaps.notes.md` was brought up to date on 2026-12-17.

Baseline on 2026-12-17: typecheck clean; 28 test files (245 tests) pass across Search2, waypoints, `useIdSelection` and `gallerySelection`. No route mounts Search2 yet, so browser checks happen in Storybook.

## U4 design: the caller says where focus goes

Today a panel opens from state (`openGame` → `setDetailsStatus("revealed")` → `detailsRevealed` → the engine's panel watcher → `goTo`), and the watcher always moves focus in.

Approach: the caller pushes its preference into state, as a `Partial<Pick<…>>` of the state interface itself. The preference is an ordinary state field. The layout derives `{ revealed, focus }` from props and hands it to the engine, which only reads it.

```
 games area                  search2Details store              layout + engine
 openGame(id, push) ───────► detailsStatus  "revealed"
   push: Search2DetailsPush  selectedDetail push ?? current
                             detailsFocus   push ?? "follow"
                                     │ props
                                     ▼
                             Search2.layout.view.ts ─────────► panels.details: Ref<WaypointsPanel>
                                                               engine/panels.ts on revealed → true:
                                                                 "follow" → goTo(details)
                                                                 "stay"   → nothing; focus stays on the tile
```

```ts
// waypoints/waypoints.events.ts (engine vocabulary)
export interface WaypointsReveal {
  focus: "follow" | "stay";
}
export type WaypointsPanel = { revealed: boolean } & WaypointsReveal;

// Search2.interface.ts (the state holds the preference)
export interface Search2DetailsState {
  detailsStatus: Search2LayoutStatus;
  selectedDetail: Search2DetailsView;
  detailsFocus: WaypointsReveal["focus"];
}
export type Search2DetailsPush = Partial<
  Pick<Search2DetailsState, "selectedDetail" | "detailsFocus">
>;

export interface Search2DetailsActions {
  reveal(push?: Search2DetailsPush): void;
  setDetailsStatus(status: Search2LayoutStatus): void;
  selectDetail(view: Search2DetailsView): void;
}
```

- `reveal(push)` sets `detailsStatus` to `"revealed"`, applies `push.selectedDetail` when given, and sets `detailsFocus` to `push.detailsFocus ?? "follow"`. Every reveal writes `detailsFocus`, so a stale `"stay"` never carries over to the next opening.
- `openGame(id, push?: Search2DetailsPush)` calls `details.reveal({ selectedDetail: "gameDetails", ...push })`. The games area passes `{ detailsFocus: "stay" }`.
- The advanced search panel gets the same shape: `advancedSearchFocus` on `Search2AdvancedSearchState` and `Search2AdvancedSearchPush`.
- The engine's `panels` option changes from `Ref<boolean>` to `Ref<WaypointsPanel>`. The watcher watches `revealed` and reads `focus` when it turns true. `tutorial.stage.ts` passes `{}` and is unaffected.
- `"stay"` is already an engine word (`WaypointsBackSteps`).
- To add a preference later (scroll, announce): one field on `WaypointsReveal`, one on the state, one name in the `Pick`.
- `WaypointsInput` stays as it is. Opening a panel is not a key press and never goes through `engine.transition`.
- Changes: `waypoints.events.ts`, `engine/panels/panels.ts`, `waypoints.engine.ts` (option type), `state.details.ts`, `state.advancedSearch.ts`, `Search2.interface.ts`, `Search2.state.ts`, `Search2.layout.ts`/`.vue`/`.view.ts` and their tests.
- Tests: the reveal merge in `state.details` (defaults, push wins, stale `"stay"` reset); the layout view derives `{ revealed, focus }`; a story `play()` where selecting a tile opens details and `document.activeElement` is still the tile.

## Atomic units

Each one is a single commit that leaves typecheck and tests green on its own.

| Unit | Contents                                                                                                                                                    | Depends on |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| U1   | `Selection<TItem>` pure functions and tests. No callers change.                                                                                             | none       |
| U2   | Games swap to `Selection<TRomModel>`: interface, state, `games.ts`, fixtures, stories, the `activeRomId` readers. Has to land together, or the type breaks. | U1, U7     |
| U3   | Collections swap to `Selection<Search2CollectionModel>`                                                                                                     | U1         |
| U4   | Reveal requests carry a focus preference (design above)                                                                                                     | none       |
| U7   | Position index in games state                                                                                                                               | none       |
| U8   | Panel section component (P1)                                                                                                                                | none       |
| U9   | Query container (S3)                                                                                                                                        | none       |

These tasks are compositions of units, so they are not atomic: S1 needs U2. S2 needs U2 and U4. P4 needs S2's bar view.

## F1. Selection primitive (blocks everything else; units U1, U2, U3)

Owns: `state/state.selection.ts` (new) and its test, `state/state.games.selection.ts`, the selection members of `Search2.interface.ts`, `state/state.collections.ts` (selection part only).

- Pure functions: `selectOnly`, `toggle`, `selectRange(byPosition, anchor, target)`, `clear`, `prune(resultIds)`. Each returns a new `Selection`.
- A small composable wraps them in a `shallowRef` for the store.
- Replace `selectedRomIds` and `activeRomId` in games; replace `selectedCollection` in collections.
- Update `Search2GamesGetters` / `Search2GamesActions` to expose `selection`, `isSelected`, `selectOnly`, `toggle`, `selectRange`, `clearSelection`.
- Fix every caller the typecheck flags (games container, details containers, fixtures).
- Unit tests cover each rule above, including range in both directions and prune on a new search.

## Search track (query, games, selection bar)

### S1. Checkboxes in the games area

Needs: F1. Owns: `games/table/*`, `games/grid/*`, `games/tile/*`, `games/games.ts`.

- `RCheckbox` on each tile, grid cover and table row, bound to `isSelected` / `toggle`.
- Table header checkbox in the `GameListHeader.vue` look: indeterminate when some are selected; clicking it clears. No select all.
- Shift+click range, Ctrl+click toggle, plain click select-only.
- Checkbox visibility: always in the table; on tiles and grid, on hover/focus and whenever the selection is non-empty.
- Stories: one per display with a `selectedCount` control.

### S2. Selection bar as a waypoint

Needs: F1, U4. Owns: `Search2.layout.ts`, `Search2.layout.vue`, `Search2.layout.css`, `Search2.layout.view.ts`, `Search2.navigation.ts`, new `selection-bar/` folder.

- Add a `selection` waypoint to `Search2Waypoint` and `SEARCH2_WAYPOINTS`.
- One decision, made once: `search2LayoutView` (already a pure function handed state) takes the selection count as one more input (`Pick` of the games state) and returns `selectionShown`. Everything else is an output of that call, never a second rule:
  - the navigation matrix gains a `selection` row under `games` only when shown (a pure `withSelectionRow(matrix)` helper; none while a panel covers the games);
  - the bar's `inert` binding (accessibility tree, tab order and pointer in one attribute, as the gallery's bar does);
  - the layout class that adds the end-of-list room;
  - the `panels` entry `{ revealed: selectionShown, focus: "stay" }` for U4.
    The engine does not read `inert`; it obeys the matrix it is given.
- The bar floats. It is always mounted, positioned at the bottom of the `games` grid area (not a grid row of its own), and slides in and out with CSS. The static `grid-template-areas` in `Search2.layout.css` do not change.
- End-of-list room: while shown, the games scroller gets `padding-block-end` equal to the bar's height plus its gap (one CSS custom property set on the layout class), so scrolling to the bottom clears the bar.
- Stacking, from the bottom: games, selection bar, panels (docked or covering), focus frames. A panel that flies over the games later covers and blurs the bar along with the content, so floats and fly-out panels share one model.
- Ticking a box never moves focus (U4 `"stay"`). Clearing the selection from inside the bar makes it inert; the engine's existing "focus lost" restore returns focus to the tile it came from.
- Matrix: games Down at the last row, or a dedicated button, enters the bar. Up returns to games at the same item. Back clears the selection, then leaves.
- A Search2 bar that looks like `components/Gallery/SelectionBar.vue`: the pill `RToolbar`, the count notch, icon `RButton`s in `RTooltip`s, the status `RMenu`. Lift `selectionBarOutline.ts` (pure notch geometry) if it drops in; do not change the gallery's bar.
- Buttons: the actions that serve Search2 (download, favourite, status, collections, clear). No select all.
- Left/Right walk the buttons; the status menu opens on A and traps focus until Back.
- Waypoint HUD and tutorial maps list the new waypoint.

### S3. Query panel

Owns: `query/query.container.vue` (empty today), new `query/query.ts`, query stories.

- Move the harness query from `search2.container.stories.ts` into the real container.
- Keep the 40px `RTextField` `density="comfortable"` height. Do not change the size.
- Match `GalleryToolbar`: magnifier prefix, clearable, round filter disc with the active-count badge, `A-Z` sort disc, view toggle (small / grid / table), result count.
- Every control is reachable from the query waypoint by Left/Right.

### S4. Row actions in the games area

Needs: S1. Owns: `games/table/cell/*` (new cells), `games/tile/*` actions slot.

- Trailing `...` menu in the `GameListRow.vue` look (`RMenu`), with the actions that serve Search2. Lift `GameActionButton` only if it drops in.
- Badges as `RChip` (sibling count, status), as in `GameListRow.vue`.
- Gamepad: Right from the row walks to `...`; A opens the menu; Back closes it.

### S5. Selection input map

Needs: F1, S1, after S2. Owns: `Search2.navigation.ts` input section, `Search2.navigation.notes.md`.

- Keyboard: Space toggle, Shift+arrows range, Escape clear.
- Gamepad: A select-only, X toggle, hold LB plus d-pad range, Y enters the selection bar.
- Tutorial glossary entries for each.

## Side panel track (details and collections)

### P1. Panel chrome

Owns: new `details/panel/` folder (section component + css + story).

- One section component matching the Stream panels: `RCard variant="flat"`, small caps header with `RIcon` and label, optional trailing action.
- P2, P3 and P4 build on it. Lands fast so they can start.

### P2. Game details panel (selection of 1, cut down)

Needs: F1, P1. Owns: `details/game-details/*`.

Three jobs, all from the slim `Search2RomModel`, no extra fetch:

- Play: a link to play the game, in the `GameActions` pill look (white Play pill).
- Facts: the cover, title, platform, year and region `RTag` line in the `GameHeader` look, plus the facts already shown (`InfoGrid`, `HLTBStrip`).
- Details: a link that navigates to the full page (`/rom/:id`).
- No tabs, no `DetailedRom` fetch, no other actions.

### P3. Collections panel (cut down, practical)

Needs: F1, P1. Owns: `details/collection-details/*`.

One job: put the selected games into collections, or take them out. Nothing else is in scope.

- A list of the user's editable collections in the `CollectionListRow` look (mosaic thumb, name, kind and count line). Match its sizes and type; use the component itself if it takes a checkbox slot cheaply, otherwise a Search2 row styled to match.
- Each row has a membership `RCheckbox` for the selection, from the existing `membershipOf(collection, romIds)`; indeterminate when only some selected games are in it. Same for 1 or N games.
- A "new collection" row at the top (the existing `NewCollectionRow`).
- Each row links out to its collection page. No head, no `Stat`, no shuffle or download, no sort header.
- Smart and virtual collections are left out (they cannot take games).

### P4. Multi-selection details view (selection of more than 1)

Needs: F1, P1, S2's bar. Owns: new `details/selection-details/*`, `details/details.ts` (view list).

- Count, a mosaic of the first covers, platform and year spread, and the same actions as the selection bar (calls the bar's action set, does not duplicate it).
- `details.ts` picks the view from selection length.

## V1. Visual alignment audit (no code; feeds every task)

Owns: `Search2.visual.notes.md` (new).

- For each Search2 piece (query, tile, grid, table row, details panels, panel header, selection bar), name the existing component it should look like and list what differs: tokens, font sizes, weights, radii, padding, row height, icon sizes, hover and focus states.
- Read values from the components' CSS and `src/tokens/index.ts`, not from screenshots.
- Output is a table per piece that the other tasks follow. Can start now and run alongside everything.

## Parallel lanes

| Lane     | Tasks, in order     | Can start           |
| -------- | ------------------- | ------------------- |
| Lead     | F1 (U1, U7, U2, U3) | now                 |
| Engine   | U4                  | now                 |
| Audit    | V1                  | now                 |
| Search A | S3                  | now                 |
| Panels A | P1, then P3         | P1 now; P3 after F1 |
| Search B | S1, then S4         | after F1            |
| Search C | S2                  | after F1 and U4     |
| Panels B | P2                  | after F1 and P1     |
| Panels C | P4                  | after F1, P1 and S2 |
| Any      | S5                  | after S1 and S2     |

Hot files and their single owner: `Search2.interface.ts` (F1, then U4 adds the details fields), `Search2.layout.*` (U4, then S2), `Search2.navigation.ts` (S2 for waypoints, then S5 for the input section).

## Before agents start

- Commit the work in place, in groups: the FilterDrawer panel split (with `playtimeSecondsToHours`), the ManageCollectionsDialog membership extraction, then the Search2 state, details and advanced-search work.
- Keep out of commits: `backend/romm_base/config/config.yml`, `docker-compose.pg.yml`, `docker-compose.prod.yml`, `games/bench/Firefox 2026-12-16 18.42 profile.json.gz` (move it outside `src/`).
- Done 2026-12-17: deleted the unused `stores/Search.rom.ts`; `gallery.pick-a-game-first` was removed in error (the empty states of game and collection details use it) and restored to all 21 locales; updated `Search2.gaps.notes.md`.

A worktree starts from HEAD and would not see uncommitted work. Commit first, or run agents in this tree on the disjoint "Owns" lists above.
