import type { StearchAction } from "../../store/stearch.actions";

export interface BarVerb {
  id: string;
  label: string;
  actions: readonly StearchAction[];
}

/** One row of verbs, for the filters' header or footer. */
export interface BarProps {
  /** Not `title`, which is also the HTML attribute and typed `string`. */
  heading: string | null;
  verbs: readonly BarVerb[];
}
