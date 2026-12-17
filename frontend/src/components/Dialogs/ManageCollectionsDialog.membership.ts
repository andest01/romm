export type ManageCollectionsDialogMembership = "off" | "some" | "all";

export function manageCollectionsDialogMembership(
  memberIds: readonly number[],
  romIds: readonly number[],
): ManageCollectionsDialogMembership {
  if (romIds.length === 0) return "off";
  const members = new Set(memberIds);
  const inCount = romIds.filter((id) => members.has(id)).length;
  if (inCount === 0) return "off";
  return inCount === romIds.length ? "all" : "some";
}

export function manageCollectionsDialogNextMembership(
  state: ManageCollectionsDialogMembership,
): Exclude<ManageCollectionsDialogMembership, "some"> {
  return state === "all" ? "off" : "all";
}
