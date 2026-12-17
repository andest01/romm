import { describe, expect, it } from "vitest";
import {
  manageCollectionsDialogMembership,
  manageCollectionsDialogNextMembership,
} from "@/components/Dialogs/ManageCollectionsDialog.membership";

describe("manageCollectionsDialogMembership", () => {
  it("is off with no roms to check", () => {
    expect(manageCollectionsDialogMembership([1, 2], [])).toBe("off");
  });

  it("is off when none of the roms are members", () => {
    expect(manageCollectionsDialogMembership([1, 2], [3, 4])).toBe("off");
  });

  it("is some when only part of the roms are members", () => {
    expect(manageCollectionsDialogMembership([1, 2], [2, 3])).toBe("some");
  });

  it("is all when every rom is a member", () => {
    expect(manageCollectionsDialogMembership([1, 2, 3], [1, 3])).toBe("all");
  });
});

describe("manageCollectionsDialogNextMembership", () => {
  it("adds from off and some, removes from all", () => {
    expect(manageCollectionsDialogNextMembership("off")).toBe("all");
    expect(manageCollectionsDialogNextMembership("some")).toBe("all");
    expect(manageCollectionsDialogNextMembership("all")).toBe("off");
  });
});
