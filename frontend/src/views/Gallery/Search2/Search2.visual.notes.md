# Search2 visual alignment audit (V1)

Read-only audit, 2026-12-17. Every value below was read from the CSS of both sides and from `src/tokens/index.ts` (built into `src/styles/tokens.css`). Each table names what Search2 does now, what the reference does, and the token or value a Search2 lookalike should use.

## Read this first

- **`rem` is 13px in this app, not 16px.** `.r-app` sits on `<html>` and sets `font-size: var(--r-font-size-md)` (13px) in `styles/global.css`. So Search2's `1.125rem` is 14.6px, `1rem` is 13px, `0.9375rem` is 12.2px, `0.8125rem` is 10.6px and `0.75rem` is 9.75px. No reference component uses `rem` for type. Replace every `rem` with a `--r-font-size-*` token.
- Font family is the same everywhere: `.r-app` sets `--r-font-family-sans`, and every piece inherits it. It is not listed again below.
- Base line height is `--r-line-height-normal` (1.4) from `.r-app` unless a row says otherwise.
- Owner choices that win over a reference: the 40px search field height, and the dense small tile (4px padding, 32px cover, one-line title, 160px columns). Where a table disagrees with these, keep the owner's value and align only colour, type and states.

Token values used below (dark / light where they differ):

| Token                                                        | Value                                             |
| ------------------------------------------------------------ | ------------------------------------------------- |
| `--r-font-size-xs` / `sm` / `md` / `lg` / `xl` / `4xl`       | 10.5px / 11.5px / 13px / 14.5px / 17px / 38px     |
| `--r-space-1` / `2` / `3` / `4` / `5`                        | 4px / 8px / 12px / 16px / 20px                    |
| `--r-row-pad`                                                | 36px (20px on sm-and-down, 14px on xs)            |
| `--r-radius-xs` / `sm` / `chip` / `md` = `art` / `lg`        | 3px / 4px / 6px / 8px / 10px                      |
| `--r-radius-pill`                                            | 100px                                             |
| `--r-color-bg-elevated`                                      | white 4.5% / black 2.5%                           |
| `--r-color-surface` / `surface-hover`                        | white 7% / black 3.5%; white 12% / black 10%      |
| `--r-color-border` / `border-strong`                         | white 7% / black 10%; white 15% / black 22%       |
| `--r-color-fg-secondary` / `fg-muted` / `fg-faint`           | white 83% / 55% / 45%; ink 82% / 74% / 58%        |
| `--r-color-panel`                                            | `rgba(16,12,28,0.97)` / `rgba(240,240,246,0.98)`  |
| `--r-color-cover-placeholder`                                | `#1a1a2e` / `#e4e2ef`                             |
| `--r-color-overlay-emphasis-bg` / `-bg-hover` / `-fg`        | `#ffffff` / `#e6e6e6` / `#111117` (no theme flip) |
| `--r-motion-fast` / `med` / `slow`                           | 150ms / 220ms / 360ms                             |
| `--r-focus-ring-width`                                       | 2px mouse, 2.5px key, 3.5px pad                   |
| `--r-list-row-h` / `--r-list-header-h` / `--r-list-select-w` | 80px / 40px / 36px (24px on xs)                   |
| `--r-card-art-w-xs` / `--r-card-art-h-xs`                    | 48px / 64px                                       |

---

## 1. Query bar → `components/Gallery/GalleryToolbar.vue`

Search2 now: `HarnessQuery` in `search2.container.stories.ts`. `query/query.container.vue` is empty (0 bytes). The toolbar's pieces come from `RTextField`, `RButton`, `RBadge` and `RSegmentedControl`; values below are followed into those primitives.

| Property             | Search2 now                                                                                 | Reference                                                                                                                                    | Token or value to use                                                              |
| -------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Row layout           | flex, `gap: 8px`, `padding: 8px var(--r-row-pad)`                                           | flex, `gap: 8px`; header variant `padding: 8px 0 20px`; controls cluster `margin-left: auto`, `gap: 8px`                                     | Keep `gap: --r-space-2`; push view controls right with `margin-inline-start: auto` |
| Field height         | 40px (`RTextField` default `comfortable`)                                                   | 40px (`density="comfortable"`)                                                                                                               | 40px, owner keeps it                                                               |
| Field width          | `flex: 1`, `min-width: 0`                                                                   | `flex: 0 1 360px`, `min-width: 0`                                                                                                            | `flex: 0 1 360px` so the discs stay visible on wide screens                        |
| Field chrome         | outlined: `bg-elevated`, 1px `border`, radius 8px                                           | same (outlined default)                                                                                                                      | Same, already matches                                                              |
| Field hover          | `border-strong` + 2px halo fg 6%                                                            | same                                                                                                                                         | Same                                                                               |
| Field focus          | `brand-primary` border + 3px halo primary 22%, key/pad 2px outline offset 2px               | same                                                                                                                                         | Same                                                                               |
| Leading icon         | none                                                                                        | `prefix-label="inline"` well holding `mdi-magnify` at 16px; well `padding: 0 10px`, `bg-elevated`, 1px `border` on the right, `fg-secondary` | Add the inline well with a 16px magnify icon                                       |
| Placeholder          | "Search games" (from `label`, no visible label), colour `fg-faint`                          | `common.search` + "…", colour `fg-faint`                                                                                                     | `t("common.search")…` placeholder, `aria-label` for the long name                  |
| Input text           | 13px (inherited), `fg`, padding 0 12px                                                      | 13px, `fg`, padding-inline-start 10px after the well                                                                                         | Follows from the inline well                                                       |
| Clear control        | native `type="search"` cancel glyph (browser drawn)                                         | `clearable`: `mdi-close-circle` 12px, `fg-muted`, hover `brand-primary` + scale 1.2, active scale 0.92                                       | `clearable`, drop `type="search"`                                                  |
| Result count         | separate span after the buttons, 13px, `fg-secondary`, `aria-live="polite"`                 | `suffix` inside the field: 11.5px (`sm`), `fg-muted`, tabular figures, `padding-inline-end: 6px`                                             | `suffix` prop, `--r-font-size-sm`, `fg-muted`                                      |
| Filter control shape | `RButton variant="text"` with icon + "Filters" label, 40px tall, radius 8px, padding 0 16px | `RButton variant="outlined" surface rounded="circle" icon`: 40×40px disc, radius 50%, 1px `border`, bg `bg-elevated`                         | Icon-only outlined surface disc, label in `aria-label`                             |
| Filter icon size     | 18px (`--r-button-icon-size` default)                                                       | 18px                                                                                                                                         | 18px                                                                               |
| Filter active state  | `active` → translucent: bg primary 16%, text `brand-primary`                                | no pressed look; an `RBadge` shows the active filter count: 16px tall pill, 10px bold, white on primary, `inset: 3px`, top end               | Badge with the active count; drop the translucent active fill                      |
| Button hover / press | `::before` currentColor 10% (mouse only), 18% on press, 550ms ripple                        | same (all `RButton`)                                                                                                                         | Same                                                                               |
| Sort control         | none                                                                                        | outlined surface disc `mdi-sort`, `RMenu` 220px wide, offset 8px, bottom end, checkmarked rows                                               | Add when Search2 gains sort                                                        |
| View toggle shape    | two `RButton variant="text"` with icon + label ("Small", "Large"), `gap: 4px`, 40px tall    | `RSegmentedControl variant="segmented"`: 36px pill (3px padding, 1px `border`, bg `bg-elevated`), 28×28px buttons, `gap: 2px`                | `RSegmentedControl` segmented, icon-only, labels as `title`/`ariaLabel`            |
| View toggle icons    | `mdi-view-agenda-outline`, `mdi-view-grid-outline`, 18px                                    | `mdi-view-grid-outline`, `mdi-view-list`, 16px                                                                                               | 16px (segmented default)                                                           |
| View toggle selected | translucent primary 16% bg, `brand-primary` text                                            | sliding white pill (`overlay-emphasis-bg`) with `overlay-emphasis-fg` icon; slides over 220ms ease-out                                       | Segmented indicator                                                                |
| View toggle hover    | currentColor 10% overlay                                                                    | `fg` colour, `surface` bg, scale 1.08; press scale 0.94                                                                                      | Segmented default                                                                  |
| Details toggle       | `RButton variant="text"` icon + "Details" label                                             | no counterpart                                                                                                                               | Outlined surface disc like the filter disc, `mdi-information-outline`              |

**Do first**

1. Turn Filters (and Details) into 40px outlined surface discs, with an `RBadge` count on Filters.
2. Replace the Small/Large text buttons with an icon-only `RSegmentedControl variant="segmented"`.
3. Add the inline magnify well, `clearable`, and drop `type="search"`.
4. Move the result count into the field's `suffix` (11.5px, `fg-muted`).
5. Cap the field at `flex: 0 1 360px` and push the controls right.

---

## 2. Small tile → `components/Gallery/GameFactTile.vue`

Search2 already reuses `GameFactTile.layout.vue` for the grid areas. The differences are in what fills it. The owner chose a denser tile, so rows marked "owner" keep Search2's value.

| Property             | Search2 now                                                                          | Reference                                                                                                                                              | Token or value to use                                                                               |
| -------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Tile height          | 40px (32px cover + 4px padding top and bottom)                                       | 80px (`--r-list-row-h`, set by `GameListRow` compact)                                                                                                  | Owner: keep 40px                                                                                    |
| Tile padding         | 4px                                                                                  | `0 var(--r-row-pad)` (`.r-list-compact`)                                                                                                               | Owner: keep `--r-space-1`                                                                           |
| Columns              | `repeat(auto-fill, minmax(160px, 1fr))`, `gap: 4px`                                  | one full-width row per game                                                                                                                            | Owner: keep 160px                                                                                   |
| Cover → text gap     | `column-gap: 8px`                                                                    | `column-gap: 12px` (layout default and `.r-list-compact`)                                                                                              | Keep 8px at 32px cover; 12px reads loose that small                                                 |
| Title → facts gap    | `row-gap: 0`                                                                         | `row-gap: 3px`                                                                                                                                         | `3px`                                                                                               |
| Cover size           | 32×32px square box, image `contain`                                                  | `GameCard size="xs"`: 64px tall, natural width capped at 64px, image `contain`                                                                         | Owner: 32px tall; let width follow the cover ratio, cap at 32px                                     |
| Cover radius         | `--r-radius-xs` 3px                                                                  | `GameCover` default `--r-radius-art` 8px                                                                                                               | `--r-radius-sm` (4px) at 32px; 8px is too round that small                                          |
| Cover backing        | `--r-color-surface`, missing art shows `mdi-gamepad-variant-outline` 16px `fg-faint` | `--r-color-cover-placeholder`, missing art shows the generated purple/peach art                                                                        | `--r-color-cover-placeholder`                                                                       |
| Title size / weight  | 11.5px (`sm`), 500, line-height 1.25, one line                                       | 13px (`md`), 500, line-height 1.25, two lines                                                                                                          | Owner: one line; size `--r-font-size-md` if it fits, else keep `sm`                                 |
| Title colour         | `fg`, hover `fg-heading`                                                             | `fg`, no hover change                                                                                                                                  | `fg`; drop the hover swap                                                                           |
| Facts size / colour  | 10.5px (`xs`), line-height 1.2, `fg-muted`                                           | 11.5px (`sm`), `fg-muted`, `gap: 5px`, ellipsis per span                                                                                               | `--r-font-size-sm`, `fg-muted`                                                                      |
| Facts content        | `platform_display_name` only                                                         | 14px `PlatformIcon` + `platform_custom_name \|\| platform_display_name`, `·` in `fg-faint`, release year, 11px heart in `brand-primary` when favourite | Add the 14px platform icon and the year with a `fg-faint` dot                                       |
| Select control       | none                                                                                 | 36px column (`--r-list-select-w`) with `RCheckbox` circle `sm` (16px box), hidden until hover, focus or selected, fades 150ms                          | Owner density may drop the column; if kept, overlay the 16px circle on the cover                    |
| Rest background      | none                                                                                 | none; a 1px `border` bottom line comes from the row                                                                                                    | None (a grid of tiles has no row line)                                                              |
| Hover                | bg `fg` 8%, radius 4px                                                               | row hover `bg-elevated` (white 4.5% / black 2.5%), transition 150ms ease-out                                                                           | `--r-color-bg-elevated` with `transition: background var(--r-motion-fast) var(--r-motion-ease-out)` |
| Selected             | bg primary 14%, hover 22%                                                            | bg primary 14%, hover 22%                                                                                                                              | Already matches                                                                                     |
| Current (active rom) | inset 1px `focus` at 55%                                                             | no counterpart                                                                                                                                         | Keep; Search2 needs it for the details panel                                                        |
| Press                | 1px outline `fg` 45%, offset -1px                                                    | none                                                                                                                                                   | Drop, or use the 18% overlay `RButton` uses                                                         |
| Keyboard / pad focus | inset `--r-focus-ring-width` `--r-color-focus`                                       | same                                                                                                                                                   | Already matches                                                                                     |

**Do first**

1. Cover backing `--r-color-cover-placeholder` and radius 4px.
2. Facts at `--r-font-size-sm` with the 14px platform icon, `fg-faint` dot and year.
3. Hover to `--r-color-bg-elevated` with the 150ms background transition.
4. `row-gap: 3px` between title and facts.
5. Drop the hover colour swap on the title and the press outline.

---

## 3. Grid cover → `components/GameCard/GameCard.vue`

Values include `components/shared/GameCover.vue`, which owns the art box.

| Property             | Search2 now                                                  | Reference                                                                                                                                                 | Token or value to use                                                     |
| -------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Grid columns         | `repeat(auto-fill, minmax(140px, 1fr))`                      | card reference width 158px (130px on xs), flow-packed rows                                                                                                | `minmax(var(--r-card-art-w), 1fr)` (158px)                                |
| Grid gap             | 8px                                                          | 12px (`CARD_GAP_PX` in `GalleryShell`)                                                                                                                    | `--r-space-3`                                                             |
| Tile padding         | 8px around cover and text                                    | none; the card is the cover plus a label                                                                                                                  | `0`                                                                       |
| Tile background      | hover `fg` 8%, selected primary 14%, radius 4px              | none; states live on the art                                                                                                                              | Move every state onto the cover                                           |
| Cover ratio          | fixed `aspect-ratio: 3 / 4` (0.75), fills column width       | fixed height `--r-card-art-w / 0.6667` (237px), width from the measured ratio (`--r-cover-ratio`, fallback 0.6667), never cropped                         | Fixed height, natural width; fallback ratio 2:3                           |
| Cover image fit      | `object-fit: contain`                                        | `object-fit: cover` inside a box already at the image ratio                                                                                               | `cover` once the box follows the ratio                                    |
| Cover radius         | `--r-radius-art` 8px                                         | `--r-radius-art` 8px                                                                                                                                      | Already matches                                                           |
| Cover backing        | `--r-color-surface`, gamepad icon 32px `fg-faint`            | `--r-color-cover-placeholder`, generated no-cover art                                                                                                     | `--r-color-cover-placeholder`                                             |
| Cover load           | none                                                         | blur-up reveal: blur 16px + scale 1.05 to sharp over 600ms / 650ms                                                                                        | Optional; reuse `GameCover` if it drops in whole                          |
| Hover                | tile bg `fg` 8%                                              | art `transform: scale(1.05)`, `box-shadow: var(--r-elev-3)` (`0 8px 30px` black 60%), 180ms ease; dark gradient overlay fades in over 120ms; label → `fg` | Scale 1.05 + `--r-elev-3` on the cover                                    |
| Keyboard / pad focus | inset ring on the tile                                       | art outline 2.5px `brand-primary`, offset 3px, plus `0 8px 28px` black 40%, `0 0 0 2px` primary, `0 0 18px` primary 60%; also scale 1.05                  | Brand outline on the cover, offset 3px                                    |
| Selected             | tile bg primary 14%                                          | art outline 2.5px `brand-primary` offset 3px + `0 8px 28px` black 40% + `0 0 18px` primary 50%; circle `RCheckbox` `md` (18px) pinned top-left at 7px     | Brand outline + glow on the cover; 18px circle tick at 7px                |
| Title text           | 11.5px, 500, `fg`, line-height 1.25, two lines, left aligned | `.r-gc__label`: 11.5px, 400, `fg-secondary`, one line with ellipsis, centred, `margin-top: 7px`, `padding: 0 1px`; full name in a 500ms tooltip           | `--r-font-size-sm`, regular, `fg-secondary`, one line, centred, 7px above |
| Title hover          | `fg-heading`                                                 | `fg`, colour transition 180ms                                                                                                                             | `fg`                                                                      |
| Platform             | text line, 10.5px `fg-muted`                                 | 22px `PlatformIcon` in a circle at top 7px / right 7px: 3px padding, `overlay-scrim-strong` bg, 1px `overlay-border`                                      | Platform icon badge on the cover; drop the text line                      |

**Do first**

1. Fixed-height covers with natural width (2:3 fallback), not a 3:4 box with `contain`.
2. Move hover, focus and selected onto the cover: scale 1.05, `--r-elev-3`, brand outline 2.5px offset 3px.
3. Drop the tile padding and tile background; grid gap 12px, columns 158px.
4. Label below the cover: 11.5px regular `fg-secondary`, one line, centred, 7px gap.
5. Swap the platform text for the 22px platform badge on the cover.

---

## 4. Table row and cells → `components/Gallery/GameListRow.vue` and `GameListHeader.vue`

Column tracks for the reference come from `components/Gallery/listColumns.ts`.

| Property               | Search2 now                                                    | Reference                                                                                                                                                             | Token or value to use                                                  |
| ---------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Row height             | `min-height: 48px`                                             | `height: var(--r-list-row-h)` 80px, fixed                                                                                                                             | `--r-list-row-h`                                                       |
| Row padding            | `4px 8px`                                                      | `0 12px` (`--r-space-3`)                                                                                                                                              | `0 var(--r-space-3)`                                                   |
| Column gap             | 12px                                                           | 20px (`--r-space-5`)                                                                                                                                                  | `--r-space-5`                                                          |
| Tracks                 | `40px minmax(0, 2fr) minmax(0, 1fr)`                           | `36px 64px minmax(200px, 1.6fr) 200px` then metrics `88 96 96 56 72 110 110 88` (px)                                                                                  | `36px 64px minmax(200px, 1.6fr) 200px …` for the columns Search2 shows |
| Row divider            | none                                                           | 1px `--r-color-border` bottom                                                                                                                                         | `border-bottom: 1px solid var(--r-color-border)`                       |
| Row radius             | 4px (shared `game.css`)                                        | 0                                                                                                                                                                     | 0                                                                      |
| Base text              | none set                                                       | 13px (`md`), `fg-secondary`                                                                                                                                           | `--r-font-size-md`, `fg-secondary` on the row                          |
| Checkbox column        | none                                                           | 36px, `RCheckbox` circle `sm` (16px box, 1.5px `border-strong`), hidden until row hover, focus or selected, fade 150ms                                                | Add the column with the same reveal                                    |
| Cover                  | 32×32px square, `contain`, radius 3px, `surface` bg, icon 18px | `GameCard size="xs"`: 64px tall, width from ratio capped at 64px, `contain`, radius 8px, `cover-placeholder` bg                                                       | 64px track, 64px-tall cover, `--r-radius-art`, `cover-placeholder`     |
| Title line             | 13px, 500, `fg`, one line                                      | 13px, 500, `fg`, one line                                                                                                                                             | Already matches                                                        |
| Second line            | none                                                           | file name: 11.5px (`sm`), `fg-muted`, one line; meta stack `gap: 2px`                                                                                                 | Add a `sm` `fg-muted` second line (file name or facts)                 |
| Title badges           | none                                                           | status and sibling badges after the name, `gap: 6px` from it, `gap: 4px` between                                                                                      | Optional                                                               |
| Platform cell          | text only: 11.5px, `fg-muted`                                  | 24px `PlatformIcon` + name, `gap: 6px`, row text 13px `fg-secondary`                                                                                                  | Icon 24px + `--r-font-size-md` `fg-secondary`                          |
| Trailing actions       | none                                                           | favourite + more as `GameActionButton size="small" variant="bare"`: 28×28px circles, icon 16px, `fg-muted`, hover `surface-hover` bg and `fg`; `gap: 4px`; 88px track | Add a trailing … (more) button at 28px, bare                           |
| Chevron (compact only) | none                                                           | `mdi-chevron-down` 18px, 4px padding, `fg-muted`; open rotates 180deg and turns `fg`, transform 150ms ease-out                                                        | Use only if Search2 adds an expandable compact row                     |
| Hover                  | bg `fg` 8%                                                     | bg `bg-elevated`, background 150ms ease-out                                                                                                                           | `--r-color-bg-elevated`                                                |
| Selected               | primary 14%, hover 22%                                         | primary 14%, hover 22%                                                                                                                                                | Already matches                                                        |
| Focus                  | inset ring `--r-focus-ring-width` `--r-color-focus`            | same                                                                                                                                                                  | Already matches                                                        |
| Header height          | `--r-list-header-h` 40px                                       | `--r-list-header-h` 40px                                                                                                                                              | Already matches                                                        |
| Header padding / gap   | `0 8px`, gap 12px                                              | `0 12px`, gap 20px                                                                                                                                                    | `0 var(--r-space-3)`, `--r-space-5`                                    |
| Header select-all      | none                                                           | tri-state circle `RCheckbox` `sm` in the 36px column                                                                                                                  | Add with the checkbox column                                           |

**Do first**

1. Row height 80px with a 1px `border` divider and no radius.
2. Cover at 64px tall in a 64px track with `cover-placeholder` and 8px radius.
3. Platform cell: 24px icon + 13px `fg-secondary` name.
4. Padding `0 12px`, column gap 20px, on both header and rows.
5. Add the 36px checkbox column and a trailing 28px bare … button.

---

## 5. Details panel chrome and game summary → Stream panels (`islands/streaming/views/Stream.vue`) and `GameDetails/GameHeader.vue`

Panel chrome is in `Search2.layout.vue/.css`; the game summary is `details/game-details/game-details.container.*`.

### 5a. Panel chrome and header

| Property          | Search2 now                                                                                                                             | Reference (Stream `.r-stream__panel` on `RCard variant="flat"`)                       | Token or value to use                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Panel surface     | none (page bg); `bg` only on sm-and-down overlay                                                                                        | `bg-elevated` + `backdrop-filter: blur(18px)`                                         | `--r-color-bg-elevated`, blur 18px                                                                           |
| Panel border      | 1px `border` on the inner edge only                                                                                                     | 1px `border` all round                                                                | Inner-edge line is fine for a docked column; add `bg-elevated`                                               |
| Panel radius      | 0                                                                                                                                       | `--r-radius-lg` 10px                                                                  | 0 while docked edge to edge; 10px if the panel floats with a gutter                                          |
| Header layout     | flex, `padding-inline: 8px`, 1px `border` bottom, height set by its 40px buttons                                                        | `padding: 14px 14px 0`, no divider, flex `gap: 8px`, left aligned                     | `padding: 14px 14px 0` look; keep the divider only if the body scrolls under it                              |
| Header label      | none on the advanced search panel; details uses text buttons "Game" / "Collection"                                                      | 14px `RIcon` + uppercase text: 11px, 600, `letter-spacing: 0.06em`, `fg-secondary`    | 14px icon + 11px / 600 / 0.06em / uppercase / `fg-secondary`                                                 |
| View swap buttons | `RButton variant="text" size="small"`: 32px tall, 13px, 500, radius 8px, `gap: 4px`; pressed is translucent primary then forced to `fg` | no counterpart in Stream; GalleryToolbar uses `RSegmentedControl` for two-way choices | `RSegmentedControl variant="segmented"` with icon + label, or the 11px caps label when only one view applies |
| Close button      | `RButton icon variant="text"` 40×40px, radius 8px                                                                                       | no counterpart                                                                        | 32px (`size="small"`) so the header reads as a label row, not a toolbar                                      |
| Body padding      | game details `12px`; collection details `12px` block, `16px` inline                                                                     | `14px`, flex column, `gap: 12px` to `14px`                                            | `14px` all round, `gap: 12px`                                                                                |

### 5b. Game summary

| Property          | Search2 now                                                                        | Reference                                                                                                                                                                                                                                                       | Token or value to use                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Cover             | `min(160px, 50%)` wide, `aspect-ratio: 3 / 4`, radius 8px, `surface` bg, 48px icon | Stream hero: up to 220px wide, centred, `--r-cover-radius: var(--r-radius-md)`, shadow `0 18px 36px` black 55% + `0 0 0 1px` `border`, blurred primary glow behind                                                                                              | Natural 2:3 cover, radius 8px, the Stream shadow; `cover-placeholder` backing                                 |
| Title             | `h2`, 1.125rem (14.6px), browser bold 700, line-height 1.3, `fg`                   | GameHeader: 38px (`4xl`), 800, line-height 1.1, `letter-spacing: -0.02em`, `fg-heading`, `text-shadow: 0 2px 20px var(--r-color-title-shadow)`. Stream hero title: 14.5px (`lg`), 700, line-height 1.2                                                          | In a 360px panel: `--r-font-size-xl` (17px), 800, line-height 1.1, -0.02em, `fg-heading`, title shadow        |
| Meta line         | platform only: icon 20px, `gap: 8px`, `fg-secondary`, 13px inherited               | platform link (icon 16px, `gap: 6px`, hover `fg`) · release date · regions as `RTag size="small" tone="info"`; row `gap: 10px`, 13.5px, `fg-secondary`; `·` at opacity 0.3                                                                                      | Icon 16px, `gap: 10px`, `·` at 0.3, date, region tags                                                         |
| Region tag        | none                                                                               | `RTag small info`: padding 2px 9px, 11.5px, 500, line-height 1, radius 6px (`chip`), 1px info 40%, bg info 12%, text info 90%; languages use `brand` tone                                                                                                       | `RTag size="small" tone="info"` (regions), `tone="brand"` (languages)                                         |
| Primary action    | "Manage collections" as `RButton variant="text"` with icon, 40px, radius 8px       | Play: `GameActionButton variant="emphasized" with-label`: 44px tall (40px on sm-and-down), pill, padding 0 24px (0 18px small screens), 14px / 600, `#ffffff` bg, `#111117` text, icon 22px, `gap: 8px`; hover `#e6e6e6` + `translateY(-1px)`, press scale 0.96 | White Play pill from `--r-color-overlay-emphasis-*`; secondary actions as 44px `surface` circles, `gap: 10px` |
| Secondary actions | none besides the collections button                                                | circles, `variant="surface"`: bg `surface`, 1px `border-strong`, `fg-secondary`, blur 20px; hover `surface-hover` + `fg`                                                                                                                                        | Collections as a surface circle next to Play                                                                  |
| Section heading   | `h3`, 0.75rem (9.75px), 700, uppercase, `letter-spacing: 0.08em`, `fg-muted`       | Stream panel label: 11px, 600, 0.06em, uppercase, `fg-secondary`                                                                                                                                                                                                | 11px, 600, 0.06em, uppercase, `fg-secondary`                                                                  |
| Summary text      | `fg-secondary`, line-height 1.5, 13px inherited                                    | Stream hint text: 11.5px (`sm`), `fg-muted`, line-height 1.5                                                                                                                                                                                                    | 13px `fg-secondary` is fine for a summary; keep line-height 1.5                                               |
| Block gap         | 12px                                                                               | GameHeader rows `gap: 12px`; actions `margin: 6px 0 4px`                                                                                                                                                                                                        | Already matches                                                                                               |

**Do first**

1. Give the panel the Stream skin: `bg-elevated` with 18px blur, and a 11px / 600 / 0.06em uppercase header label with a 14px icon.
2. Add the white Play pill (44px, `overlay-emphasis-*`) and move Collections to a 44px surface circle beside it.
3. Retype the title: 17px, 800, line-height 1.1, -0.02em, `fg-heading`, title shadow. Drop the `rem` value.
4. Build the meta line: 16px platform icon · date · info `RTag` regions, 13.5px `fg-secondary`, `gap: 10px`.
5. Swap the Game/Collection text buttons for a segmented control, and shrink the close button to 32px.

---

## 6. Collection rows → `components/Collections/CollectionListRow.vue`

Search2's collection details uses `CollectionPickerRow` (from the Manage Collections dialog) for the target collection, a home-made block for smart collections, and `RCheckbox` rows for the games list.

| Property              | Search2 now                                                                                                                 | Reference                                                                                                                      | Token or value to use                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Row height            | picker row: 8px padding around a 56px mosaic (140/188 ratio, about 75px tall), so about 91px                                | `--r-list-row-h` 80px, fixed                                                                                                   | 80px, or 64px thumb + 8px padding (80px)                                       |
| Row padding           | `8px 16px`                                                                                                                  | `0 max(12px, var(--r-list-bleed))`; compact `0 var(--r-row-pad)`                                                               | `0 var(--r-space-3)` in the 360px panel                                        |
| Columns / gap         | `56px 1fr auto 26px`, `gap: 14px`                                                                                           | cover + name in one cell, `gap: 12px`; then kind; then count at end; column gap 12px                                           | `gap: --r-space-3`                                                             |
| Thumb size            | 56px wide, about 75px tall                                                                                                  | 48×64px (`--r-card-art-w-xs` / `-h-xs`)                                                                                        | `--r-card-art-w-xs` × `--r-card-art-h-xs`                                      |
| Thumb radius          | 6px (mosaic `radius="6px"`)                                                                                                 | 4px (`--r-radius-sm`) on the thumb, `overflow: hidden`, bg `surface`                                                           | `--r-radius-sm`                                                                |
| Name                  | 14px, 600, `fg`; light theme `fg` 92%                                                                                       | 13px (`md`), 500, `fg`, one line                                                                                               | `--r-font-size-md`, 500                                                        |
| Count                 | 11.5px, 500, `fg-muted`, tabular, bare number                                                                               | 13px `fg-secondary`, end aligned, `collection.games-count` ("12 games"); compact shows it in the facts line                    | `collection.games-count` in the facts line, 11.5px `fg-muted`                  |
| Kind                  | none (the picker row has no kind)                                                                                           | 16px icon + 10.5px (`xs`), 700, uppercase, `letter-spacing: 0.05em`, `fg-muted`; smart `brand-accent`, virtual `brand-primary` | Compact facts: 13px icon + kind label + `·` + count, 11.5px `fg-muted`         |
| Public badge          | `PublicBadge` at top 4px / left 4px                                                                                         | same                                                                                                                           | Already matches                                                                |
| Membership tick       | 26px circle, 1px `surface-hover` border; checked fills `brand-primary`, partial 25% fill with a dash; icon 14px             | none (index rows navigate)                                                                                                     | Keep; it is Search2's action. Consider the `RCheckbox` circle `sm` look        |
| Divider               | none                                                                                                                        | 1px `border` bottom, none on the last row                                                                                      | Add                                                                            |
| Hover                 | `bg-elevated`; light theme `fg` 5%                                                                                          | `bg-elevated`, transition 150ms                                                                                                | Already close                                                                  |
| Checked / selected bg | primary 8%, hover 14%; partial 4% / 10%                                                                                     | none                                                                                                                           | Keep for the picker                                                            |
| Focus                 | none beyond the global ring                                                                                                 | inset 2px `brand-primary` + `bg-elevated`                                                                                      | Inset 2px `brand-primary` on the row                                           |
| Smart block cover     | 56px mosaic, radius 6px                                                                                                     | 48×64px thumb, radius 4px                                                                                                      | Same thumb as the regular row                                                  |
| Smart block type      | name `h3` 0.9375rem (12.2px) bold; summary 0.8125rem (10.6px) `fg-muted`                                                    | name 13px 500 `fg`; facts 11.5px `fg-muted`                                                                                    | `--r-font-size-md` 500 and `--r-font-size-sm` `fg-muted`                       |
| Panel title block     | eyebrow 0.75rem (9.75px) `fg-muted`; title `h2` 1rem (13px) bold                                                            | Stream panel label (see 5a)                                                                                                    | 11px / 600 / 0.06em uppercase label; title at `--r-font-size-lg` 700           |
| Game rows             | `RCheckbox` md (18px square box, radius 4px) with 13px `fg-secondary` label and 10.5px `fg-muted` subtitle; list `gap: 2px` | the small tile (section 2) or `GameFactTile` anatomy                                                                           | Reuse the Search2 small tile with a 16px circle `RCheckbox` like the list rows |

**Do first**

1. Thumb 48×64px with 4px radius, row height 80px, 1px `border` divider.
2. Name at 13px / 500; count and kind in a 11.5px `fg-muted` facts line with the kind icon.
3. Replace the `rem` sizes in the title block and smart block with tokens.
4. Make the games list look like the small tile, with circle ticks, not square checkbox rows.
5. Add the inset 2px `brand-primary` focus on rows.

---

## 7. Selection bar → `components/Gallery/SelectionBar.vue`

Search2 has no selection bar yet. These are the values a lookalike should copy. Geometry constants live in `components/Gallery/selectionBarOutline.ts`.

| Part                  | Property                | Value                                                                                                                                                |
| --------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root `.selection-bar` | Position                | `position: fixed`, `left: 50%`, `transform: translateX(-50%)`, `bottom: max(24px, var(--r-safe-b))`                                                  |
|                       | Position on sm-and-down | `bottom: calc(var(--r-bottom-nav-h) + 8px + var(--r-safe-b))` (8px above the 80px tab bar)                                                           |
|                       | z-index                 | 101 (above the bottom tab bar at 99, below dialogs at 2400)                                                                                          |
|                       | Shape / shadow          | `border-radius: var(--r-radius-pill)`, `box-shadow: 0 12px 32px` black 32% (on the root, so it covers bar and notch)                                 |
|                       | Show / hide             | `opacity` 0 → 1 over `--r-motion-med` (220ms) `--r-motion-ease-out`; `pointer-events: none` and `inert` while hidden; no motion under reduced motion |
| Outline               | Stroke                  | one SVG path around bar, notch and fillets; `stroke: var(--r-color-brand-primary)`, `stroke-width: 1`, no fill, z-index 3                            |
| Panel (`RToolbar`)    | Density                 | `compact`: height 48px, `padding: 0 12px`, `gap: 10px`                                                                                               |
|                       | Shape                   | `rounded="full"` (999px), `flat` (no bottom border)                                                                                                  |
|                       | Surface                 | `--r-toolbar-color: var(--r-color-panel)`, `backdrop-filter: blur(18px) saturate(140%)`, z-index 2                                                   |
|                       | Width cap               | `max-width: calc(100vw - 16px)`                                                                                                                      |
|                       | Regions                 | prepend and append `gap: 4px`; body has no gap (buttons sit edge to edge); a flex spacer pushes append to the right edge                             |
|                       | On xs                   | `gap: 2px`, `padding: 0 6px`                                                                                                                         |
| Buttons               | Kind                    | `RButton icon variant="text"`, default size: 40×40px, radius 8px (`rounded` default `md`), icon 18px                                                 |
|                       | States                  | hover overlay currentColor 10% (mouse only), press 18%, ripple 550ms; disabled opacity 0.55                                                          |
|                       | Colours                 | default `fg`; favourite turns `color="primary"` when every pick is a favourite; delete is `color="danger"`                                           |
|                       | Order                   | select-all (prepend) · divider · download · favourite · status menu · collections · refresh · delete · clear (append)                                |
|                       | Labels                  | each wrapped in `RTooltip`; the status menu opens upward (`location="top"`, offset 8px, 240px wide)                                                  |
| Divider               | Look                    | `RDivider vertical`: 1px `--r-color-border`, stretches to the bar height                                                                             |
| Notch (count)         | Position                | absolute, `left: 50%`, `translateX(-50%)`, `bottom: calc(100% - 6px)` (6px overlap into the bar), z-index 1                                          |
|                       | Box                     | `padding: 9px 16px 13px`, `border-radius: 14px 14px 0 0` (`NOTCH_RADIUS_PX`), square foot                                                            |
|                       | Fillets                 | 12px (`FILLET_PX`) radial-gradient pseudo-elements each side, `bottom: 6px`, 1px tuck under the notch                                                |
|                       | Surface                 | `background: var(--r-color-panel)`, `backdrop-filter: blur(18px) saturate(140%)`                                                                     |
|                       | Type                    | 13px (`md`), 600, tabular figures, line-height 1, `fg`                                                                                               |
|                       | A11y                    | `role="img"` with `gallery.selection-n-selected`; not a live region (the count rolls per frame)                                                      |

Notes for a Search2 lookalike:

- `position: fixed` centres on the viewport, not on the games area. With the advanced search and details columns open, centre it on the games waypoint instead (absolute inside it), and keep z-index under the panels' overlays on sm-and-down.
- The notch, fillets and outline are three pieces that must share `--r-color-panel` and the same blur, or a seam shows.

**Do first**

1. Copy the 48px pill on `--r-color-panel` with 18px blur and saturate 140%, and the root shadow `0 12px 32px` black 32%.
2. Copy the notch: 9px 16px 13px padding, 14px top radius, 12px fillets, 6px overlap, 13px / 600 tabular count.
3. 40px text icon buttons with tooltips, a 1px vertical divider after select-all, clear on the far right.
4. One 1px `brand-primary` outline around the whole silhouette.
5. Fade with `opacity` over 220ms; anchor to the games area rather than the viewport.

---

## Side findings (not visual, found while reading)

- `game-details.container.vue` and `collection-details.container.view.ts` still use `gallery.pick-a-game-first`, but `Search2.tasks.notes.md` records that key as removed from all 21 locales. The empty state will show the raw key.
- Search2 sets type in `rem` in five places (`game-details.container.css`, `collection-details.container.css`). With `rem` at 13px these render 2px to 3px smaller than intended.
