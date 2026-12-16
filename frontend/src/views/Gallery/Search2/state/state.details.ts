import { defineStore } from "pinia";
import { ref } from "vue";
import type { Search2LayoutStatus } from "@/views/Gallery/Search2/Search2.layout";
import type { Search2DetailsView } from "@/views/Gallery/Search2/details/details";

export const useSearch2StateDetails = defineStore("search2Details", () => {
  const detailsStatus = ref<Search2LayoutStatus>("hidden");
  const selectedDetail = ref<Search2DetailsView>("gameDetails");

  const setDetailsStatus = (status: Search2LayoutStatus) => {
    detailsStatus.value = status;
  };
  const selectDetail = (view: Search2DetailsView) => {
    selectedDetail.value = view;
  };

  return { detailsStatus, selectedDetail, setDetailsStatus, selectDetail };
});
