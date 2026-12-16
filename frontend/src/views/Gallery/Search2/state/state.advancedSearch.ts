import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type {
  Search2AdvancedSearchState,
  Search2LoadingState,
  Search2Params,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2LayoutStatus } from "@/views/Gallery/Search2/Search2.layout";

export const useSearch2StateAdvancedSearch = defineStore(
  "search2AdvancedSearch",
  () => {
    const advancedSearchChoice =
      ref<Search2AdvancedSearchState["advancedSearchChoice"]>("auto");
    const advancedSearchDraftParams = ref<Search2Params>({});
    const advancedSearchLoadingState =
      ref<Search2LoadingState>("uninitialized");

    const advancedSearchStatus = computed<Search2LayoutStatus>(() =>
      advancedSearchChoice.value === "auto"
        ? "hidden"
        : advancedSearchChoice.value,
    );

    const setAdvancedSearchChoice = (
      choice: Search2AdvancedSearchState["advancedSearchChoice"],
    ) => {
      advancedSearchChoice.value = choice;
    };
    const setAdvancedSearchDraftParams = (params: Search2Params) => {
      advancedSearchDraftParams.value = params;
    };

    return {
      advancedSearchChoice,
      advancedSearchDraftParams,
      advancedSearchLoadingState,
      advancedSearchStatus,
      setAdvancedSearchChoice,
      setAdvancedSearchDraftParams,
    };
  },
);
