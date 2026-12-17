import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import type {
  Search2AdvancedSearchPush,
  Search2AdvancedSearchState,
  Search2LoadingState,
  Search2Params,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2LayoutStatus } from "@/views/Gallery/Search2/Search2.layout";
import type { Search2StateSource } from "@/views/Gallery/Search2/state/state.source";

export const useSearch2StateAdvancedSearch = defineStore(
  "search2AdvancedSearch",
  () => {
    const advancedSearchChoice =
      ref<Search2AdvancedSearchState["advancedSearchChoice"]>("auto");
    const advancedSearchFocus =
      ref<Search2AdvancedSearchState["advancedSearchFocus"]>("follow");
    const advancedSearchDraftParams = ref<Search2Params>({});
    const advancedSearchLoadingState =
      ref<Search2LoadingState>("uninitialized");
    const advancedSearchFilterValues = shallowRef<
      Search2AdvancedSearchState["advancedSearchFilterValues"]
    >({});
    let filterValuesController = new AbortController();

    const advancedSearchStatus = computed<Search2LayoutStatus>(() =>
      advancedSearchChoice.value === "auto"
        ? "hidden"
        : advancedSearchChoice.value,
    );

    const revealAdvancedSearch = (push: Search2AdvancedSearchPush = {}) => {
      advancedSearchFocus.value = push.advancedSearchFocus ?? "follow";
      advancedSearchChoice.value = "revealed";
    };
    const setAdvancedSearchChoice = (
      choice: Search2AdvancedSearchState["advancedSearchChoice"],
    ) => {
      if (choice === "revealed") revealAdvancedSearch();
      else advancedSearchChoice.value = choice;
    };
    const setAdvancedSearchDraftParams = (params: Search2Params) => {
      advancedSearchDraftParams.value = params;
    };

    const fetchAdvancedSearchFilterValues = async (
      source: Search2StateSource,
      params: Search2Params,
    ) => {
      filterValuesController.abort();
      const controller = new AbortController();
      filterValuesController = controller;
      advancedSearchLoadingState.value = "loading";
      try {
        const values = await source.filterValues(params, controller.signal);
        if (controller !== filterValuesController) return;
        advancedSearchFilterValues.value = values;
        advancedSearchLoadingState.value = "success";
      } catch {
        if (controller !== filterValuesController) return;
        advancedSearchLoadingState.value = "error";
      }
    };

    return {
      advancedSearchChoice,
      advancedSearchFocus,
      advancedSearchDraftParams,
      advancedSearchLoadingState,
      advancedSearchFilterValues,
      advancedSearchStatus,
      setAdvancedSearchChoice,
      revealAdvancedSearch,
      setAdvancedSearchDraftParams,
      fetchAdvancedSearchFilterValues,
    };
  },
);
