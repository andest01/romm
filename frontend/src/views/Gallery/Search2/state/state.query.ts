import { defineStore } from "pinia";
import { ref } from "vue";

export const useSearch2StateQuery = defineStore("search2Query", () => {
  const queryText = ref("");

  const setQueryText = (text: string) => {
    queryText.value = text;
  };
  const clearQuery = () => {
    queryText.value = "";
  };

  return { queryText, setQueryText, clearQuery };
});
