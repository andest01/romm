import { defineStore } from "pinia";
import { ref } from "vue";
import type {
  Search2DetailsPush,
  Search2DetailsState,
} from "@/views/Gallery/Search2/Search2.interface";
import type { Search2LayoutStatus } from "@/views/Gallery/Search2/Search2.layout";
import type { Search2DetailsView } from "@/views/Gallery/Search2/details/details";

export const useSearch2StateDetails = defineStore("search2Details", () => {
  const detailsStatus = ref<Search2LayoutStatus>("hidden");
  const selectedDetail = ref<Search2DetailsView>("gameDetails");
  const detailsFocus = ref<Search2DetailsState["detailsFocus"]>("follow");

  const reveal = (push: Search2DetailsPush = {}) => {
    if (push.selectedDetail !== undefined)
      selectedDetail.value = push.selectedDetail;
    detailsFocus.value = push.detailsFocus ?? "follow";
    detailsStatus.value = "revealed";
  };
  const setDetailsStatus = (status: Search2LayoutStatus) => {
    if (status === "revealed") reveal();
    else detailsStatus.value = status;
  };
  const selectDetail = (view: Search2DetailsView) => {
    selectedDetail.value = view;
  };

  return {
    detailsStatus,
    selectedDetail,
    detailsFocus,
    reveal,
    setDetailsStatus,
    selectDetail,
  };
});
