# Search2 gaps

What Search2 still needs before a route can mount it. Taken from the folder on 2026-12-16; status updated 2026-12-17. The current plan is in `Search2.tasks.notes.md`.

> "i would like to start on other parts of the application, including capturing the parts that we need to fill in that are currently empty inside of the Search2 directory in gallery"

## Where it stands

```
search2.container.vue      wired: state → layout, debounced search        built
Search2.layout.vue         areas, waypoints, back table, panels           built
state/                     query, advancedSearch, games, details, source  built
  └─ areas, today filled only by story harnesses:
     query/                query.container.vue                            EMPTY (task S3)
     advanced-search/      advanced-search.container.vue                  built
     games/                games.vue (switcher)                           built
                           games.container.vue                            built
                           games.state.vue                                EMPTY
                           grid/grid.vue + stories                        built
                           table/table.vue + cells + stories              built
                           tile/tile.vue + stories                        built
     details/              details.ts (view names)                        built
                           game-details/ container + stories              built (task P2 cuts it down)
                           collection-details/ container + stories        built (task P3 cuts it down)
router                     no route mounts Search2                        MISSING
```

The query area still works only through `HarnessQuery` in `search2.container.stories.ts`. The other areas have real containers with their own stories.

## The gaps

As of 2026-12-17, gaps 2 to 5 and 7 to 9 are built. Gaps 1, 6 and 10 remain. Rows 3, 8 and 9 still name `activeRomId`, `activeRom` and `selectedRomIds`; task F1 replaces them with the selection model.

| #   | Gap                | File                                            | Reads / writes                                              | Starts from                                   |
| --- | ------------------ | ----------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------- |
| 1   | Search box         | `query/query.container.vue`                     | `query.queryText`, `setQueryText`                           | `HarnessQuery`                                |
| 2   | Games container    | `games/games.container.vue`                     | `games.gamesDisplay`, passes `displays` to `games.vue`      | `HarnessGames`                                |
| 3   | Grid display       | `games/grid/grid.vue` + stories                 | `romAt`, `requestWindows`, `activeRomId`, `openGame`        | `HarnessGrid`, `useGridNav`, `data-focus-key` |
| 4   | Table display      | `games/table/table.vue` + stories               | the same as grid                                            | the gallery's list view                       |
| 5   | Tile display       | `games/tile/` (no folder yet)                   | the same as grid; `GameFactTile`                            | `games.notes.md`, needs `gallery.view-tile`   |
| 6   | Games state view   | `games/games.state.vue`                         | `gamesLoadingState`, `gamesError`, `hasResults`             | loading, empty and error states               |
| 7   | Advanced search    | `advanced-search/advanced-search.container.vue` | `advancedSearchDraftParams`, `setAdvancedSearchDraftParams` | `HarnessAdvancedSearch`, the gallery filters  |
| 8   | Game details       | `details/game-details/`                         | `games.activeRom`                                           | `HarnessGameDetails`; spec is one line        |
| 9   | Collection details | `details/collection-details/`                   | `games.selectedRomIds`                                      | `HarnessCollectionDetails`; spec is one line  |
| 10  | A route            | `router/`                                       | mounts `search2.container.vue` with 1 to 9                  | nothing yet                                   |

## Open questions (the specs are one line each)

- **Game details:** "this shows really basic game details and can". What does "basic" include, and what can it do (play, open the full page, add to a collection)?
- **Collection details:** "the collection's details that you are adding these selected games to." Pick an existing collection, make a new one, or both? What does adding commit?
- **Which display ships first?** `grid` is the default, so it is the shortest path to a usable page.
- **The route:** a new path beside the gallery, or a flag on the existing gallery route?
- **Readme.md** ends mid-sentence ("sidebar, hea"). Left as is: it is the owner's file.

## The right panel is a destination

> "the right panel is sort of a 'destination" -- an end of the line to search. Search to do WHAT? that's what the right panel is for."

> "uh, well obviously i want to play them, but i also might want to download them, or share them. That's done on the details page for roms, but i haven't exactly decided what stays and what goes"

> "maybe i want ot add it to a collection. A whole panel could be deidicated to "loading a collection" and adding shit to it."

So details holds destinations, and each one answers "search to do what?" Game details is the first one (play, download, share). Collection details is the second (load a collection, add the selection to it). The list of actions isn't settled yet, so the stories below show options and decide nothing.

## Cheap work: stories only

> "just make simple atomic changes to stories without integrating them yet."

Every item is one presentational component with its stories: props in, events out, fixtures from `Search2.fixtures.ts`. None of them touches a container, the state, the layout, a route or a locale. Story copy is lo-fi. Each item is a commit of its own.

| #   | Piece                    | Where                                              | Stories                                                                       |
| --- | ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------- |
| C1  | Fixture edge cases       | `Search2.fixtures.ts`                              | no cover, very long title, multi-file, no metadata, hidden-by-age rom         |
| C2  | Games states             | `games/games.state.vue`                            | loading, empty library, no results for a query, error with retry              |
| C3  | Grid                     | `games/grid/grid.vue`                              | 0, 1, 12 and 1,000 roms; skeleton; active tile; selected tiles; edge roms     |
| C4  | Tables, several          | `games/table/`                                     | compact, comfortable and wide column sets from `listColumns.ts`, side by side |
| C5  | Tile                     | `games/tile/tile.vue`                              | `GameFactTile` cards in a strip; the edge roms                                |
| C6  | Search box               | `query/query.vue`                                  | empty, typed, clear button, Up/Down leave, Left/Right leave at the edges      |
| C7  | Filter panel             | `advanced-search/advanced-search.vue`              | no filters, a few, many; draft vs applied; reset                              |
| C8  | Game actions, pulled out | `details/game-details/game-actions.vue`            | play, download, share as a pure list; one rom; a rom that can't be played     |
| C9  | Game summary             | `details/game-details/game-summary.vue`            | cover, title, platform, year; the edge roms                                   |
| C10 | Selection summary        | `details/selection-summary.vue`                    | 0, 1, 5 and 500 selected; clear                                               |
| C11 | Collection picker        | `details/collection-details/collection-picker.vue` | no collections, several, a new-collection row, a picked one                   |
| C12 | Destination switcher     | `details/details.vue`                              | game, collection and "nothing picked yet" side by side, to compare by eye     |

Order: C1 first, since every other story reads it. After that, C2 to C5 are the games area and C8 to C12 are the destinations. Any of them can go in any order.

Every story-only piece leaves two things for integration later: wiring it to the state, and moving its copy into the locales.

## Carried over from navigation

- The games' memory should read `activeRomId` instead of keeping its own copy (P2 gap in `Search2.navigation.notes.md`). This lands with gap 3.
- The prompt bar and gliding frame are still lab-only (P4).
