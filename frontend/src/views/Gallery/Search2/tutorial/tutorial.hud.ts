import { useEventListener } from "@vueuse/core";
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  ref,
  watch,
  type PropType,
} from "vue";
import {
  SEARCH2_NAVIGATION_ENTRY_ATTRIBUTE,
  SEARCH2_NAVIGATION_ENTRY_LADDER,
  SEARCH2_NAVIGATION_ZONE_ATTRIBUTE,
  search2NavigationPath,
  type Search2NavigationEntryRung,
  type Search2NavigationZone,
} from "@/views/Gallery/Search2/Search2.navigation";
import type {
  Search2WaypointEntry,
  Search2Waypoints,
} from "@/views/Gallery/Search2/Search2.waypoints";
import {
  SEARCH2_TUTORIAL_KEY,
  SEARCH2_TUTORIAL_KEY_ORDER,
  SEARCH2_TUTORIAL_STATE_ATTRIBUTE,
  search2TutorialRungKey,
  type Search2TutorialKey,
} from "@/views/Gallery/Search2/tutorial/tutorial.key";

const SEARCH2_TUTORIAL_HUD_KEYS: Readonly<Record<string, string>> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  F6: "F6",
};

const SEARCH2_TUTORIAL_HUD_LOG_SIZE = 8;

const SEARCH2_TUTORIAL_HUD_ZONE_PREFERENCE =
  SEARCH2_NAVIGATION_ENTRY_LADDER.filter(
    (rung): rung is Search2NavigationZone =>
      rung === "content" || rung === "chrome",
  );

type Search2TutorialHudMarkKind = Exclude<Search2TutorialKey, "here" | "wall">;

interface Search2TutorialHudLine<K extends Search2TutorialKey> {
  key: K;
  text: string;
}

interface Search2TutorialHudMark {
  id: string;
  kinds: Search2TutorialHudMarkKind[];
  lines: Search2TutorialHudLine<Search2TutorialHudMarkKind>[];
  box: Record<"left" | "top" | "width" | "height", string>;
}

export const Search2TutorialHud = defineComponent({
  name: "Search2TutorialHud",
  props: {
    waypoints: {
      type: Object as PropType<Search2Waypoints<string> | null>,
      default: null,
    },
    gridAreas: { type: String, default: "" },
    showMatrix: { type: Boolean, default: true },
    showLadder: { type: Boolean, default: true },
    showLog: { type: Boolean, default: true },
    showMarks: { type: Boolean, default: true },
    inlineStates: { type: String, default: "" },
  },
  setup(props) {
    const here = ref<string | null>(null);
    const herePath = ref<string | null>(null);
    const tick = ref(0);
    const rung = ref<Search2NavigationEntryRung | null>(null);
    const log = ref<Search2TutorialHudLine<Search2TutorialKey>[]>([]);
    let events: string[] = [];

    watch(
      () => props.waypoints,
      (waypoints, _, onCleanup) => {
        tick.value++;
        if (!waypoints) return;
        onCleanup(
          waypoints.observe((event) => {
            if (event.kind === "arrived") {
              events.push(`arrived in ${event.waypoint}`);
              return;
            }
            rung.value = event.rung;
            if (event.zone) {
              events.push(
                `entered ${search2NavigationPath(event.waypoint, event.zone)}`,
              );
            }
            events.push(`entry ladder: ${event.rung}`);
          }),
        );
      },
      { immediate: true },
    );

    const write = (key: Search2TutorialKey, text: string) => {
      log.value = [{ key, text }, ...log.value].slice(
        0,
        SEARCH2_TUTORIAL_HUD_LOG_SIZE,
      );
    };

    useEventListener(
      document,
      "keydown",
      (event: KeyboardEvent) => {
        const waypoints = props.waypoints;
        const key = SEARCH2_TUTORIAL_HUD_KEYS[event.key];
        const before = document.activeElement;
        if (!waypoints || !key || waypoints.waypointOf(before) === null) {
          return;
        }
        const from = waypoints.pathOf(before);
        events = [];
        setTimeout(() => {
          const after = document.activeElement;
          const to = waypoints.pathOf(after);
          if (after === before) write("wall", `${key}: wall, nothing that way`);
          else if (events.length > 0) {
            write(
              "lands",
              `${key}: ${from ?? "outside"} → ${to}, ${events.join(", ")}`,
            );
          } else write("zone", `${key}: moved inside ${to}`);
          tick.value++;
        });
      },
      { capture: true },
    );

    useEventListener(document, "focusin", () => {
      const waypoints = props.waypoints;
      if (!waypoints) return;
      here.value = waypoints.waypointOf(document.activeElement);
      herePath.value = waypoints.pathOf(document.activeElement);
      tick.value++;
    });

    const nameOf = (element: HTMLElement | null, area: string) => {
      if (!element) return null;
      if (element === props.waypoints?.elementOf(area)) {
        return "the area itself";
      }
      const labelled =
        element instanceof HTMLInputElement
          ? element.labels?.[0]?.textContent?.trim()
          : undefined;
      return (
        element.getAttribute("aria-label") ||
        labelled ||
        element.textContent?.trim() ||
        element.tagName.toLowerCase()
      );
    };

    const describe = (area: string, entry: Search2WaypointEntry | null) =>
      entry && {
        lands: nameOf(entry.element, area),
        path: search2NavigationPath(area, entry.zone ?? undefined),
        rung: entry.rung,
        key: search2TutorialRungKey(entry.rung),
      };

    const cells = computed(() => {
      void tick.value;
      const waypoints = props.waypoints;
      if (!waypoints) return [];
      const seen = new Set<string>();
      return waypoints.matrix.value.map((row) =>
        row.map((id) => {
          const first = !seen.has(id);
          seen.add(id);
          return {
            id,
            entry: first ? describe(id, waypoints.peek(id)) : null,
          };
        }),
      );
    });

    const inside = computed(() => {
      void tick.value;
      const waypoints = props.waypoints;
      const area = here.value;
      if (!waypoints || area === null) return null;
      return waypoints
        .zonesOf(area)
        .flat()
        .map((zone) => ({
          path: search2NavigationPath(area, zone),
          rank: SEARCH2_TUTORIAL_HUD_ZONE_PREFERENCE.indexOf(zone) + 1,
          entry: describe(area, waypoints.peekZone(area, zone)),
          remembers: nameOf(waypoints.rememberedInZone(area, zone), area),
        }));
    });

    const marks = ref<Search2TutorialHudMark[]>([]);

    function measure() {
      const waypoints = props.waypoints;
      if (!waypoints || !props.showMarks) {
        unstamp();
        marks.value = [];
        return;
      }
      const byElement = new Map<HTMLElement, Search2TutorialHudMark>();
      const add = (
        element: HTMLElement | null,
        key: Search2TutorialHudMarkKind,
        text: string,
      ) => {
        if (!element) return;
        const box = element.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) return;
        const mark = byElement.get(element) ?? {
          id: `${byElement.size}`,
          kinds: [],
          lines: [],
          box: {
            left: `${box.left}px`,
            top: `${box.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
          },
        };
        if (!mark.kinds.includes(key)) mark.kinds.push(key);
        mark.lines.push({ key, text });
        byElement.set(element, mark);
      };
      const areas = [...new Set(waypoints.matrix.value.flat())];
      if (here.value !== null) {
        const area = waypoints.elementOf(here.value);
        for (const zone of waypoints.zonesOf(here.value).flat()) {
          add(
            area?.querySelector<HTMLElement>(
              `[${SEARCH2_NAVIGATION_ZONE_ATTRIBUTE}="${zone}"]`,
            ) ?? null,
            "zone",
            search2NavigationPath(here.value, zone),
          );
        }
      }
      for (const area of areas) {
        add(
          waypoints
            .elementOf(area)
            ?.querySelector<HTMLElement>(
              `[${SEARCH2_NAVIGATION_ENTRY_ATTRIBUTE}]`,
            ) ?? null,
          "marked",
          `entry mark · ${area}`,
        );
        for (const zone of waypoints.zonesOf(area).flat()) {
          add(
            waypoints.rememberedInZone(area, zone),
            "remembered",
            `remembered · ${search2NavigationPath(area, zone)}`,
          );
        }
        const entry = waypoints.peek(area);
        if (entry) {
          add(entry.element, "lands", `enters ${area} · ${entry.rung}`);
        }
      }
      const inline = props.inlineStates;
      const stamped = new Set<HTMLElement>();
      for (const [element, mark] of byElement) {
        if (!inline || !element.matches(inline)) continue;
        const states = mark.kinds.filter((kind) => kind !== "zone");
        if (states.length === 0) continue;
        element.setAttribute(
          SEARCH2_TUTORIAL_STATE_ATTRIBUTE,
          states.join(" "),
        );
        stamped.add(element);
        mark.kinds = mark.kinds.filter((kind) => kind === "zone");
        mark.lines = mark.lines.filter((line) => line.key === "zone");
        if (mark.kinds.length === 0) byElement.delete(element);
      }
      unstamp(stamped);
      marks.value = [...byElement.values()];
    }

    let stampedLast = new Set<HTMLElement>();
    function unstamp(keep: Set<HTMLElement> = new Set()) {
      for (const element of stampedLast) {
        if (!keep.has(element)) {
          element.removeAttribute(SEARCH2_TUTORIAL_STATE_ATTRIBUTE);
        }
      }
      stampedLast = keep;
    }
    onBeforeUnmount(() => unstamp());

    watch([tick, () => props.showMarks], () => requestAnimationFrame(measure), {
      immediate: true,
    });
    useEventListener(window, "resize", measure);
    useEventListener(document, "scroll", measure, {
      capture: true,
      passive: true,
    });

    return {
      key: SEARCH2_TUTORIAL_KEY,
      keyOrder: SEARCH2_TUTORIAL_KEY_ORDER,
      rungKey: search2TutorialRungKey,
      ladder: SEARCH2_NAVIGATION_ENTRY_LADDER,
      here,
      herePath,
      cells,
      inside,
      rung,
      log,
      marks,
    };
  },
  template: `
    <div v-if="showMarks" class="tutorial-marks" aria-hidden="true">
      <div
        v-for="mark in marks"
        :key="mark.id"
        class="tutorial-mark"
        :class="mark.kinds.map((kind) => 'tutorial-mark--' + kind)"
        :style="mark.box"
      >
        <span
          v-for="kind in mark.kinds"
          :key="kind"
          class="tutorial-mark__layer"
          :data-tutorial-key="kind"
        ></span>
        <span class="tutorial-mark__labels">
          <span
            v-for="(line, i) in mark.lines"
            :key="i"
            class="tutorial-chip"
            :data-tutorial-key="line.key"
          >{{ line.text }}</span>
        </span>
      </div>
    </div>
    <aside class="tutorial-hud" aria-label="What the engine sees" aria-hidden="true">
      <section class="tutorial-hud__block">
        <h3>Key</h3>
        <ul class="tutorial-hud__key">
          <li v-for="name in keyOrder" :key="name" :title="key[name].meaning">
            <span class="tutorial-swatch" :data-tutorial-key="name"></span>
            {{ key[name].label }}
          </li>
        </ul>
      </section>
      <section v-if="showMatrix" class="tutorial-hud__block">
        <h3>The matrix</h3>
        <p class="tutorial-hud__caption">Each area says where entering it lands next, and which rung of the entry ladder chose that. The rung's colour matches its mark on the page.</p>
        <table class="tutorial-hud__matrix">
          <tr v-for="(row, r) in cells" :key="r">
            <td
              v-for="(cell, c) in row"
              :key="c"
              :data-tutorial-key="cell.id === here ? 'here' : undefined"
            >
              <strong class="tutorial-hud__name">{{ cell.id }}</strong>
              <template v-if="cell.entry">
                <span class="tutorial-chip tutorial-hud__lands" data-tutorial-key="lands">→ {{ cell.entry.lands }}</span>
                <span class="tutorial-chip tutorial-hud__why" :data-tutorial-key="cell.entry.key">{{ cell.entry.path }} · {{ cell.entry.rung }}</span>
              </template>
            </td>
          </tr>
        </table>
        <code v-if="gridAreas" class="tutorial-hud__code">grid-template-areas: {{ gridAreas }}</code>
        <template v-if="inside">
          <h3 class="tutorial-hud__inside">Inside {{ here }}</h3>
          <p class="tutorial-hud__caption">Zones in matrix order. Entering the area from outside tries memory and the entry mark first, then the zones by preference.</p>
          <table class="tutorial-hud__zones">
            <thead>
              <tr><th>zone</th><th>preference</th><th>an arrow in lands on</th><th>remembers</th></tr>
            </thead>
            <tbody>
              <tr
                v-for="zone in inside"
                :key="zone.path"
                :data-tutorial-key="zone.path === herePath ? 'here' : undefined"
              >
                <td><strong>{{ zone.path }}</strong></td>
                <td>#{{ zone.rank }}</td>
                <td>
                  <span v-if="zone.entry" class="tutorial-chip" :data-tutorial-key="zone.entry.key">{{ zone.entry.lands }} · {{ zone.entry.rung }}</span>
                  <template v-else>nothing</template>
                </td>
                <td>
                  <span v-if="zone.remembers" class="tutorial-chip" data-tutorial-key="remembered">{{ zone.remembers }}</span>
                  <template v-else>nothing</template>
                </td>
              </tr>
            </tbody>
          </table>
        </template>
      </section>
      <section v-if="showLadder" class="tutorial-hud__block">
        <h3>Entry ladder</h3>
        <ol class="tutorial-hud__ladder">
          <li
            v-for="step in ladder"
            :key="step"
            :class="{ 'is-used': step === rung }"
            :data-tutorial-key="rungKey(step)"
          >{{ step }}</li>
        </ol>
      </section>
      <section v-if="showLog" class="tutorial-hud__block">
        <h3>What just happened</h3>
        <ol class="tutorial-hud__log" aria-live="polite">
          <li
            v-for="(line, i) in log"
            :key="i + line.text"
            :data-tutorial-key="line.key"
          >{{ line.text }}</li>
          <li v-if="log.length === 0" class="tutorial-hud__hint">Click an area, then use the arrow keys, F6 or a pad.</li>
        </ol>
      </section>
    </aside>
  `,
});
