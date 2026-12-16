import type { Ref } from "vue";
import { isTextField } from "@/composables/useSpatialNav";
import { focusFromInput } from "@/utils/autofocus";
import { FOCUSABLE_SELECTOR } from "@/utils/spatialNav";
import type { Search2Waypoint } from "@/views/Gallery/Search2/Search2.layout";
import {
  SEARCH2_NAVIGATION_LAST_STEP,
  search2NavigationBackStep,
  type Search2NavigationBackStep,
} from "@/views/Gallery/Search2/Search2.navigation";
import { useWaypointsBack } from "@/waypoints/waypoints.back";
import type { Waypoints } from "@/waypoints/waypoints.engine";

export interface Search2BackOptions {
  queryText: () => string;
  closeAdvancedSearch: () => void;
  closeDetails: () => void;
  clearQuery: () => void;
}

export function useSearch2Back(
  root: Readonly<Ref<HTMLElement | null>>,
  waypoints: Waypoints<Search2Waypoint>,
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

  useWaypointsBack(root, waypoints, {
    stepFor: (active, waypoint) => {
      const step = search2NavigationBackStep({
        waypoint,
        inSearchField: active !== null && active === searchField(),
        queryText: queryText(),
        lastStep: SEARCH2_NAVIGATION_LAST_STEP,
      });
      return step === "leave" ? null : step;
    },
    steps: {
      closeAdvancedSearch,
      closeDetails,
      clearQuery,
      toQuery: () => {
        const field = searchField();
        if (field) focusFromInput(field);
        else waypoints.enter("query", { remembered: false });
      },
      stay: () => {},
    } satisfies Record<Exclude<Search2NavigationBackStep, "leave">, () => void>,
  });
}
