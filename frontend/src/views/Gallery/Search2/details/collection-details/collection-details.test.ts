import { describe, expect, it } from "vitest";
import { manageCollectionsDialogMembership } from "@/components/Dialogs/ManageCollectionsDialog.membership";
import { search2FixturesRom } from "@/views/Gallery/Search2/Search2.fixtures";
import {
  SEARCH2_FIXTURES_COLLECTIONS_SMART,
  search2FixturesCollection,
} from "@/views/Gallery/Search2/Search2.fixtures.collections";
import {
  search2CollectionDetailsFailure,
  search2CollectionDetailsHeading,
  search2CollectionDetailsKey,
  search2CollectionDetailsOptions,
  search2CollectionDetailsShowsEmpty,
  search2CollectionDetailsTargetOf,
  search2CollectionDetailsTargets,
  search2CollectionDetailsView,
} from "@/views/Gallery/Search2/details/collection-details/collection-details";

const backlog = search2FixturesCollection(2, "Backlog", [1, 2]);
const [smart] = SEARCH2_FIXTURES_COLLECTIONS_SMART;

describe("search2CollectionDetailsTargets", () => {
  it("uses the selection first, then the active game, then nothing", () => {
    expect(search2CollectionDetailsTargets(new Set([4, 5]), 1)).toEqual([4, 5]);
    expect(search2CollectionDetailsTargets(new Set(), 1)).toEqual([1]);
    expect(search2CollectionDetailsTargets(new Set(), null)).toEqual([]);
  });
});

describe("search2CollectionDetailsHeading", () => {
  const labels = { count: (n: number) => `${n} games`, empty: "Pick" };

  it("names a single game it can find", () => {
    expect(
      search2CollectionDetailsHeading(
        [7],
        (id) => search2FixturesRom(id, "Moss Knight"),
        labels,
      ),
    ).toBe("Moss Knight");
  });

  it("counts several games, and says pick with none", () => {
    expect(search2CollectionDetailsHeading([1, 2], () => null, labels)).toBe(
      "2 games",
    );
    expect(search2CollectionDetailsHeading([], () => null, labels)).toBe(
      "Pick",
    );
  });
});

describe("search2CollectionDetailsKey", () => {
  it("round-trips a target through its select key", () => {
    const target = { kind: "smart", id: 11 } as const;
    expect(search2CollectionDetailsKey(target)).toBe("smart:11");
    expect(search2CollectionDetailsTargetOf("smart:11")).toEqual(target);
    expect(search2CollectionDetailsKey(null)).toBeNull();
  });

  it("reads anything else as no target", () => {
    expect(search2CollectionDetailsTargetOf(null)).toBeNull();
    expect(search2CollectionDetailsTargetOf("virtual:3")).toBeNull();
    expect(search2CollectionDetailsTargetOf("regular:x")).toBeNull();
  });
});

describe("search2CollectionDetailsOptions", () => {
  it("lists your collections, then smart ones marked as smart", () => {
    expect(
      search2CollectionDetailsOptions([backlog], smart ? [smart] : [], "Smart"),
    ).toEqual([
      { title: "Backlog", value: "regular:2" },
      { title: "Short Game Boy Advance games · Smart", value: "smart:11" },
    ]);
  });
});

describe("search2CollectionDetailsView", () => {
  const input = {
    targets: [2, 3],
    pending: new Set([2]),
    membershipOf: (
      collection: { rom_ids: number[] },
      romIds: readonly number[],
    ) => manageCollectionsDialogMembership(collection.rom_ids, romIds),
    covers: () => ["a.webp"],
  };

  it("shows nothing without a target", () => {
    expect(search2CollectionDetailsView({ ...input, selected: null })).toEqual({
      regular: null,
      smart: null,
    });
  });

  it("makes your collection an add and save row", () => {
    expect(
      search2CollectionDetailsView({
        ...input,
        selected: { kind: "regular", collection: backlog },
      }).regular,
    ).toEqual({
      id: 2,
      name: "Backlog",
      count: 2,
      covers: ["a.webp"],
      state: "some",
      isPublic: true,
      busy: true,
    });
  });

  it("shows a smart collection read-only with its filters", () => {
    if (!smart) throw new Error("no smart fixture");
    expect(
      search2CollectionDetailsView({
        ...input,
        selected: { kind: "smart", collection: smart },
      }),
    ).toEqual({
      regular: null,
      smart: {
        name: smart.name,
        count: smart.rom_count,
        covers: ["a.webp"],
        summary: smart.filter_summary,
      },
    });
  });
});

describe("search2CollectionDetailsShowsEmpty", () => {
  it("shows the empty line only after a successful empty load", () => {
    expect(search2CollectionDetailsShowsEmpty("success", [])).toBe(true);
    expect(search2CollectionDetailsShowsEmpty("loading", [])).toBe(false);
    expect(search2CollectionDetailsShowsEmpty("success", [backlog])).toBe(
      false,
    );
  });
});

describe("search2CollectionDetailsFailure", () => {
  it("names the message for failed writes only", () => {
    expect(search2CollectionDetailsFailure("addFailed")).toBe(
      "rom.collection-add-failed",
    );
    expect(search2CollectionDetailsFailure("removeFailed")).toBe(
      "rom.collection-remove-failed",
    );
    expect(search2CollectionDetailsFailure("added")).toBeNull();
  });
});
