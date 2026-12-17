# games notes

The `games` waypoint of `Search2.layout`, announced as the "Games" region: it shows the result set in one display at a time.

## Displays

| Display          | Icon                      | Folder   |
| ---------------- | ------------------------- | -------- |
| `tile`           | `mdi-view-agenda-outline` | `tile/`  |
| `grid` (default) | `mdi-view-grid-outline`   | `grid/`  |
| `table`          | `mdi-view-list`           | `table/` |

## Rules

- **One registry.** `SEARCH2_GAMES_DISPLAYS` keys each display by its id, so an entry filed under the wrong id fails to compile. `SEARCH2_GAMES_DISPLAY_ORDER` fails to compile if it misses or repeats a display.
- **Components as props.** `games.vue` takes one component per display and renders the active one, or `fallback`.
- **File roles.** `games.vue` is the plain switcher, typed by props. `games.container.vue` wires it to the state. Each display folder holds its own plain `.vue` and stories.
- **Labels.** The registry holds translation keys, not strings, and the component that draws a label calls `t()`. `grid` reuses `gallery.view-grid` and `table` reuses `gallery.view-list` ("List"). `tile` needs a new `gallery.view-tile` in every locale, added in the PR that makes it render.

## One game, every display

Each display draws a game with its own leaf (`tile/tile.game.vue`, `grid/grid.game.vue`, `table/table.game.vue`). What every leaf shares lives in `game/`:

```
games/
  games.ts            contract: Search2GamesGameProps, Search2GamesDisplayProps, and the pure helpers
  game/               one game, shared by every display
    game.css          every state, pulled in with <style scoped src>
    game.cover.vue    the cover, or a placeholder
    game.fixtures.ts  story controls for one game
  grid/   grid.vue, grid.game.vue
  table/  table.vue, table.game.vue, table.ts (columns), cell/ (one component per column)
```

- **Props and events:** `Search2GamesGameProps` (`rom`, `current`, `selected`) and `Search2GamesGameEmits` (`open(id)`), both in `games.ts`.
- **Markup:** the root carries `search2-games-game` plus `data-current` and `data-selected`. The control that opens the game is a `<button class="search2-games-game__open">` stretched over the whole game, with `aria-current` when it is current.
- **No logic in views.** "i don't like logic in views my man." Templates only bind. `search2GamesDisplayItems(props)` turns `roms`, `activeRomId` and `selectedRomIds` into `{ rom, current, selected }` for each game, and `search2GamesGameAttrs(props)` gives the root and open-button attributes. Both are unit tested in `games.test.ts`.
- **States:** `game/game.css` draws all of them, so a leaf writes only its layout.

| State    | Look                             | Meaning                                            |
| -------- | -------------------------------- | -------------------------------------------------- |
| focus    | full ring in the focus color     | where you are now (keyboard and pad only)          |
| current  | the same ring, thin and faint    | open in details; where you land when you come back |
| pressed  | thin neutral outline (`:active`) | being pressed right now                            |
| selected | brand tint                       | part of the selection                              |
| hover    | tint, brighter title             | under the pointer                                  |

Every display (`grid/grid.vue`, `table/table.vue`) takes the same `Search2GamesDisplayProps` (`roms`, plus `activeRomId` and `selectedRomIds` picked from the games state) and emits the same `open(id)`, so `games.vue` swaps them freely. A display that needs a label calls `t()` itself; the table's headers reuse `settings.title-header` and `common.platform`. Display stories share one render and one test through `games.display.fixtures.ts`.

The modality gate on the focus ring sits in a trailing `:where(html[data-input=…] *)`, so the pseudo-states toolbar can show it. Stories share their controls through `game/game.fixtures.ts`.

## The table

> "the chief advatage of the table is that it lets us sort columns. So we're going to be very table-forward on this one. There might be components out there we can use but i'd rather roll our own."

> "It's ok to sort the table for the table and the table alone, and not have it bleed into the grid."

> "it's not yet time to do sorting in the view. we have a piece of code that is dedicated to sorting shit and it's called state."

- **One column registry.** `SEARCH2_GAMES_TABLE_COLUMNS` in `table/table.ts` lists each column's label key, track and `cell` component (`table/cell/cell.*.vue`). The header, the row and the grid template all read it, the way `listColumns.ts` drives the gallery list. A new column is one entry and one cell component, and the row renders `<component :is="column.cell">` with no switch.
- **Our own header.** Each header is the in-repo `RSortHeader` primitive, shown without sorting for now.
- **Sorting is state's job.** The table only draws `roms` in the order it is given. When sorting comes, it lives in the games state, nested under the table ("structured to mirror what we're working with", so `games.table.sort`, never a flat `tableSort`), and the grid never reads it. Its keys come from the server's `order_by`.

The direction is the gallery list's column set: size, added, released, rating, length, languages and regions. They come in as the facts allow; the type will need more fields for them.

## For later

- **One action spot per display.** "elevate the idea of a single 'action button' place in each of the 'content modes'... it can help us when we move this to have a game controller." Every display gives a game's actions (the "more" menu, the expand chevron) one named grid area in the same place, so a controller has one target per game.
- **The tile.** It reuses `GameFactTile` (in `components/Gallery/`, shared with the gallery's compact table): "a left side (picture) and the right side is three rows. That leaves room for ANY tweaks we want to make on our side just for grid later."
