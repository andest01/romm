import {
  computed,
  defineComponent,
  markRaw,
  ref,
  useTemplateRef,
  type PropType,
} from "vue";
import { SPATIAL_NAV_MANUAL_ATTRIBUTE } from "@/composables/useSpatialNav";
import { WaypointsTutorialHud } from "@/waypoints/tutorial/tutorial.hud";
import {
  WAYPOINTS_TUTORIAL_KEY,
  WAYPOINTS_TUTORIAL_KEY_STYLES,
  WAYPOINTS_TUTORIAL_STATE_KEYS,
} from "@/waypoints/tutorial/tutorial.key";
import {
  waypointsTutorialGridAreas,
  waypointsTutorialOrder,
  type WaypointsTutorialMap,
} from "@/waypoints/tutorial/tutorial.maps";
import { useWaypoints } from "@/waypoints/waypoints.engine";
import { WAYPOINTS_ENTRY_ATTRIBUTE } from "@/waypoints/waypoints.entry";
import { useWaypointsFeel } from "@/waypoints/waypoints.feel";
import {
  WAYPOINTS_ATTRIBUTE,
  WAYPOINTS_ZONE_ATTRIBUTE,
  waypointsHeader,
} from "@/waypoints/waypoints.matrix";

export interface WaypointsTutorialCallouts {
  areas: boolean;
  zones: boolean;
  entries: boolean;
  focusKeys: boolean;
}

export const WaypointsTutorialStage = defineComponent({
  name: "WaypointsTutorialStage",
  components: { WaypointsTutorialHud },
  props: {
    map: { type: Object as PropType<WaypointsTutorialMap>, required: true },
    callouts: {
      type: Object as PropType<WaypointsTutorialCallouts>,
      required: true,
    },
    showMatrix: { type: Boolean, default: true },
    showLadder: { type: Boolean, default: true },
    showLog: { type: Boolean, default: true },
    showMarks: { type: Boolean, default: true },
  },
  setup(props) {
    const root = useTemplateRef<HTMLElement>("root");
    const matrix = computed(() => props.map.matrix);
    const here = ref<string | null>(null);

    const waypoints = markRaw(
      useWaypoints(root, matrix, {
        order: waypointsTutorialOrder(props.map),
        arrive: () => undefined,
        panels: {},
        home: () => props.map.home,
      }),
    );

    useWaypointsFeel(root);

    function onFocusin() {
      here.value = waypoints.waypointOf(document.activeElement);
    }

    const gridStyle = computed(() => ({
      gridTemplateAreas: waypointsTutorialGridAreas(props.map),
      gridTemplateColumns: props.map.columns ?? "",
      gridTemplateRows: props.map.rows ?? "",
    }));

    const areaIds = computed(() => waypointsTutorialOrder(props.map));

    const calloutClasses = computed(() => ({
      "tutorial-stage--areas": props.callouts.areas,
      "tutorial-stage--zones": props.callouts.zones,
      "tutorial-stage--entries": props.callouts.entries,
      "tutorial-stage--focus-keys": props.callouts.focusKeys,
    }));

    const titleId = (id: string) => `tutorial-${props.map.id}-${id}-title`;
    const header = (id: string) =>
      waypointsHeader(`${props.map.areas[id]?.label ?? id} header`);

    return {
      stateKeys: WAYPOINTS_TUTORIAL_STATE_KEYS,
      titleId,
      header,
      SPATIAL_NAV_MANUAL_ATTRIBUTE,
      WAYPOINTS_ATTRIBUTE,
      WAYPOINTS_ZONE_ATTRIBUTE,
      WAYPOINTS_ENTRY_ATTRIBUTE,
      waypoints,
      here,
      gridStyle,
      areaIds,
      calloutClasses,
      gridAreas: computed(() => waypointsTutorialGridAreas(props.map)),
      onFocusin,
    };
  },
  template: `
    <div class="tutorial-room">
      <main
        ref="root"
        class="tutorial-stage"
        :class="calloutClasses"
        :[SPATIAL_NAV_MANUAL_ATTRIBUTE]="''"
        :style="gridStyle"
        :aria-label="map.title"
        @focusin="onFocusin"
      >
        <section
          v-for="id in areaIds"
          :key="id"
          class="tutorial-area"
          :class="{ 'tutorial-area--here': here === id }"
          :style="{ gridArea: id }"
          :[WAYPOINTS_ATTRIBUTE]="id"
          tabindex="-1"
          :aria-labelledby="titleId(id)"
        >
          <header
            v-if="map.areas[id].chrome"
            class="tutorial-area__chrome"
            v-bind="header(id)"
          >
            <h2 :id="titleId(id)" class="tutorial-area__title">{{ map.areas[id].label }}</h2>
            <button
              v-for="label in map.areas[id].chrome"
              :key="label"
              type="button"
              class="tutorial-control tutorial-control--chrome"
            >
              <span class="tutorial-control__label">{{ label }}</span>
              <span class="tutorial-state" aria-hidden="true">
                <span class="tutorial-state__frame"></span>
                <span v-for="key in stateKeys" :key="key" class="tutorial-state__chip" :data-tutorial-key="key"></span>
              </span>
            </button>
          </header>
          <div class="tutorial-area__content" :[WAYPOINTS_ZONE_ATTRIBUTE]="'content'">
            <h2 v-if="!map.areas[id].chrome" :id="titleId(id)" class="tutorial-area__title">{{ map.areas[id].label }}</h2>
            <button
              v-for="label in map.areas[id].content"
              :key="label"
              type="button"
              class="tutorial-control"
              :data-focus-key="id + ':' + label"
              :[WAYPOINTS_ENTRY_ATTRIBUTE]="map.areas[id].entry === label ? '' : undefined"
            >
              <span class="tutorial-control__label">{{ label }}</span>
              <span class="tutorial-state" aria-hidden="true">
                <span class="tutorial-state__frame"></span>
                <span v-for="key in stateKeys" :key="key" class="tutorial-state__chip" :data-tutorial-key="key"></span>
              </span>
            </button>
            <p v-if="map.areas[id].content.length === 0" class="tutorial-area__empty">Nothing to focus here.</p>
          </div>
        </section>
      </main>
      <WaypointsTutorialHud
        :waypoints="waypoints"
        :grid-areas="gridAreas"
        :show-matrix="showMatrix"
        :show-ladder="showLadder"
        :show-log="showLog"
        :show-marks="showMarks"
        inline-states=".tutorial-control"
      />
    </div>
  `,
});

export const WAYPOINTS_TUTORIAL_GLOBALS = {
  viewport: { value: "", isRotated: false },
  input: "live",
};

export const WAYPOINTS_TUTORIAL_STYLES = `
  .tutorial-room { box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr) 480px; grid-template-rows: minmax(0, 1fr); gap: var(--r-space-4); height: 100vh; padding: var(--r-space-4); color: var(--r-color-fg); background: var(--r-color-bg); font-size: 16px; }
  ${WAYPOINTS_TUTORIAL_KEY_STYLES}
  .tutorial-marks { position: fixed; inset: 0; z-index: 1000; pointer-events: none; }
  .tutorial-mark { position: fixed; box-sizing: border-box; border-radius: var(--r-radius-sm); }
  .tutorial-mark__layer { position: absolute; inset: 0; border-radius: inherit; }
  .tutorial-mark__layer[data-tutorial-key="zone"] { outline: 2px dotted var(--key); outline-offset: -2px; }
  .tutorial-mark__layer[data-tutorial-key="lands"] { outline: 2px dashed var(--key); outline-offset: 4px; }
  .tutorial-mark__layer[data-tutorial-key="remembered"] { box-shadow: 0 0 0 3px var(--key); }
  .tutorial-mark__layer[data-tutorial-key="marked"]::after { content: ""; position: absolute; inset-block-start: -2px; inset-inline-end: -2px; border-style: solid; border-width: 0 14px 14px 0; border-color: transparent var(--key) transparent transparent; border-start-end-radius: var(--r-radius-sm); }
  .tutorial-mark__labels { position: absolute; inset-block-end: calc(100% + 6px); inset-inline-start: -4px; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
  .tutorial-mark__labels .tutorial-chip { font-size: 11px; }
  .tutorial-mark--zone:not(.tutorial-mark--lands):not(.tutorial-mark--remembered):not(.tutorial-mark--marked) .tutorial-mark__labels { inset-block-end: auto; inset-block-start: 2px; inset-inline-start: auto; inset-inline-end: 4px; }
  .tutorial-real { min-width: 0; min-height: 0; overflow: hidden; }
  .tutorial-real > div { height: 100% !important; }
  .tutorial-stage { display: grid; gap: var(--r-space-3); min-height: 0; }
  .tutorial-area { position: relative; display: grid; grid-template-rows: auto minmax(0, 1fr); min-width: 0; min-height: 0; border: 2px solid var(--r-color-border); border-radius: var(--r-radius-md); background: var(--r-color-surface); transition: border-color var(--r-motion-fast) var(--r-motion-ease-out), box-shadow var(--r-motion-fast) var(--r-motion-ease-out); }
  .tutorial-area:not(:has(.tutorial-area__chrome)) { grid-template-rows: minmax(0, 1fr); }
  .tutorial-area--here { border-color: var(--r-color-brand-primary); box-shadow: 0 0 0 4px color-mix(in srgb, var(--r-color-brand-primary) 25%, transparent); }
  .tutorial-area:focus { outline: 3px dashed var(--r-color-brand-primary); outline-offset: -6px; }
  .tutorial-area__chrome { display: flex; flex-wrap: wrap; align-items: center; gap: var(--r-space-2); padding: var(--r-space-2) var(--r-space-3); border-block-end: 1px solid var(--r-color-border); }
  .tutorial-area__chrome .tutorial-area__title { flex: 1; }
  .tutorial-area__content { display: flex; flex-wrap: wrap; align-content: flex-start; gap: var(--r-space-2); padding: var(--r-space-3); overflow: auto; }
  .tutorial-area__title { margin: 0; font-size: inherit; font-weight: 700; letter-spacing: 0.02em; }
  .tutorial-area__content > .tutorial-area__title { flex-basis: 100%; }
  .tutorial-area__empty { margin: auto; color: var(--r-color-fg-secondary); }
  .tutorial-control { position: relative; box-sizing: border-box; display: inline-flex; flex: none; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: 6px; width: 11rem; height: 6.9rem; padding: 10px 14px; text-align: start; color: var(--r-color-fg); background: var(--r-color-bg); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-sm); font: inherit; cursor: pointer; }
  .tutorial-control__label { overflow: hidden; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
  .tutorial-control:focus { outline: 3px solid var(--r-color-brand-primary); outline-offset: 2px; background: color-mix(in srgb, var(--r-color-brand-primary) 18%, var(--r-color-bg)); }
  .tutorial-stage--areas .tutorial-area::before { content: "area: " attr(${WAYPOINTS_ATTRIBUTE}) / ""; position: absolute; inset-block-start: -0.9em; inset-inline-start: var(--r-space-3); z-index: 1; padding: 0 var(--r-space-2); font-size: 13px; font-weight: 700; color: var(--r-color-brand-on-primary); background: var(--r-color-brand-primary-solid); border-radius: var(--r-radius-sm); }
  .tutorial-stage--zones [${WAYPOINTS_ZONE_ATTRIBUTE}] { position: relative; outline: 2px dotted ${WAYPOINTS_TUTORIAL_KEY.zone.color}; outline-offset: -3px; }
  .tutorial-stage--zones [${WAYPOINTS_ZONE_ATTRIBUTE}]::after { content: "zone: " attr(${WAYPOINTS_ZONE_ATTRIBUTE}) / ""; position: absolute; inset-block-end: 2px; inset-inline-end: 6px; font-size: 12px; color: ${WAYPOINTS_TUTORIAL_KEY.zone.color}; pointer-events: none; }
  .tutorial-stage--entries [${WAYPOINTS_ENTRY_ATTRIBUTE}]::before { content: "entry mark" / ""; position: absolute; inset-block-start: -1.3em; inset-inline-start: 0; padding: 0 4px; font-size: 11px; font-weight: 700; color: var(--r-color-fg); background: var(--r-color-surface); border-inline-start: 4px solid ${WAYPOINTS_TUTORIAL_KEY.marked.color}; white-space: nowrap; }
  .tutorial-stage--focus-keys [data-focus-key]::after { content: attr(data-focus-key) / ""; position: absolute; inset-block-start: 12px; inset-inline-end: 10px; font-size: 11px; color: var(--r-color-fg-secondary); }
  .tutorial-hud { display: flex; flex-direction: column; gap: var(--r-space-4); min-height: 0; overflow: auto; }
  .tutorial-hud__block { padding: var(--r-space-3); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-md); background: var(--r-color-surface); }
  .tutorial-hud__block h3 { margin: 0 0 var(--r-space-2); font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--r-color-fg-secondary); }
  .tutorial-hud__matrix { width: 100%; border-collapse: separate; border-spacing: 4px; }
  .tutorial-hud__matrix td { padding: var(--r-space-2); text-align: center; vertical-align: top; font-size: 13px; border: 1px solid var(--r-color-border); border-radius: var(--r-radius-sm); }
  .tutorial-hud__key { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--r-space-2) var(--r-space-3); margin: 0; padding: 0; list-style: none; font-size: 13px; }
  .tutorial-hud__key li { display: flex; align-items: center; gap: var(--r-space-2); }
  .tutorial-hud__name { display: block; margin-bottom: var(--r-space-1); }
  .tutorial-hud__matrix .tutorial-chip { display: block; width: fit-content; margin: 4px auto 0; }
  .tutorial-hud__lands { font-size: 13px; }
  .tutorial-hud__matrix td[data-tutorial-key="here"] { outline: 3px solid var(--key); outline-offset: -1px; background: color-mix(in srgb, var(--key) 12%, var(--r-color-surface)); }
  .tutorial-hud__zones tr[data-tutorial-key="here"] { background: color-mix(in srgb, var(--key) 12%, var(--r-color-surface)); }
  .tutorial-hud__zones tr[data-tutorial-key="here"] td:first-child { box-shadow: inset 4px 0 0 var(--key); }
  .tutorial-hud__caption { margin: 0 0 var(--r-space-2); font-size: 13px; color: var(--r-color-fg-secondary); }
  .tutorial-hud__zones { width: 100%; border-collapse: collapse; font-size: 13px; }
  .tutorial-hud__zones th { padding: var(--r-space-1) var(--r-space-2); text-align: start; font-size: 12px; font-weight: 600; color: var(--r-color-fg-secondary); border-block-end: 1px solid var(--r-color-border); }
  .tutorial-hud__zones td { padding: var(--r-space-2); border-block-end: 1px solid var(--r-color-border); }
  .tutorial-hud__block h3.tutorial-hud__inside { margin-top: var(--r-space-3); }
  .tutorial-hud__code { display: block; margin-top: var(--r-space-2); font-size: 12px; color: var(--r-color-fg-secondary); word-break: break-word; }
  .tutorial-hud__ladder { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; counter-reset: rung; }
  .tutorial-hud__ladder li { counter-increment: rung; padding: var(--r-space-1) var(--r-space-2); border: 1px solid var(--r-color-border); border-inline-start: 4px solid var(--key); border-radius: var(--r-radius-sm); }
  .tutorial-hud__ladder li::before { content: counter(rung) ". "; color: var(--r-color-fg-secondary); }
  .tutorial-hud__ladder li.is-used { font-weight: 700; outline: 2px solid var(--key); outline-offset: 1px; }
  .tutorial-hud__ladder li.is-used::after { content: "  ← used last" / ""; font-weight: 400; color: var(--r-color-fg-secondary); }
  .tutorial-hud__log { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; font-size: 13px; }
  .tutorial-hud__log li[data-tutorial-key] { padding: 2px var(--r-space-2); border-inline-start: 4px solid var(--key); }
  .tutorial-hud__log li:first-child { font-weight: 700; }
  .tutorial-hud__hint { color: var(--r-color-fg-secondary); }
`;
