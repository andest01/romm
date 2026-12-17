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

function search2BackSearchField(
  waypoints: Waypoints<Search2Waypoint>,
): HTMLInputElement | HTMLTextAreaElement | null {
  const query = waypoints.elementOf("query");
  if (!query) return null;
  return (
    Array.from(query.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).find(
      isTextField,
    ) ?? null
  );
}

function search2BackToQuery(waypoints: Waypoints<Search2Waypoint>): void {
  const field = search2BackSearchField(waypoints);
  if (field) focusFromInput(field);
  else waypoints.enter("query", { remembered: false });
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
  useWaypointsBack(root, waypoints, {
    stepFor: (active, waypoint) => {
      const step = search2NavigationBackStep({
        waypoint,
        inSearchField:
          active !== null && active === search2BackSearchField(waypoints),
        queryText: queryText(),
        lastStep: SEARCH2_NAVIGATION_LAST_STEP,
      });
      return step === "leave" ? null : step;
    },
    steps: {
      closeAdvancedSearch,
      closeDetails,
      clearQuery,
      toQuery: () => search2BackToQuery(waypoints),
      stay: () => undefined,
    } satisfies Record<Exclude<Search2NavigationBackStep, "leave">, () => void>,
  });
}
