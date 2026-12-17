import type { SimpleRomSchema } from "@/__generated__/models/SimpleRomSchema";

export type Search2RomModelFacts = Pick<
  SimpleRomSchema,
  | "id"
  | "name"
  | "fs_name_no_tags"
  | "platform_id"
  | "platform_display_name"
  | "path_cover_small"
>;

export type Search2RomModel = Partial<SimpleRomSchema> & Search2RomModelFacts;

export function search2RomModelTitle(rom: Search2RomModel): string {
  const name = rom.name ?? "";
  return name === "" ? rom.fs_name_no_tags : name;
}
