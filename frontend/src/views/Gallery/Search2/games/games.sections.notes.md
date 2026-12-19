# Search2 games: sections and bumper skips

An experiment on `exp/opinionated-search`: group the results into sections with sticky headers, and let a controller's LB and RB, and six buttons on every header, skip between them. The question it answers is how a skip should feel at 25,000 to 100,000 games, and whether it stays fast.

## Try it

Storybook, `Search2 / search2.container / Container / Sections`. The story sorts the fixtures by name, groups them by first letter, and starts at 25,000 games. Its Input global is Live, so a connected controller drives it.

1. Click a game, so focus is inside Search.
2. Press RB to go to the next letter, and LB to go back. Partway into a section, LB returns to its start; at the start, it goes to the section before.
3. Switch the `skipMotion` control between `cut`, `approach` and `travel`, and raise `count` to 100,000 to make sections long.
4. Press the header buttons. From the outside in, they are cut, approach and travel, back on the left and ahead on the right. Tab to one and hold Enter to walk down the sections.

The play test is `Search2 / search2.container / test / Container / Section Skips`.

## The knobs

All in `games.skips.ts`:

| Constant                             | What it sets                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `SEARCH2_GAMES_SKIP_BUTTONS`         | Which pad buttons skip, their direction, and each one's motion.                                                       |
| `SEARCH2_GAMES_SKIP_MOTIONS`         | The `scrollToIndex` options behind each motion.                                                                       |
| `SEARCH2_GAMES_SKIP_MOTION_OVERRIDE` | An injection key. When provided, its motion wins over the buttons' own. The story's `skipMotion` control provides it. |
| `SEARCH2_GAMES_HEAD_SKIPS`           | The header buttons, in order: direction, motion and icon. The override does not apply to them.                        |

The motions:

- `cut`: `behavior: "instant"`. One frame, nothing mounted on the way.
- `travel`: `behavior: "smooth"`. The browser scrolls through every row, so the distance is real, and every line it passes mounts and unmounts. This is the one to watch for cost on long sections.
- `approach`: `behavior: "smooth", jumpBeyond: 1`. Cuts to one screen short, then scrolls in. Going back, it lands inside the target section, so that section's header changes in the cut.

## How it works

- The rom API already returns `char_index` (each group's label and the position it starts at) for the whole result set, so every header and skip target is known before any game loads. The Storybook fixtures build the same thing when `sections` is on (`search2FixturesCharIndex`).
- `games.sections.ts` turns `char_index` into a section layout: the scroller's items, with a negative number for each header (`-1` is section 0), and the sections with their header item, first game position and size. It also maps between game positions and scroller items. Empty `char_index` gives no sections, and everything behaves as before.
- Each display (tile, grid, table) uses `useSearch2GamesDisplaySections` (`games.display.sections.ts`) to pass items, sections and sizes to the scroller, render `section/section.head.vue` for a header, and convert the scroller's ranges back to game positions. Everything outside the displays still works in positions.
- `games.container.skips.ts` listens for `gamepad:buttondown`, only while focus is in Search. A skip moves the key cursor and the active game to the target section's first game, then calls `showSection`, which is one `scrollToIndex` to the header. The section a skip went to counts as the current one until the next wheel, touch, click or key, so short sections at the end, which cannot scroll to the top, are still reachable.
- The header buttons come from `games.container.head.ts`, provided by the container and injected by `section.head.vue`. A button skips from its own header: from the current section it uses the current place, so back can restart it, and from any other header it counts as that section's start. After a skip, the target header is held mounted (`keepMounted`, passed through the list attributes) and focus moves to the same button in it.
- `useGamepad` now dispatches `gamepad:buttondown` before its built-in action, as a cancelable event. A view that calls `preventDefault` claims the press. Search claims LB and RB, so AppNav does not change page.

## Open threads

- **Arrow keys across a section boundary.** The key cursor moves by position (`games.keys.ts`), which assumes full lines. With sections, a section's last line can be short, so ↓ from there can land in an unexpected column. Moving by line needs the section layout in `search2GamesMove`.
- **The real app gets sections too.** `with_char_index` defaults to true and Search2 does not turn it off, so the real `/search` now shows sections for a sorted listing. The API sends an empty `char_index` when a search is ranked by relevance, so typing a query drops the sections. There is no switch yet.
- **Which motion by default.** Both bumpers use `approach`. Travel is the honest one, and approach is the cheap one; holding RB fires one skip per press, with no repeat.
- **Keyboard.** Only the bumpers skip. PageUp and PageDown are the obvious keyboard pair, but they page today.
- **Header look.** `section.head.vue` is a band with the label, the count and the six skips, which crowd a phone's width. The skip labels are English literals, not locale keys. The list's top padding and scroll padding are dropped when sections are on, so a skipped-to header sits flush at the top.
