import type { Search2NavigationBackStep } from "@/views/Gallery/Search2/Search2.navigation";

declare module "@/waypoints/waypoints.events" {
  interface WaypointsBackSteps {
    search2: Search2NavigationBackStep;
  }
}
