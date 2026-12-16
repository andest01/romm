import { onBeforeUnmount, onMounted, type Ref } from "vue";
import { isTextField } from "@/composables/useSpatialNav";
import { focusFromInput } from "@/utils/autofocus";
import { FOCUSABLE_SELECTOR } from "@/utils/spatialNav";
import {
  SEARCH2_NAVIGATION_LAST_STEP,
  search2NavigationBackStep,
  type Search2NavigationBackStep,
} from "@/views/Gallery/Search2/Search2.navigation";
import type { Search2Waypoints } from "@/views/Gallery/Search2/Search2.waypoints";

export interface Search2BackOptions {
  queryText: () => string;
  closeAdvancedSearch: () => void;
  closeDetails: () => void;
  clearQuery: () => void;
}

export function useSearch2Back(
  root: Readonly<Ref<HTMLElement | null>>,
  waypoints: Search2Waypoints,
  {
    queryText,
    closeAdvancedSearch,
    closeDetails,
    clearQuery,
  }: Search2BackOptions,
): void {
  function searchField(): HTMLInputElement | HTMLTextAreaElement | null {
    const query = waypoints.elementOf("query");
    if (!query) return null;
    for (const el of query.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) {
      if (isTextField(el)) return el;
    }
    return null;
  }

  const steps = {
    closeAdvancedSearch,
    closeDetails,
    clearQuery,
    toQuery: () => {
      const field = searchField();
      if (field) focusFromInput(field);
      else waypoints.enter("query", { remembered: false });
    },
    stay: () => {},
  } as const satisfies Record<
    Exclude<Search2NavigationBackStep, "leave">,
    () => void
  >;

  function onBack(event: KeyboardEvent): void {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const active = document.activeElement;
    const waypoint = waypoints.waypointOf(active);
    if (waypoint === null) return;
    const step = search2NavigationBackStep({
      waypoint,
      inSearchField: active !== null && active === searchField(),
      queryText: queryText(),
      lastStep: SEARCH2_NAVIGATION_LAST_STEP,
    });
    if (step === "leave") return;
    event.preventDefault();
    void waypoints.transition({ kind: "back", step }, steps[step]);
  }

  onMounted(() => root.value?.addEventListener("keydown", onBack));
  onBeforeUnmount(() => root.value?.removeEventListener("keydown", onBack));
}
