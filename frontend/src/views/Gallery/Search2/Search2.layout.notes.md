# Search2.layout notes

The frame of the search page. "let's force Layout to earn its keep." It owns three waypoints, the landmarks they are, how you travel between them, and how they arrive.

## Waypoints

| Waypoint         | Landmark                             | Announced as      | Folder             |
| ---------------- | ------------------------------------ | ----------------- | ------------------ |
| `query`          | `role="search"`                      | "search"          | `query/`           |
| `advancedSearch` | `<aside>`, `gallery.advanced-search` | "Advanced search" | `advanced-search/` |
| `games`          | `<section>` region, `common.games`   | "Games"           | `games/`           |

- **Names mirror everywhere.** "The names we use should be mirrored in our code and directory structure." The waypoint is the prop, the grid area, the landmark, the folder, the type prefix and the CSS class.
- **`SEARCH2_WAYPOINTS` is the order** (query, advanced search, games). The folder tree shadows it.
- **Not `<main>`.** `AppLayout` already renders `<main id="r-main">`; a second one would nest main landmarks.
- **Each component owns its box.** "i just want them to be given maximum control over their own box as easily as possible." Every waypoint is a one-cell grid (`minmax(0, 1fr) / minmax(0, 1fr)`), so a dropped-in component fills its area with no CSS of its own. Anything it sets on its own root wins: a size, `align-self` / `justify-self` / `place-self` to sit smaller, `overflow` to scroll itself. The `minmax(0, …)` tracks let it shrink below its content instead of stretching the layout. On phones the advanced search adds an `auto` row above it for the close bar.

## Travel

- **F6 / Shift+F6** steps forward and back through the reachable waypoints, round and round, like a browser or desktop app. With Ctrl, Alt or Meta it is left alone.
- **Pad LT / RT** open and close the advanced search and details (`Search2.panels.ts`). LB / RB stay with AppNav's section cycling.
- **Reachable** means drawn and visible: a hidden advanced search is skipped, and on phones the covered games are skipped.
- **Arrival** focuses the control you last used in that waypoint, so A picks up where you left off. With nothing remembered it focuses the waypoint itself (`tabindex="-1"`), so a screen reader announces the landmark. Either way it emits `waypoint` with its id. Focus goes through `focusFromInput`, so keyboard and pad get RomM's ring.
- **Announced keys.** Every waypoint carries `aria-keyshortcuts="F6 Shift+F6"` (`WAYPOINTS_KEYSHORTCUTS`), so a screen reader says how to leave.
- **The convention started as Search2's own.** "This should be search 2 only conventions. We're showing people cool shit." It has since moved out so other pages can use it: "the goal is splitting, so other domains can have the juice too." It lives in `src/waypoints/` (`useWaypoints`).

## Transitions

- **The games jump.** "I'm fine with content 'jumping' so it has one layout." Grid columns switch at once.
- **The advanced search animates in, quick and compliant.** "the status bar should use some kind of quick snappy and _compliant_ animation that fits in RomM." Transform and opacity only, `--r-motion-fast` with `--r-motion-ease-out`, a 12px slide plus fade from the inline start (RTL slides from the right). It leaves at once.
- **Arrival cue.** A keyboard or pad arrival flashes the waypoint with a brand tint that fades over `--r-motion-slow`: a "you are here" mark, opacity only.
- **Focus frame.** "a smart a11y friendly and gamecontroller friendly treatment using whatever pseudo css states we can." "it would be maybe good if this was a small visual effect." "can you make the focus more obvious when i move around? At least for the entire panel in the layout which has focus?" The waypoint holding focus (`:focus-within`) gets a thin full ring, an inner brand glow and viewfinder corner brackets (the frame's `::after`). Together they snap in from 98.5% scale with a fade over `--r-motion-fast`. The other waypoints dim to `--search2-layout-unfocused-opacity` (62%). It all stays while focus moves inside the area. It shows only for `html[data-input="key"]` and `"pad"`, never for mouse or touch: brackets 3px by 24px for keys, 4px by 32px for the pad (read from across a room).
- **Content can't hide the frame.** "the content is hiding them." The frame is a sibling `span` in the waypoint's grid area, drawn after it at `z-index: 2`, so it neither scrolls with the area nor sits under its content. Each waypoint is `isolation: isolate`, so no child's `z-index` climbs above the frame or the arrival cue.
- **The frame is a masked border.** In forced colors (Windows High Contrast) backgrounds are blanked but borders and outlines get system colors, so the frame and the arrival ring survive with no override. The lint rule `romm/no-layout-media-query` forbids a `forced-colors` query anyway.
- **Reduced motion.** The advanced search only fades, the arrival cue is off and the frame only fades; the global `r-reduced-motion` class collapses them too.

## Phones

- **The advanced search covers the games.** "when the sidebar is revealed it should be revealed at fullscreen." On `xs` it takes the games' area, opaque, sliding in from the edge over `--r-motion-med`. The query stays, so the toggle stays reachable.
- **Closing is the layout's.** "There should be an expected escape handler or something here and maybe a close button we control here in the layout." The layout draws a close button and puts the advanced search on RomM's escape stack, so Escape and pad B close it. It decides nothing: it emits `closeAdvancedSearch`, and the store sets the status.
- **Focus moves in and back.** Opening moves focus to the advanced search; closing returns it to where it was. Arrow keys stay inside, because spatial navigation confines itself to the top escapable panel.
- **The games stay mounted** underneath (scroll position survives) and turn `visibility: hidden` once covered, leaving the tab order and the accessibility tree.
- Beside the games (wider screens) there is no close button and Escape is left alone: a docked panel is not an overlay.

## Stories

- One story, controls do the variants. "reduce the stories by simply using the controls to your advantage." Theme, viewport and input come from the Storybook toolbar.
- **Input starts on Live.** Storybook's default pins `data-input="mouse"`, which hides every focus ring and the frame however you press keys. The story sets `globals: { input: "live" }`, so real keyboard, mouse and pad switch it like the app does.
- Each area is a RomM token at 18% over the background, opaque and at `z-index: 10`, so the story proves the frame beats hostile content: query `--r-color-brand-primary`, advanced search `--r-color-brand-secondary`, games `--r-color-brand-accent`.
- The `waypoint` and `closeAdvancedSearch` emits show in the Actions panel; closing flips the `advancedSearchStatus` control to hidden. "it should also show up nicely in storybook's events or whatever. actions."
- The play walks the waypoints with F6 and finds each landmark by its translated name.
- Each area holds three buttons, so Tab moves inside an area while F6 and the pad triggers move across. The play checks the frame is hidden for mouse, shown for keys and thicker for the pad. It pins `data-input` because synthetic events don't change the modality.

## For later

- **One action spot per games display.** "elevate the idea of a single 'action button' place in each of the 'content modes'... it can help us when we move this to have a game controller."
- **Back closes on phones.** RomM's `useOverlayRouteDismiss` could make Back close the advanced search before leaving the page. Not decided.
