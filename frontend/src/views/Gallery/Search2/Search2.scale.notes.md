# Search2 at scale: finding a rom, and how many we can hold

> "the correct solution for one is actually implement a very simple rom_id --> window location system. it could take 100ms to run it, but it will buy you a HUGE amount of wins, including F5 refresh on selected Rom (snaps to view), swapping back and forth between the table view and the grid view (snap back to selected item) etc."

> "we should start benchmarking this soon with 20 items in NO VIRTUAL SCROLLER, just a normal scroll. Then i can up it to 100k, and see if this is a problem. then we can consider a virtual scroller (which we NEED and will use) but having good performance and reasonable upper bounds for how many items we can have on slow devices."

Status: planned, nothing built. The early exit in `useWaypointsEngineMemory` (below) is the only change so far.

## The problem it solves

With a virtual scroller, a rom that scrolled away has no element. Today three things go wrong:

1. **Focus jumps.** Focus a tile and wheel it out of view. The scroller destroys it, focus falls to the body, the memory part's `MutationObserver` calls `lost`, and the engine re-enters the area on whatever tile is first. Focusing that tile can scroll it into view, so the page yanks you back.
2. **No way back to a rom.** Memory keeps a `data-focus-key`, but `querySelector` can only find keys that are on the page. A key that scrolled away looks forgotten.
3. **Finding the active rom is a scan.** `search2StateGamesSelectionFind` copies every loaded rom into an array and searches it, and `activeRom` re-runs that on every window that arrives (`triggerRef(byPosition)`). With 100k loaded, each arrival is a 100k scan.

## We already have the data

The first page of every search returns `rom_id_index`: every matching rom id, in result order. It is on `Search2ResultSet` today, and the window maths already uses it (`search2StateGamesWindowsIds` slices it). `search2StateGamesWindowsOffset(position)` already turns a position into its window.

So the location system is one inverse index per result set:

```
rom_id_index    [ 812, 77, 4031, … ]        from the server, once per search
  ↓ invert once per epoch
locations       Map { 812 → 0, 77 → 1, 4031 → 2, … }
  ↓
position        locations.get(romId)
window          search2StateGamesWindowsOffset(position)
rom             byPosition.get(position)        if that window is loaded
```

Building the Map is one pass over the ids. At 100k it should take a few milliseconds, well inside the 100 ms budget, and it runs once per search, not per scroll. Measure it in the benchmark ladder below before trusting that.

Where it lives: `state/state.games.locations.ts` with a test, as a pure `search2StateGamesLocations(index)` that returns the Map, plus a `computed` in the games store keyed on `results.value?.rom_id_index`. A `computed` fits here: the index changes only when the search does, and everything else reads it.

## What it buys

| win                                 | how                                                                                                                                                   |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeRom` without a scan          | `byPosition.get(locations.get(activeRomId))`: two lookups instead of 100k, and it stops re-running on every window                                    |
| F5 keeps the selected rom in view   | the URL carries the rom id; after the first page, look up its position, fetch its window, tell the scroller to show that position, then focus         |
| grid ↔ table keeps your place       | both views share `activeRomId`; on switch, look up the position and scroll the new view to it                                                         |
| memory survives virtualization      | memory already stores the focus key; for games, the key is the rom id, so "remembered but scrolled away" becomes "scroll to its position, then focus" |
| jump to a letter                    | `char_index` already maps letters to positions; same scroll-to-position call                                                                          |
| a rom id that is not in the results | `locations.get` returns `undefined`: say so (the rom is filtered out) instead of guessing                                                             |

## Fixing the focus jump with it

Two halves:

1. **Don't re-enter on a mouse scroll.** When the focused tile vanishes because the scroller recycled it, focus is parked, not lost. Keep the rom id as the area's memory and do nothing until the next key or pad press. Modality already tells us which input it was (`useInputModality`).
2. **Resume through the location system.** On the next press into games, the engine's entry ladder asks the area to bring the remembered key on screen. The engine stays generic: the games area provides something like `reveal(key): Promise<HTMLElement | null>`, which looks up the position, scrolls there, waits a frame, and returns the tile. The engine only knows "the area could bring it back or it could not".

Smart parts to keep:

- **Pin the focused row.** Most virtual scrollers can keep one extra item mounted. Pinning the focused rom means the common case never loses focus at all; the location system covers F5, view switches and long jumps.
- **Snap, don't animate,** for F5 and view switches. Smooth-scrolling across 50,000 rows renders every window on the way.
- **Fetch the target window first,** before any window in between, so a jump to position 80,000 doesn't queue 1,600 windows.

## The early exit (done)

The memory part's `MutationObserver` watches the whole subtree. During fast scrolling every batch of swapped rows runs its callback, which called `checkVisibility()` on the last focused element and could force a style recalculation each time. `gone()` now returns early when:

- focus moved to some other element (focus isn't lost and isn't on the old element), or
- the old element is still focused, connected and not disabled.

Only the remaining cases reach `checkVisibility()`. Behaviour is the same, except for a focused element that is hidden but somehow still focused, which browsers blur on their own.

## Other scale notes found on the way

- `byPosition` keeps every rom it has received. `SEARCH2_STATE_GAMES_WINDOWS_MAX = 4` caps fetches in flight, not roms held, so scrolling through 100k results ends up holding 100k slim rom models. It stops at the total, and it is a `shallowRef`, so Vue doesn't wrap each rom in a proxy. If the benchmark says that is too much on a slow device, drop windows far from the viewport (keep the active rom's window).
- Fast scrolling already prunes well: `wanted` is replaced on each request, so windows you scrolled past and never started are dropped. Up to 4 in-flight requests still finish and are kept.
- `setSelected` copies the whole selected `Set` per toggle. Fine for clicks; a "select all 100k" must build one new Set, not toggle 100k times.
- Anything `computed` over all of `byPosition` re-runs on every window arrival. The scroller and the views should read single positions.

## Benchmark ladder

Same story, same machine, grow one thing at a time. Measure cold, alternate runs, at least three rounds each.

| step | items                         | scroller                                                                            | question                                                                       |
| ---- | ----------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1    | 20                            | none, normal scroll                                                                 | baseline: is anything slow with nothing to blame on size?                      |
| 2    | 100k                          | none, normal scroll                                                                 | does plain DOM hold up, and where does it break (heap, DOM nodes, frame time)? |
| 3    | 100k                          | virtual scroller                                                                    | does virtualization make it flat?                                              |
| 4    | the largest that stays smooth | virtual scroller, on a slow device (CPU throttling ×4 and ×6, plus a real handheld) | what upper bound do we promise?                                                |

Per step, record: index build time (ms), JS heap after load and after 30 s of fast scrolling (MB), DOM node count, event listener count, longest frame while scrolling (ms), and time from F5 to the selected rom in view (ms). Hold the pad down and fling the wheel for the 30 s. Take a heap snapshot before and after and check the detached elements view: flat means bounded, rising nodes or listeners means a leak.

The 20-item and 100k-item stories should use the real games store with a fake source (`Search2.fixtures.ts`), so they exercise windows, `byPosition` and selection, not a toy list.
