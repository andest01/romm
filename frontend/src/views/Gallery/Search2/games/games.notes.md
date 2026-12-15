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

## For later

- **One action spot per display.** "elevate the idea of a single 'action button' place in each of the 'content modes'... it can help us when we move this to have a game controller." Every display gives a game's actions (the "more" menu, the expand chevron) one named grid area in the same place, so a controller has one target per game.
- **The tile.** It reuses `GameFactTile` (in `components/Gallery/`, shared with the gallery's compact table): "a left side (picture) and the right side is three rows. That leaves room for ANY tweaks we want to make on our side just for grid later."
