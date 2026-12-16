# Search2 navigation: the back button as a table

> "Overall you have too much custom code when we should use another normal person's system that is well documented for this stuff."

> "don't use xstate but use something else that's kind of common... dumbed it down a bit to make the maintainers kinda get it."

## The pattern

A **transition table**: the most common way to write a state machine without a library. One plain object, one entry per place you can be, each saying what B does there. No generics, no library, nothing to install.

It lives in [Search2.navigation.ts](Search2.navigation.ts) as `SEARCH2_NAVIGATION_BACK_LADDER`.

## The places

Where focus is when you press B. Each name says what it means:

| Place                     | Means                                                            |
| ------------------------- | ---------------------------------------------------------------- |
| `advancedSearchOverGames` | On a phone, the advanced search is open and covers the games     |
| `outsideQuery`            | Focus is in the games or the advanced search, not the search box |
| `inQueryWithText`         | Focus is in the search box and it has text                       |
| `inQueryEmpty`            | Focus is in the search box and it is empty                       |
| `leftPage`                | B left the page; nothing comes after this                        |

## Reading one entry

```ts
outsideQuery: {
  if: { check: "queryHasText", then: { step: "toQuery", goesTo: "inQueryWithText" } },
  otherwise: { step: "toQuery", goesTo: "inQueryEmpty" },
},
```

"When focus is outside the search box and you press B: go to the search box. If it has text you are now in `inQueryWithText`, otherwise in `inQueryEmpty`."

| Word        | Means                                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| `step`      | what B does (the layout turns it into real work: close the panel, focus the box, clear the text, leave or bump) |
| `goesTo`    | the place you are in afterwards                                                                                 |
| `if.check`  | a yes/no question about the page; its answer picks `then` over `otherwise`                                      |
| `otherwise` | what happens when there's no `if`, or its check says no                                                         |

The checks are a second small object, `SEARCH2_NAVIGATION_BACK_CHECKS`: `queryHasText` and `leaveOnLastRung`.

## How it runs

1. `search2NavigationBackPlace(state)` looks at the page (is the advanced search covering the games? where is focus? is there text?) and names the place. The place is worked out on each press, never stored, so it can't go stale.
2. `search2NavigationBackMove(state)` looks the place up in the table and returns the move.
3. The layout runs the move's `step`. The prompt bar shows the same `step` as B's label, so the label can't disagree with what B does.

## What the types check

- Every place has an entry: leave one out of the table and it doesn't compile.
- `goesTo` must be a real place (or `leftPage`).
- `step` must be a step the layout knows how to run.
- `check` must be one of the checks, and every check must be implemented.

## What the tests check

[Search2.navigation.test.ts](Search2.navigation.test.ts):

- each set of facts names the right place;
- each B press goes where the table says;
- after doing the step, the facts really do put you in `goesTo`. That catches a table that lies about where a step leads.

## If a library is wanted later

The table has the same parts every state machine library uses (places as states, B as the event, `check` as a guard, `step` as an action), so it moves to XState or Robot without being redesigned. Adding a dependency was declined for now.

## Forcing layout and navigation into one construct (next)

A page should not build with half its parts. One typed object per page, which the layout consumes:

```ts
interface Search2Area {
  landmark: "search" | "aside" | "section";
  label: string;
  remembersFocus: boolean;
}

interface Search2NavigationPage {
  areas: Record<Search2Waypoint, Search2Area>;
  matrices: Record<"docked" | "hidden" | "covered", Search2NavigationMatrix>;
  back: typeof SEARCH2_NAVIGATION_BACK_LADDER;
}
```

- Leave out an area and it doesn't compile.
- An unknown name in a matrix doesn't compile.
- The layout's area props are typed from the same names, so it can't render without a component for every area.
- Waypoints, landmarks, F6 order, grid areas and `data-nav-*` attributes all come from this one object.
