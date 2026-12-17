import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useSearch2State } from "@/views/Gallery/Search2/Search2.state";
import { useSearch2StateAdvancedSearch } from "@/views/Gallery/Search2/state/state.advancedSearch";
import { useSearch2StateDetails } from "@/views/Gallery/Search2/state/state.details";

describe("useSearch2StateDetails", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe("reveal", () => {
    it("reveals details and follows focus by default", () => {
      const details = useSearch2StateDetails();
      details.reveal();
      expect(details.detailsStatus).toBe("revealed");
      expect(details.detailsFocus).toBe("follow");
      expect(details.selectedDetail).toBe("gameDetails");
    });

    it("takes the pushed view and focus", () => {
      const details = useSearch2StateDetails();
      details.reveal({
        selectedDetail: "collectionDetails",
        detailsFocus: "stay",
      });
      expect(details.selectedDetail).toBe("collectionDetails");
      expect(details.detailsFocus).toBe("stay");
    });

    it("keeps the current view when the push leaves it out", () => {
      const details = useSearch2StateDetails();
      details.selectDetail("collectionDetails");
      details.reveal({ detailsFocus: "stay" });
      expect(details.selectedDetail).toBe("collectionDetails");
    });

    it("drops a stale stay on the next reveal without a push", () => {
      const details = useSearch2StateDetails();
      details.reveal({ detailsFocus: "stay" });
      details.setDetailsStatus("hidden");
      details.reveal();
      expect(details.detailsFocus).toBe("follow");
    });

    it("drops a stale stay when the status is set to revealed", () => {
      const details = useSearch2StateDetails();
      details.reveal({ detailsFocus: "stay" });
      details.setDetailsStatus("hidden");
      details.setDetailsStatus("revealed");
      expect(details.detailsStatus).toBe("revealed");
      expect(details.detailsFocus).toBe("follow");
    });
  });

  describe("openGame", () => {
    it("opens game details and passes the focus push through", () => {
      const search2 = useSearch2State();
      search2.details.selectDetail("collectionDetails");
      search2.openGame(7, { detailsFocus: "stay" });
      expect(search2.details).toMatchObject({
        detailsStatus: "revealed",
        selectedDetail: "gameDetails",
        detailsFocus: "stay",
      });
      search2.openGame(7);
      expect(search2.details.detailsFocus).toBe("follow");
    });
  });
});

describe("useSearch2StateAdvancedSearch reveal", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("follows focus by default and takes a pushed stay", () => {
    const advancedSearch = useSearch2StateAdvancedSearch();
    advancedSearch.revealAdvancedSearch({ advancedSearchFocus: "stay" });
    expect(advancedSearch.advancedSearchStatus).toBe("revealed");
    expect(advancedSearch.advancedSearchFocus).toBe("stay");
    advancedSearch.setAdvancedSearchChoice("hidden");
    advancedSearch.setAdvancedSearchChoice("revealed");
    expect(advancedSearch.advancedSearchFocus).toBe("follow");
  });
});
