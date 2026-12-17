# Search2 progress

Everything built for Opinionated Search (#6008) so far, what is left, and advice for the next pass. Taken from the branch `feat/opinionated-search` on 2026-12-17.

> "just my opinion PR so i guess you can go wide"

This file supersedes the "Where it stands" table in [Search2.gaps.notes.md](Search2.gaps.notes.md), which dates from 2026-12-16. The recent side-panel push has its own short record in [details/details.notes.md](details/details.notes.md).

Storybook links assume `npm run storybook` on port 6006.

## Where it stands

```
search2.container.vue      state → layout, debounced search                 built
Search2.layout.vue         areas, waypoints, back ladder, panels, swap      built
state/                     query, advancedSearch, games, details,
                           collections (factory), source                    built
query/query.container.vue  the search box                                   EMPTY (story harness only)
advanced-search/           container over FilterDrawer.panel                built, uncommitted
games/                     container, grid, table, tile, game cover         built
games/games.state.vue      loading, empty and error states                  EMPTY
details/game-details/      the active game                                  built, uncommitted
details/collection-details/ one target collection, add and remove           built, uncommitted
router                     no route mounts Search2                          MISSING
```

## What was done

### Committed (5 commits on top of `social`)

| Commit      | What it added                                                                                                                                                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `9e4271e2f` | The Search2 folder: the layout (waypoints, focus frame, phone cover), the state types, the games display options, the navigation rules with lab stories, and per-file notes. `GameFactTile` replaces the list row's facts. Adds `gallery.advanced-search` to every locale. |
| `4a6304d28` | The waypoint engine with zones, a navigation tutorial and a debug HUD.                                                                                                                                                                                                     |
| `ac187d3b9` | Moves the waypoint system out of Search2 into `src/waypoints/`, with a typed `waypoints:transition` event, a wall shake and rumble, and the right stick resuming on remembered controls.                                                                                   |
| `8b2de6a6b` | Moves the engine, matrix and back runner out of Search2. F6 resumes on the remembered control, like the right stick.                                                                                                                                                       |
| `c0f1292ce` | The store-backed games area: every window loads at once (tested at 1,800 games, benched to 10k), the small tile (4px padding, 32px cover, one-line title, 160px columns), and the waypoints engine folders.                                                                |

The notes that go with that work:

- Layout: [Search2.layout.notes.md](Search2.layout.notes.md)
- Navigation: [Search2.navigation.notes.md](Search2.navigation.notes.md), [Search2.navigation.machines.notes.md](Search2.navigation.machines.notes.md)
- State and models: [Search2.interface.notes.md](Search2.interface.notes.md), [Search2.romModel.notes.md](Search2.romModel.notes.md)
- Scale: [Search2.scale.notes.md](Search2.scale.notes.md)
- Games: [games/games.notes.md](games/games.notes.md)
- Waypoints: [../../../waypoints/waypoints.notes.md](../../../waypoints/waypoints.notes.md), [../../../waypoints/waypoints.tutorial.notes.md](../../../waypoints/waypoints.tutorial.notes.md)

### Uncommitted, part 1: advanced search

> "advanced-search should re-use whatever component the underlying one was... create a pure-component version"

- `FilterDrawer.vue` on master was split. Its body is now a pure component, `components/Gallery/FilterDrawer.panel.vue`, with its logic in `FilterDrawer.panel.ts` and tests and a story beside it. `FilterDrawer.vue` keeps the drawer and the store wiring. It is the biggest change to a shared master file on the branch (689 lines touched), so it needs the most careful review.
- `advanced-search/advanced-search.container.vue` renders that panel against Search2's own state. The filter values come from a new `filterValues` method on the games source, loaded by `fetchAdvancedSearchFilterValues` in `state.advancedSearch.ts`.
- `utils/time.ts` gained `playtimeSecondsToHours`, the inverse of the existing `playtimeHoursToSeconds`, for the length filter.
- Storybook: [advanced-search.container](http://localhost:6006/?path=/story/search2-advanced-search-advanced-search-container--container), [FilterDrawer.panel](http://localhost:6006/?path=/story/gallery-filterdrawer-panel--default)

### Uncommitted, part 2: the right panel

Game details, collection details, the header swap and the collections state slice. Full record in [details/details.notes.md](details/details.notes.md).

- Storybook: [game-details.container](http://localhost:6006/?path=/story/search2-details-game-details-game-details-container--container), [collection-details.container](http://localhost:6006/?path=/story/search2-details-collection-details-collection-details-container--container), [the whole container](http://localhost:6006/?path=/story/search2-search2-container-container--container), [the container play test](http://localhost:6006/?path=/story/search2-search2-container-test-container--harness)

### Checks at the time of writing

| Check                                                         | Result                                                                                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `vue-tsc --build`                                             | clean                                                                                                                                   |
| vitest: `Search2`, `components/Dialogs`, `components/Gallery` | 74 files, 444 tests pass                                                                                                                |
| ESLint on the changed files                                   | only the tolerated kinds (see below)                                                                                                    |
| `check_i18n_sorted.py`                                        | pass                                                                                                                                    |
| `check_i18n_locales.py`                                       | fails on issues already there: a stray `src/locales/.claude` folder, and `fa_IR` missing `common.invalid-port` and `settings.console-*` |

ESLint flags that were accepted:

> "they are my friends now"

- function length on store setups and composables
- `let` in store setups
- Map mutation in fixtures ("they can be overriden")
- the missing return type on the `search2StateCollectionsStore` factory

## What is left

### Areas still empty

| #   | Gap              | File                        | Starts from                                       |
| --- | ---------------- | --------------------------- | ------------------------------------------------- |
| 1   | Search box       | `query/query.container.vue` | `HarnessQuery` in `search2.container.stories.ts`  |
| 2   | Games state view | `games/games.state.vue`     | `gamesLoadingState`, `gamesError`, `hasResults`   |
| 3   | A route          | `router/`                   | nothing yet; a new path, or a flag on the gallery |

### Parked on purpose

> "Put that for later"

- Virtual scroll for the games area (today every window renders at once).
- The Y button swapping panels inside a region.
- The rom_id to window location system.
- Drag and drop onto a collection ("forget about drag and drop for now").

### Debts the right panel took on (kept in the new files)

> "hacks and debts can accure in the new places, not the old"

- The collection panel borrows `search2.games.source.roms(...)` to load a collection's games, so it reaches across into the games slice.
- Remove reuses `toggleCollectionRoms`. That works only because every ticked game is already in the collection.
- `PlayerCountBadge` is not used: it links to the `search` route, which Search2 can't resolve. The player count is a plain chip row instead.
- `CollectionPickerRow` (master) puts `aria-checked` on a `<button>`, which axe rejects. Two stories switch the `aria-allowed-attr` rule off through `details/collection-details/collection-details.a11y.ts`. The bug is still on master; it wants a one-line PR of its own.
- The active swap button's text color is overridden in `Search2.layout.css`, because RButton's active tint fails contrast on the dark panel header.

### Before a PR

- Commit the uncommitted work. The user writes the message.
- Review the `FilterDrawer.vue` split as a master change.
- Leave out of every commit: `frontend/.storybook/preview.ts`, `.coherence/journal/*`, `backend/romm_base/`, `docker-compose.pg.yml`, `docker-compose.prod.yml`, `frontend/src/stores/Search.rom.ts`, the Firefox profile in `games/bench/`, and `src/waypoints/`.
- PR body: AI disclosure, `Closes #6008`, screenshots in both themes, and a mermaid diagram of the state slices (collections is a new slice and a new store factory).
- The browser pass in both themes and all four input modalities.

## The next pass: fit RomM's language

> "the next pass needs your advice, but also a much more details attempt to make this UI "fit" RomM's language at its best."

The panels work, but they read as a new app placed inside RomM, not as RomM. RomM already says what a game and a collection look like: the game page ([GameHeader.vue](../../../components/GameDetails/GameHeader.vue), [OverviewTab.vue](../../../components/GameDetails/OverviewTab.vue), [GameActions.vue](../../../components/GameActions/GameActions.vue)), the collection hero ([InfoPanel.vue](../../../components/Gallery/InfoPanel.vue), `CollectionTile`, `CollectionMosaic`), and the bulk actions ([SelectionBar.vue](../../../components/Gallery/SelectionBar.vue)). The next pass should make each panel a smaller version of those, the same way a phone layout is a smaller version of the desktop one.

### Where the panels differ from RomM today

| Part               | RomM's game page                                                                                                        | Search2 panel today                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Title              | `--r-font-size-4xl`, extrabold, `--r-color-fg-heading`, a soft title shadow, optional scraped logo                      | 1.125rem, default weight, `--r-color-fg`      |
| Meta row           | `platform · year · verified badge · tags`, with the platform as a link                                                  | platform name only                            |
| Regions, languages | `RTag` in the meta row: regions `tone="info"`, languages `tone="brand"`, custom tags plain                              | plain InfoGrid chips, lower down              |
| Actions            | the `GameActions` ribbon: a white Play pill, glass icon buttons (Download, Favorite, Share, More), metrics on the right | one text button, "Manage collections"         |
| Section headings   | 11px uppercase, 0.1em tracking, a 14px `RIcon` before the text, `--r-color-fg-faint`                                    | 12px uppercase, no icon, `--r-color-fg-muted` |
| Facts              | left-labelled rows (Players with `PlayerCountBadge`, Age rating, Collections as `CollectionTile` rows)                  | everything flattened into InfoGrid chips      |
| Chips              | every chip is a pivot into a filtered search (`searchLocation`)                                                         | chips are inert                               |
| Credits            | a quiet italic "Data provided by" footer                                                                                | none                                          |
| Collection hero    | `InfoPanel`: eyebrow, title, tags, description, stats, actions, over a mosaic cover                                     | eyebrow, heading, then a picker row           |

### Advice, in order

1. **Start with actions, not looks.** The right panel answers "search to do what?" ("i want to play them, but i also might want to download them, or share them"). The `GameActions` ribbon is RomM's answer, and the panel should carry it before anything else. One catch: `GameActions` takes a `SimpleRom`, and `Search2RomModel` is slimmer. There are two ways through:
   - (a) In the panel, load the full rom for the active game only, and pass it to the real `GameActions`. This is one request per open, keeps master untouched, and puts the debt in the new folder.
   - (b) Build a Search2 ribbon from the `GameActionButton` atoms, with only the fields the model has.

   I recommend (a): it reuses the most and costs one request.

2. **Make chips pivots inside Search2.** RomM's strongest habit is that every fact leads to more games. In Search2 a pivot should change the advanced search draft in place, not navigate, since the page is the search. `InfoGrid` can only pivot through `RouterLink`, so build a small Search2 chip list in `details/game-details/` that emits a filter, and have the container call `setAdvancedSearchDraftParams`. This brings regions, languages, genres and player count back to life, and `PlayerCountBadge`'s job comes back without its route.
3. **Copy the header's shape, scaled to 360px.** Title in `--r-color-fg-heading`, extrabold, about `--r-font-size-xl`. Then the meta row `platform · year · verified`, then the `RTag` row with the same tones as the page. A region should look the same in the panel as on the page.
4. **Use the page's section heading.** Icon plus uppercase eyebrow, the icons the Overview tab already uses (`mdi-clock-outline` for HowLongToBeat, `mdi-image-multiple-outline` for media). One problem: `--r-color-fg-faint` measured 4.48:1 on the dark panel, just under the 4.5:1 axe asks for. Master's eyebrows share that, so it is a token decision for a maintainer, not something the panel should fork. Keep `--r-color-fg-muted` until then.
5. **Show which collections the game is in.** The Overview tab shows them as `CollectionTile` rows. The collections slice already holds every collection's `rom_ids`, so the panel can show them with no new request, and a click switches to that collection in the collection panel. This joins the two panels into one flow.
6. **Give the collection panel `InfoPanel`'s hero.** Mosaic cover, eyebrow (Collection or Smart Collection), name, the public/private state, a games count as a stat, and the add action where `InfoPanel` puts actions. The picker row becomes the action, not the whole content.
7. **Speak the selection's language.** `SelectionBar` already has words for bulk work (`gallery.selection-*`) and its snackbars. Search2's selection count, add and remove messages should reuse those keys, so a bulk add reads the same in both places.
8. **Keep the page's rhythm, in tokens.** The page uses raw px (12px header gap, 30px between sections). Search2 uses `--r-space-*`. Keep the tokens but pick the steps that match that rhythm, so the panel doesn't feel tighter than the page on purpose. The dense-tile rule is for the games area only.

### How to run the pass

- Run `design:design-direction` on the two panels against the game page before writing code, and save what it decides here.
- Add one comparison story, "panel vs page": the panel at 360px beside the real `GameHeader` and `OverviewTab` for the same fixture rom, in both themes. Judge by eye from there.
- Take items 1 and 2 first. They change what the panel can do. Items 3 to 8 change how it looks, and each is a small commit.
- Keep the rule from this pass: hacks go in the new folders, master changes go one at a time and carefully. The `aria-checked` fix and any token change are separate PRs.

### Questions for the owner

- Should Play in the panel open the player directly, or the full game page first?
- Is the scraped logo title (the `showLogoTitle` setting) wanted in a 360px panel?
- Should metrics (rating, difficulty, completion) appear in the panel, or stay on the page?
- Pivots: should a chip replace the matching filter or add to it?
