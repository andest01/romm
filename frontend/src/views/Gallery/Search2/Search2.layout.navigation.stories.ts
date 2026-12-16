import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { useEventListener } from "@vueuse/core";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  computed,
  defineComponent,
  h,
  markRaw,
  nextTick,
  ref,
  useTemplateRef,
  watchPostEffect,
  type CSSProperties,
  type PropType,
} from "vue";
import { useBreakpoint } from "@/composables/useBreakpoint";
import { moveFocus, useSpatialNav } from "@/composables/useSpatialNav";
import { startViewTransition } from "@/plugins/transition";
import { focusFromInput } from "@/utils/autofocus";
import {
  ARROW_DIRECTIONS,
  FOCUSABLE_SELECTOR,
  type SpatialDirection,
} from "@/utils/spatialNav";
import {
  SEARCH2_WAYPOINTS,
  type Search2LayoutProps,
  type Search2LayoutStatus,
  type Search2Waypoint,
} from "./Search2.layout";
import Search2Layout from "./Search2.layout.vue";
import {
  SEARCH2_NAVIGATION_AREA_NAMES,
  search2NavigationBackStep,
  search2NavigationGridAreas,
  search2NavigationMatrixFor,
  search2NavigationNeighbor,
  search2NavigationNeighbors,
  search2NavigationOrder,
  type Search2NavigationBackStep,
  type Search2NavigationLastRung,
} from "./Search2.navigation";
import { SEARCH2_WAYPOINT_ATTRIBUTE } from "./Search2.waypoints";

const FILTERS = [
  "Platform",
  "Genre",
  "Year",
  "Rating",
  "Region",
  "Players",
] as const;

const GAME_COUNT = 12;

const BACK_LABELS = {
  closeAdvancedSearch: "Close filters",
  closeDetails: "Close details",
  toQuery: "To search",
  clearQuery: "Clear search",
  leave: "Leave page",
  stay: "Nothing further",
} as const satisfies Record<Search2NavigationBackStep, string>;

const LAB_DETAILS = {
  gameDetails: markRaw(() => h("p", "game details")),
  collectionDetails: markRaw(() => h("p", "collection details")),
} as const satisfies Search2LayoutProps["details"];

const A_LABELS = {
  query: "Type",
  advancedSearch: "Toggle",
  games: "Open",
  details: "Play",
} as const satisfies Record<Search2Waypoint, string>;

const X_LABELS = {
  query: "Clear",
  advancedSearch: "Reset",
  games: "Shuffle",
  details: "Favorite",
} as const satisfies Record<Search2Waypoint, string>;

const WALL_NUDGE = {
  up: [0, -4],
  down: [0, 4],
  left: [-4, 0],
  right: [4, 0],
} as const satisfies Record<SpatialDirection, readonly [number, number]>;

type Search2NavigationLabEngine = "script" | "focusgroup";

const NAV_AREA_ATTRIBUTE = "data-nav-area";

const NAV_DIRECTION_ATTRIBUTES = {
  up: "data-nav-up",
  down: "data-nav-down",
  left: "data-nav-left",
  right: "data-nav-right",
} as const satisfies Record<SpatialDirection, string>;

const NAV_DIRECTIONS = Object.keys(NAV_DIRECTION_ATTRIBUTES).filter(
  (direction): direction is SpatialDirection =>
    direction in NAV_DIRECTION_ATTRIBUTES,
);

type VirtualControl = SpatialDirection | "a" | "b" | "x" | "y" | "lt" | "rt";

const VIRTUAL_PAD: readonly { control: VirtualControl; label: string }[] = [
  { control: "lt", label: "LT" },
  { control: "up", label: "↑" },
  { control: "rt", label: "RT" },
  { control: "left", label: "←" },
  { control: "down", label: "↓" },
  { control: "right", label: "→" },
  { control: "y", label: "Y" },
  { control: "x", label: "X" },
  { control: "b", label: "B" },
  { control: "a", label: "A" },
];

const VIRTUAL_KEYS = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  b: "Escape",
} as const;

function isSearch2Waypoint(
  value: string | null | undefined,
): value is Search2Waypoint {
  return SEARCH2_WAYPOINTS.some((waypoint) => waypoint === value);
}

function labelOf(el: Element | null): string {
  if (!el) return "nothing";
  return (
    el.getAttribute("aria-label") ??
    el.textContent?.trim() ??
    el.getAttribute(SEARCH2_WAYPOINT_ATTRIBUTE) ??
    "something"
  );
}

function rumble() {
  for (const pad of navigator.getGamepads?.() ?? []) {
    void pad?.vibrationActuator
      ?.playEffect("dual-rumble", {
        duration: 60,
        strongMagnitude: 0.4,
        weakMagnitude: 0.2,
      })
      .catch(() => undefined);
  }
}

const areaStyle: CSSProperties = {
  display: "flex",
  gap: "var(--r-space-2)",
  padding: "var(--r-space-3)",
  border: "1px dashed var(--r-color-border)",
  color: "var(--r-color-fg)",
};

const tileStyle: CSSProperties = {
  minHeight: "56px",
};

const Search2NavigationLab = defineComponent({
  name: "Search2NavigationLab",
  components: { Search2Layout },
  props: {
    label: { type: String, default: "Declared navigation" },
    testid: { type: String, default: "lab" },
    height: { type: String, default: "100vh" },
    initialStatus: {
      type: String as PropType<Search2LayoutStatus>,
      default: "revealed",
    },
    lastRung: {
      type: String as PropType<Search2NavigationLastRung>,
      default: "stay",
    },
    declared: { type: Boolean, default: true },
    engine: {
      type: String as PropType<Search2NavigationLabEngine>,
      default: "script",
    },
    entry: { type: Boolean, default: false },
    emptyGames: { type: Boolean, default: false },
    pad: { type: Boolean, default: false },
    prompts: { type: Boolean, default: false },
    glide: { type: Boolean, default: false },
  },
  setup(props) {
    const root = useTemplateRef<HTMLElement>("root");
    const status = ref<Search2LayoutStatus>(props.initialStatus);
    const queryText = ref("");
    const inSearchField = ref(false);
    const order = ref(Array.from({ length: GAME_COUNT }, (_, i) => i + 1));
    const epoch = ref(0);
    const current = ref<Search2Waypoint | null>(null);
    const cameFrom = ref<Search2Waypoint | null>(null);
    const focused = ref("nothing");
    const log = ref<string[]>([]);
    const memory = new Map<Search2Waypoint, string | HTMLElement>();
    const { xs } = useBreakpoint();

    if (!props.declared) useSpatialNav().install();

    const coversGames = computed(() => xs.value && status.value === "revealed");
    const matrix = computed(() =>
      search2NavigationMatrixFor({
        cover: coversGames.value ? "advancedSearch" : "none",
        advancedSearchShown: status.value === "revealed",
        detailsRevealed: false,
      }),
    );
    const matrixOrder = computed(() => search2NavigationOrder(matrix.value));
    const backStep = computed(() =>
      search2NavigationBackStep({
        waypoint: current.value,
        inSearchField: inSearchField.value,
        queryText: queryText.value,
        lastRung: props.lastRung,
      }),
    );
    const promptItems = computed(() => {
      const area = current.value ?? "query";
      return [
        ["✥", "Move"],
        ["A", A_LABELS[area]],
        ["B", BACK_LABELS[backStep.value]],
        ["X", X_LABELS[area]],
        ["Y", status.value === "revealed" ? "Hide filters" : "Filters"],
        ["LT / RT", "Areas"],
      ] as const;
    });

    function say(line: string) {
      log.value = [line, ...log.value].slice(0, 6);
    }

    function areaEl(waypoint: Search2Waypoint): HTMLElement | null {
      return (
        root.value?.querySelector<HTMLElement>(
          `[${SEARCH2_WAYPOINT_ATTRIBUTE}="${waypoint}"]`,
        ) ?? null
      );
    }

    function areaOf(el: Element | null): Search2Waypoint | null {
      const value = el
        ?.closest(`[${SEARCH2_WAYPOINT_ATTRIBUTE}]`)
        ?.getAttribute(SEARCH2_WAYPOINT_ATTRIBUTE);
      return isSearch2Waypoint(value) ? value : null;
    }

    function frameOf(waypoint: Search2Waypoint | null): HTMLElement | null {
      if (!waypoint) return null;
      const next = areaEl(waypoint)?.nextElementSibling;
      return next instanceof HTMLElement &&
        next.classList.contains("search2-layout__frame")
        ? next
        : null;
    }

    function controlsIn(el: HTMLElement): HTMLElement[] {
      return Array.from(
        el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((control) => control.getClientRects().length > 0);
    }

    function entryTarget(waypoint: Search2Waypoint): HTMLElement | null {
      const el = areaEl(waypoint);
      if (!el) return null;
      const remembered = memory.get(waypoint);
      if (typeof remembered === "string") {
        const byKey = el.querySelector<HTMLElement>(
          `[data-focus-key="${remembered}"]`,
        );
        if (byKey) return byKey;
      } else if (remembered?.isConnected && el.contains(remembered)) {
        return remembered;
      }
      return (
        el.querySelector<HTMLElement>("[data-search2-entry]") ??
        controlsIn(el)[0] ??
        el
      );
    }

    function enter(waypoint: Search2Waypoint, line: string) {
      const target = entryTarget(waypoint);
      if (!target) return;
      say(line);
      if (!props.glide) {
        focusFromInput(target);
        return;
      }
      const from = frameOf(current.value);
      const to = frameOf(waypoint);
      if (from) from.style.viewTransitionName = "search2-lab-frame";
      void startViewTransition(() => {
        if (from) from.style.viewTransitionName = "";
        focusFromInput(target);
        if (to) {
          to.style.transition = "none";
          to.style.viewTransitionName = "search2-lab-frame";
        }
        return Promise.resolve();
      }).finished.finally(() => {
        if (to) {
          to.style.viewTransitionName = "";
          to.style.transition = "";
        }
      });
    }

    function wall(waypoint: Search2Waypoint, direction: SpatialDirection) {
      say(`wall: ${direction} from ${waypoint}`);
      rumble();
      const frame = frameOf(waypoint);
      if (!frame || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      const [x, y] = WALL_NUDGE[direction];
      frame.animate(
        [
          { translate: "0 0" },
          { translate: `${x}px ${y}px` },
          { translate: "0 0" },
        ],
        { duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }

    function onBack(event: KeyboardEvent) {
      if (!props.declared) return;
      const step = backStep.value;
      say(`B: ${BACK_LABELS[step]}`);
      if (step === "closeAdvancedSearch" || step === "closeDetails") return;
      event.preventDefault();
      if (step === "toQuery") enter("query", "back to the search box");
      else if (step === "clearQuery") queryText.value = "";
      else if (step === "leave") say("would leave the page: router.back()");
      else wall("query", "up");
    }

    watchPostEffect(() => {
      if (props.engine !== "focusgroup") return;
      const present = matrixOrder.value;
      for (const waypoint of SEARCH2_WAYPOINTS) {
        const el = areaEl(waypoint);
        if (!el) continue;
        el.setAttribute(NAV_AREA_ATTRIBUTE, waypoint);
        for (const direction of NAV_DIRECTIONS) {
          const names = present.includes(waypoint)
            ? search2NavigationNeighbors(matrix.value, waypoint, direction)
            : [];
          if (names.length > 0) {
            el.setAttribute(
              NAV_DIRECTION_ATTRIBUTES[direction],
              names.join(" "),
            );
          } else {
            el.removeAttribute(NAV_DIRECTION_ATTRIBUTES[direction]);
          }
        }
      }
    });

    let pendingCross: {
      from: HTMLElement;
      area: HTMLElement;
      direction: SpatialDirection;
    } | null = null;

    function crossDeclared(area: HTMLElement, direction: SpatialDirection) {
      const from = area.getAttribute(NAV_AREA_ATTRIBUTE);
      if (!isSearch2Waypoint(from)) return;
      const names = (
        area.getAttribute(NAV_DIRECTION_ATTRIBUTES[direction]) ?? ""
      )
        .split(" ")
        .filter(isSearch2Waypoint);
      const next =
        cameFrom.value && names.includes(cameFrom.value)
          ? cameFrom.value
          : names[0];
      if (next) enter(next, `crossed ${from} → ${next}`);
      else wall(from, direction);
    }

    function onArrowDeclared(
      event: KeyboardEvent,
      active: HTMLElement,
      direction: SpatialDirection,
    ) {
      const area = active.closest<HTMLElement>(`[${NAV_AREA_ATTRIBUTE}]`);
      const waypoint = area?.getAttribute(NAV_AREA_ATTRIBUTE);
      if (!area || !isSearch2Waypoint(waypoint)) return;
      if (active === area) {
        event.preventDefault();
        const target = entryTarget(waypoint);
        if (target && target !== area) enter(waypoint, `into ${waypoint}`);
        else crossDeclared(area, direction);
        return;
      }
      if (event.isTrusted && active.closest("[focusgroup]")) {
        pendingCross = { from: active, area, direction };
        return;
      }
      event.preventDefault();
      if (moveFocus(active, direction, area)) return;
      crossDeclared(area, direction);
    }

    function onKeyup() {
      const waiting = pendingCross;
      pendingCross = null;
      if (!waiting || document.activeElement !== waiting.from) return;
      if (moveFocus(waiting.from, waiting.direction, waiting.area)) return;
      crossDeclared(waiting.area, waiting.direction);
    }

    function onKeydown(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") {
        onBack(event);
        return;
      }
      const direction = ARROW_DIRECTIONS[event.key];
      if (!direction || event.shiftKey || !props.declared) return;
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) return;
      if (
        active instanceof HTMLInputElement &&
        (direction === "left" || direction === "right")
      ) {
        return;
      }
      if (props.engine === "focusgroup") {
        onArrowDeclared(event, active, direction);
        return;
      }
      const area = areaOf(active);
      const el = area ? areaEl(area) : null;
      if (!area || !el) return;
      event.preventDefault();
      if (active === el) {
        const target = entryTarget(area);
        if (target && target !== el) {
          enter(area, `into ${area}`);
          return;
        }
      } else if (moveFocus(active, direction, el)) {
        return;
      }
      const next = search2NavigationNeighbor(
        matrix.value,
        area,
        direction,
        cameFrom.value,
      );
      if (next) enter(next, `crossed ${area} → ${next}`);
      else wall(area, direction);
    }

    function onFocusin(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      focused.value = labelOf(target);
      inSearchField.value =
        target instanceof HTMLInputElement && target.type === "search";
      const area = areaOf(target);
      if (!area) return;
      if (area !== current.value) {
        cameFrom.value = current.value;
        current.value = area;
      }
      if (target === areaEl(area)) return;
      const key = target
        .closest("[data-focus-key]")
        ?.getAttribute("data-focus-key");
      memory.set(area, key ?? target);
    }

    async function toggleAdvancedSearch() {
      const wasInside = current.value === "advancedSearch";
      status.value = status.value === "revealed" ? "hidden" : "revealed";
      say(`filters ${status.value}`);
      await nextTick();
      if (status.value === "revealed") {
        enter("advancedSearch", "into filters");
      } else if (wasInside) {
        const back =
          cameFrom.value && cameFrom.value !== "advancedSearch"
            ? cameFrom.value
            : "games";
        enter(back, `back from filters to ${back}`);
      }
    }

    function closeAdvancedSearch() {
      status.value = "hidden";
      say("layout asked to close filters");
    }

    async function shuffle() {
      const wasInGames = current.value === "games";
      order.value = [...order.value].reverse();
      epoch.value += 1;
      say("games reloaded in a new order");
      await nextTick();
      if (wasInGames) enter("games", "kept your place after the reload");
    }

    function areaAction(waypoint: Search2Waypoint | null) {
      if (waypoint === "games") void shuffle();
      else if (waypoint === "query") queryText.value = "";
      else if (waypoint === "advancedSearch") say("filters reset");
    }

    useEventListener(window, "gamepad:buttondown", (event) => {
      if (!root.value?.contains(document.activeElement)) return;
      if (event.detail.name === "y") void toggleAdvancedSearch();
      if (event.detail.name === "x") areaAction(current.value);
    });

    function press(control: VirtualControl) {
      document.documentElement.dataset.input = "pad";
      const active = document.activeElement;
      if (!(active instanceof HTMLElement) || !root.value?.contains(active)) {
        enter(current.value ?? "query", "the pad landed in the layout");
        return;
      }
      if (control === "a") {
        active.click();
        return;
      }
      if (
        control === "up" ||
        control === "down" ||
        control === "left" ||
        control === "right" ||
        control === "b"
      ) {
        active.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: VIRTUAL_KEYS[control],
            bubbles: true,
            cancelable: true,
          }),
        );
        return;
      }
      window.dispatchEvent(
        new CustomEvent("gamepad:buttondown", {
          detail: { index: 0, name: control },
        }),
      );
    }

    const QueryArea = markRaw(
      defineComponent({
        setup: () => () =>
          h("div", { style: { ...areaStyle, alignItems: "center" } }, [
            h("input", {
              type: "search",
              "aria-label": "Search games",
              placeholder: "Search games",
              value: queryText.value,
              style: { flex: "1" },
              onInput: (event: Event) => {
                if (event.target instanceof HTMLInputElement) {
                  queryText.value = event.target.value;
                }
              },
            }),
            h(
              "span",
              {
                focusgroup:
                  props.engine === "focusgroup" ? "toolbar nowrap" : undefined,
                "aria-label":
                  props.engine === "focusgroup" ? "Search actions" : undefined,
                style: { display: "flex", gap: "var(--r-space-2)" },
              },
              [
                h(
                  "button",
                  {
                    type: "button",
                    onClick: () => void toggleAdvancedSearch(),
                  },
                  status.value === "revealed" ? "Hide filters" : "Filters",
                ),
                h("button", { type: "button" }, "Help"),
              ],
            ),
          ]),
      }),
    );

    const AdvancedSearchArea = markRaw(
      defineComponent({
        setup: () => () =>
          h(
            "div",
            {
              focusgroup:
                props.engine === "focusgroup"
                  ? "toolbar block nowrap"
                  : undefined,
              "aria-label":
                props.engine === "focusgroup" ? "Filters" : undefined,
              style: { ...areaStyle, flexDirection: "column" },
            },
            [
              ...FILTERS.map((filter) =>
                h("button", { key: filter, type: "button" }, filter),
              ),
              h(
                "button",
                {
                  type: "button",
                  style: { marginTop: "auto" },
                  onClick: () => say("filters reset"),
                },
                "Reset",
              ),
            ],
          ),
      }),
    );

    const GamesArea = markRaw(
      defineComponent({
        setup: () => () =>
          h(
            "div",
            {
              style: {
                ...areaStyle,
                flexDirection: "column",
                overflow: "auto",
              },
            },
            props.emptyGames
              ? [h("p", { style: { margin: "auto" } }, "No games match.")]
              : [
                  h(
                    "div",
                    { style: { display: "flex", gap: "var(--r-space-2)" } },
                    [
                      h("button", { type: "button" }, "Sort"),
                      h(
                        "button",
                        { type: "button", onClick: () => void shuffle() },
                        "Shuffle",
                      ),
                    ],
                  ),
                  h(
                    "div",
                    {
                      style: {
                        display: "grid",
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                        gap: "var(--r-space-2)",
                      },
                    },
                    order.value.map((n) =>
                      h(
                        "button",
                        {
                          key: `${n}-${epoch.value}`,
                          type: "button",
                          style: tileStyle,
                          "data-focus-key": `rom-${n}`,
                          "data-search2-entry":
                            props.entry && n === order.value[0]
                              ? ""
                              : undefined,
                          onClick: () => say(`opened Game ${n}`),
                        },
                        `Game ${n}`,
                      ),
                    ),
                  ),
                ],
          ),
      }),
    );

    const labStyle = computed<CSSProperties>(() => ({
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr) 240px",
      gridTemplateRows: props.prompts
        ? "minmax(0, 1fr) auto"
        : "minmax(0, 1fr)",
      height: props.height,
      color: "var(--r-color-fg)",
      background: "var(--r-color-bg)",
    }));

    const hudStyle: CSSProperties = {
      display: "flex",
      flexDirection: "column",
      gap: "var(--r-space-2)",
      padding: "var(--r-space-3)",
      borderInlineStart: "1px solid var(--r-color-border)",
      fontSize: "13px",
      overflow: "auto",
    };

    const matrixStyle = computed<CSSProperties>(() => ({
      display: "grid",
      gridTemplateAreas: search2NavigationGridAreas(matrix.value),
      gap: "2px",
      minHeight: "72px",
    }));

    function cellStyle(waypoint: Search2Waypoint): CSSProperties {
      const lit = waypoint === current.value;
      return {
        gridArea: SEARCH2_NAVIGATION_AREA_NAMES[waypoint],
        display: "grid",
        placeItems: "center",
        fontSize: "11px",
        border: "1px solid var(--r-color-border)",
        background: lit
          ? "color-mix(in srgb, var(--r-color-brand-primary) 40%, transparent)"
          : "transparent",
      };
    }

    const padStyle: CSSProperties = {
      display: "grid",
      gridTemplateColumns: "repeat(3, 1fr)",
      gap: "4px",
      marginTop: "auto",
    };

    const promptStyle: CSSProperties = {
      gridColumn: "1 / -1",
      display: "flex",
      flexWrap: "wrap",
      gap: "var(--r-space-4)",
      padding: "var(--r-space-2) var(--r-space-3)",
      borderBlockStart: "1px solid var(--r-color-border)",
      fontSize: "13px",
    };

    return {
      status,
      queryText,
      current,
      focused,
      log,
      backStep,
      matrixOrder,
      promptItems,
      QueryArea,
      AdvancedSearchArea,
      GamesArea,
      labStyle,
      hudStyle,
      matrixStyle,
      cellStyle,
      padStyle,
      promptStyle,
      VIRTUAL_PAD,
      BACK_LABELS,
      LAB_DETAILS,
      press,
      onKeydown,
      onKeyup,
      onFocusin,
      closeAdvancedSearch,
      toggleAdvancedSearch,
      onWaypoint: (waypoint: Search2Waypoint) =>
        say(`F6 / LT / RT arrived at ${waypoint}`),
    };
  },
  template: `
    <div ref="root" :data-testid="testid" :style="labStyle" @keydown="onKeydown" @keyup="onKeyup" @focusin="onFocusin">
      <Search2Layout
        :query="QueryArea"
        :advanced-search="AdvancedSearchArea"
        :games="GamesArea"
        :advanced-search-status="status"
        :details="LAB_DETAILS"
        selected-detail="gameDetails"
        details-status="hidden"
        :query-text="queryText"
        @clear-query="queryText = ''"
        @waypoint="onWaypoint"
        @close-advanced-search="closeAdvancedSearch"
        @toggle-advanced-search="toggleAdvancedSearch"
      />
      <div :style="hudStyle" :aria-label="label + ' HUD'" role="group">
        <strong>{{ label }}</strong>
        <div :style="matrixStyle" aria-hidden="true">
          <span v-for="waypoint in matrixOrder" :key="waypoint" :style="cellStyle(waypoint)">{{ waypoint }}</span>
        </div>
        <span data-testid="lab-area">Area: {{ current ?? "none" }}</span>
        <span data-testid="lab-focus">Focused: {{ focused }}</span>
        <span data-testid="lab-back">B will: {{ BACK_LABELS[backStep] }}</span>
        <ol data-testid="lab-log" style="margin: 0; padding-inline-start: 1.2em">
          <li v-for="(line, index) in log" :key="index + line">{{ line }}</li>
        </ol>
        <div v-if="pad" :style="padStyle" role="group" aria-label="Virtual pad">
          <button
            v-for="key in VIRTUAL_PAD"
            :key="key.control"
            type="button"
            tabindex="-1"
            @pointerdown.prevent
            @click="press(key.control)"
          >{{ key.label }}</button>
        </div>
      </div>
      <div v-if="prompts" data-testid="lab-prompts" :style="promptStyle">
        <span v-for="[button, action] in promptItems" :key="button"><strong>{{ button }}</strong> {{ action }}</span>
      </div>
    </div>`,
});

const withInput = async (
  input: "mouse" | "key" | "pad",
  run: () => Promise<void>,
) => {
  const html = document.documentElement;
  const previous = html.dataset.input;
  html.dataset.input = input;
  try {
    await run();
  } finally {
    if (previous === undefined) delete html.dataset.input;
    else html.dataset.input = previous;
  }
};

interface LabKeyboard {
  keyboard: (text: string) => Promise<unknown>;
  type: (element: HTMLElement, text: string) => Promise<unknown>;
}

const labKeyboard: Promise<LabKeyboard> = import("vitest/browser")
  .then(({ userEvent: trusted }): LabKeyboard => trusted)
  .catch((): LabKeyboard => userEvent);

const keyboard = async (text: string) => (await labKeyboard).keyboard(text);

const typeInto = async (element: HTMLElement, text: string) =>
  (await labKeyboard).type(element, text);

const padButton = (name: "lt" | "rt" | "x" | "y") =>
  window.dispatchEvent(
    new CustomEvent("gamepad:buttondown", { detail: { index: 0, name } }),
  );

const focusOn = (el: HTMLElement) => focusFromInput(el);

const hud = (canvas: ReturnType<typeof within>, testid: string, text: string) =>
  waitFor(() => expect(canvas.getByTestId(testid)).toHaveTextContent(text));

const describe = (story: string) => ({ docs: { description: { story } } });

const meta: Meta<typeof Search2NavigationLab> = {
  title: "Search2/Search2.layout/test/Navigation",
  component: Search2NavigationLab,
  globals: { input: "live", viewport: { value: "rommDesktopMd" } },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Lo-fi experiments for Search2's navigation contract. The real Search2 layout with placeholder areas; the lab prototypes declared neighbors, area memory, walls, the back ladder and Y. See Search2.navigation.notes.md.",
      },
    },
  },
  args: {
    initialStatus: "revealed",
    lastRung: "stay",
    engine: "script",
    entry: false,
    emptyGames: false,
    pad: false,
    prompts: false,
    glide: false,
  },
  argTypes: {
    initialStatus: { control: "inline-radio", options: ["revealed", "hidden"] },
    lastRung: { control: "inline-radio", options: ["stay", "leave"] },
    declared: { control: false },
    engine: { control: "inline-radio", options: ["script", "focusgroup"] },
    label: { control: false },
    testid: { control: false },
    height: { control: false },
  },
  render: (args) => ({
    components: { Search2NavigationLab },
    setup: () => ({ args }),
    template: `<Search2NavigationLab v-bind="args" />`,
  }),
};

export default meta;
type Story = StoryObj<typeof Search2NavigationLab>;

export const AreaMap: Story = {
  parameters: describe(
    "The layout's matrix drawn in the HUD. F6 (or LT / RT) lights each area in reading order.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("key", async () => {
      for (const area of ["query", "advancedSearch", "games"]) {
        await keyboard("{F6}");
        await hud(canvas, "lab-area", area);
      }
    });
  },
};

export const PixelGuessVsDeclared: Story = {
  parameters: {
    ...describe(
      "The same press from the same place. Left: today's pixel-nearest guess. Right: the declared neighbor, the first area beside the full-height filters. Focus Reset in each and press Right.",
    ),
    a11y: { config: { rules: [{ id: "landmark-unique", enabled: false }] } },
  },
  render: (args) => ({
    components: { Search2NavigationLab },
    setup: () => ({ args }),
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">
        <Search2NavigationLab testid="lab-guess" label="Pixel guess (today)" :declared="false" height="560px" />
        <Search2NavigationLab testid="lab-declared" label="Declared neighbors" :engine="args.engine" height="560px" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const guess = within(canvas.getByTestId("lab-guess"));
    const declared = within(canvas.getByTestId("lab-declared"));
    await withInput("key", async () => {
      focusOn(declared.getByRole("button", { name: "Reset" }));
      await keyboard("{ArrowRight}");
      await expect(declared.getByRole("searchbox")).toHaveFocus();
      focusOn(guess.getByRole("button", { name: "Reset" }));
      await keyboard("{ArrowRight}");
      await expect(guess.getByRole("searchbox")).not.toHaveFocus();
    });
  },
};

export const DeclaredNeighbors: Story = {
  parameters: describe(
    "The filters run the full height. Right from any filter lands in the search box first, down from there lands in the games, and left from the games returns to the filters. Up from the filters reaches the panel's close, and up from there is a wall.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const games = canvas.getByRole("region", { name: "Games" });
    const filters = canvas.getByRole("complementary", {
      name: "Advanced search",
    });
    await withInput("key", async () => {
      focusOn(canvas.getByRole("button", { name: "Year" }));
      await keyboard("{ArrowRight}");
      await expect(canvas.getByRole("searchbox")).toHaveFocus();
      await keyboard("{ArrowDown}");
      await expect(games.contains(document.activeElement)).toBe(true);
      await keyboard("{ArrowLeft}");
      await expect(canvas.getByRole("button", { name: "Year" })).toHaveFocus();
      focusOn(canvas.getByRole("button", { name: "Platform" }));
      await keyboard("{ArrowUp}");
      await expect(
        within(filters).getByRole("button", { name: "Close" }),
      ).toHaveFocus();
      await keyboard("{ArrowUp}");
      await hud(canvas, "lab-log", "wall: up");
    });
  },
};

export const AreaMemory: Story = {
  parameters: describe(
    "Leave the games from Game 9, come back, and land on Game 9 again.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("key", async () => {
      focusOn(canvas.getByRole("button", { name: "Game 9" }));
      await keyboard("{ArrowLeft}");
      await hud(canvas, "lab-area", "advancedSearch");
      await keyboard("{ArrowRight}");
      await expect(
        canvas.getByRole("button", { name: "Game 9" }),
      ).toHaveFocus();
    });
  },
};

export const EntryPoints: Story = {
  args: { entry: true },
  parameters: describe(
    "The first visit lands on the area's data-search2-entry: the first game, not the toolbar.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("key", async () => {
      focusOn(canvas.getByRole("searchbox"));
      await keyboard("{ArrowDown}");
      await expect(
        canvas.getByRole("button", { name: "Game 1" }),
      ).toHaveFocus();
    });
  },
};

export const MemorySurvivesReorder: Story = {
  parameters: describe(
    "X reloads the games in a new order. Your place is kept by data-focus-key, not by position or element.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("pad", async () => {
      focusOn(canvas.getByRole("button", { name: "Game 6" }));
      padButton("x");
      await hud(canvas, "lab-log", "kept your place");
      await expect(document.activeElement).toHaveAttribute(
        "data-focus-key",
        "rom-6",
      );
    });
  },
};

export const Walls: Story = {
  parameters: describe(
    "A press with no neighbor bumps the frame and rumbles a pad. Try Left from the filters or Up from the search box.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("key", async () => {
      const platform = canvas.getByRole("button", { name: "Platform" });
      focusOn(platform);
      await keyboard("{ArrowLeft}");
      await expect(platform).toHaveFocus();
      await hud(canvas, "lab-log", "wall: left");
      focusOn(canvas.getByRole("searchbox"));
      await keyboard("{ArrowUp}");
      await expect(canvas.getByRole("searchbox")).toHaveFocus();
      await hud(canvas, "lab-log", "wall: up");
    });
  },
};

export const BackLadder: Story = {
  args: { lastRung: "leave" },
  parameters: describe(
    "B walks toward home before it leaves: games → search box → clear the text → the last rung. Flip lastRung to compare leave and stay.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const searchbox = canvas.getByRole("searchbox");
    await withInput("key", async () => {
      await typeInto(searchbox, "zelda");
      focusOn(canvas.getByRole("button", { name: "Game 3" }));
      await hud(canvas, "lab-back", "To search");
      await keyboard("{Escape}");
      await expect(searchbox).toHaveFocus();
      await hud(canvas, "lab-back", "Clear search");
      await keyboard("{Escape}");
      await expect(searchbox).toHaveValue("");
      await hud(canvas, "lab-back", "Leave page");
      await keyboard("{Escape}");
      await hud(canvas, "lab-log", "would leave the page");
    });
  },
};

export const YTogglesAdvancedSearch: Story = {
  parameters: describe(
    "Y opens and closes the advanced search from anywhere. Focus goes in when it opens and comes back when it closes.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("pad", async () => {
      focusOn(canvas.getByRole("button", { name: "Game 2" }));
      padButton("y");
      await waitFor(() =>
        expect(
          canvas.queryByRole("complementary", { name: "Advanced search" }),
        ).toBeNull(),
      );
      await expect(
        canvas.getByRole("button", { name: "Game 2" }),
      ).toHaveFocus();
      padButton("y");
      await hud(canvas, "lab-area", "advancedSearch");
      padButton("y");
      await waitFor(() =>
        expect(canvas.getByRole("button", { name: "Game 2" })).toHaveFocus(),
      );
    });
  },
};

export const AdvancedSearchHidden: Story = {
  args: { initialStatus: "hidden" },
  parameters: describe(
    "With the advanced search hidden the matrix has two rows. Left from the games is a wall, not a guess.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await withInput("key", async () => {
      const first = canvas.getByRole("button", { name: "Game 1" });
      focusOn(first);
      await keyboard("{ArrowLeft}");
      await expect(first).toHaveFocus();
      await hud(canvas, "lab-log", "wall: left");
    });
  },
};

export const EmptyArea: Story = {
  args: { emptyGames: true },
  parameters: describe(
    "An area with nothing to focus still takes focus itself, and every direction out of it still works. Nothing traps.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const games = canvas.getByRole("region", { name: "Games" });
    await withInput("key", async () => {
      focusOn(canvas.getByRole("searchbox"));
      await keyboard("{ArrowDown}");
      await expect(games).toHaveFocus();
      await keyboard("{ArrowUp}");
      await expect(canvas.getByRole("searchbox")).toHaveFocus();
      await keyboard("{ArrowDown}");
      await keyboard("{ArrowLeft}");
      await hud(canvas, "lab-area", "advancedSearch");
    });
  },
};

export const PromptBar: Story = {
  args: { prompts: true },
  parameters: describe(
    "A console-style prompt bar for the current area. B's label comes from the back ladder, so it always says what B will do. In the app it shows in pad mode only.",
  ),
};

export const GlidingFrame: Story = {
  args: { glide: true },
  parameters: describe(
    "D-pad crossings glide the focus frame from area to area with a View Transition. Without the API it snaps.",
  ),
};

export const VirtualPad: Story = {
  args: { pad: true, prompts: true, entry: true },
  parameters: describe(
    "The whole lab with an on-screen controller, for anyone without a pad. A real pad works too with the Input toolbar on Live.",
  ),
};

export const PhoneCovered: Story = {
  globals: { viewport: { value: "rommPhoneXs" } },
  parameters: describe(
    "On a phone the advanced search covers the games and the matrix becomes query over filters. B closes the cover before anything else.",
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (!document.documentElement.dataset.bp?.split(" ").includes("xs")) {
      return;
    }
    await withInput("key", async () => {
      focusOn(canvas.getByRole("button", { name: "Platform" }));
      await hud(canvas, "lab-back", "Close filters");
      await keyboard("{Escape}");
      await waitFor(() =>
        expect(
          canvas.queryByRole("complementary", { name: "Advanced search" }),
        ).toBeNull(),
      );
    });
  },
};
