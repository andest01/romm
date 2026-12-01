import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildFakeFilterValues, buildFakePage } from "../Stearch.fake-api";
import stearchStore from "./stearch.store";

const getFilterValues = vi.fn(() =>
  Promise.resolve({ data: buildFakeFilterValues() }),
);

/** A connected store with its first window loaded. */
async function loadedStore(isAdvancedOpen: boolean) {
  const store = stearchStore();
  store.connect({
    getRoms: (params) => Promise.resolve({ data: buildFakePage(params) }),
    getFilterValues,
  });
  store.dispatch([{ type: "view/set", patch: { isAdvancedOpen } }]);
  store.start();
  await vi.runAllTimersAsync();
  return store;
}

describe("filter values", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
    getFilterValues.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits until the filters are on screen", async () => {
    // Act
    await loadedStore(false);

    // Assert
    expect(getFilterValues).not.toHaveBeenCalled();
  });

  it("loads them when the filters open", async () => {
    // Arrange
    const store = await loadedStore(false);

    // Act
    store.dispatch([{ type: "view/set", patch: { isAdvancedOpen: true } }]);
    await vi.runAllTimersAsync();

    // Assert
    expect(store.state.results.filterValues.genres).toContain("RPG");
  });

  it("keeps them while only the other filters change", async () => {
    // Arrange
    const store = await loadedStore(true);

    // Act
    store.dispatch([
      { type: "query/add", key: "selectedRegions", value: "USA" },
    ]);
    await vi.runAllTimersAsync();

    // Assert
    expect(getFilterValues).toHaveBeenCalledTimes(1);
  });

  it("reloads them for a new scope", async () => {
    // Arrange
    const store = await loadedStore(true);

    // Act
    store.dispatch([{ type: "query/set", patch: { searchTerm: "zelda" } }]);
    await vi.runAllTimersAsync();

    // Assert
    expect(getFilterValues).toHaveBeenLastCalledWith(
      expect.objectContaining({ searchTerm: "zelda" }),
    );
  });
});
