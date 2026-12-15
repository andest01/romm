# Search2.interface notes

The search state as types: state, getters, actions, and `Search2Store<TRomModel>`. Types only; the Pinia store implements them.

## Three tiers of roms

"there's a difference between the initial gallery query where we get about 100k rom ids, and then the actual loaded roms, and the actual _displayed roms_."

| Tier                                                         | Type                                                       | Owner                                                                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| result set: ids and indexes for the whole query              | `Search2ResultSet` (`total`, `char_index`, `rom_id_index`) | the store                                                                                                 |
| rom windows: loaded pages, keyed by offset, read by position | `Search2RomWindows<TRomModel>`                             | the store                                                                                                 |
| displayed roms: what is on screen                            | none                                                       | the virtual scroller. "i'd rather have the displayed roms from the virtual scroller maybe somewhere else" |

## Rules

- **Indifferent to the rom's shape.** The store is generic over `TRomModel extends Search2RomModel`. See `Search2.romModel.notes.md`.
- **Align with the API.** "is there a nice way to make the types align with API calls, etc?" Fields come from the generated types with `Pick` (`GetRomsResponse`, `GetRomsParams`) instead of restating them.
- **Little loading ceremony.** "too many types. reduce the ceremony around the loading state." One `Search2LoadingState` union (`uninitialized | loading | error | success`), no `Load<T>` wrapper.
- **Epochs.** `startSearch` returns an epoch; `receive…` and `fail…` must present it, so an answer to an older search is dropped.
- **One vocabulary with the layout.** "you can borrow words from search and put them into the layout, or visa versa but they need to show cohesion." State is split by area, named like the layout's waypoints: `Search2AdvancedSearchState` (`advancedSearchChoice`, `advancedSearchDraftParams`, `advancedSearchLoadingState`) and `Search2GamesState` (`gamesDisplay`, `gamesLoadingState`, `gamesError`). `results` names only the query's answer (`results`, `receiveResults`, `failResults`, `hasResults`).
- **No view model.** "view model is more of a term for a leaf on the edge of a tree, and this layout is very much a branch of the tree, not a leaf." The derived picture a header reads is `Search2Summary`.

## Naming

- **Smurf typing.** "annoying but clear. very grepable." Every exported name carries its folder path: `Search2…` at the root, `Search2Games…` in `games/`, `SEARCH2_GAMES_…` for constants. Folders are kebab-case (`advanced-search/`), identifiers camelCase (`advancedSearch`), types PascalCase (`Search2AdvancedSearchStatus`), CSS classes kebab-case (`search2-layout__advanced-search`).
- **No comments.** "The code should sing clearly. Comments just get in the way."

## MObile:

when the sidebar is revealed it shoudl be revealed at fullscreen. There should be an expected escape handler or something here and maybe a close button we control here in the layout so that escape and clicking close will allow it to be closed?

## A11Y

We should also have excellent waypointing here for a11y. ideally we could add some kind of high level navigation convention at this point, and really earn our keep in a layout.
