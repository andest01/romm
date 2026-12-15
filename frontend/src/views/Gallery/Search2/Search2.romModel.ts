import type { SimpleRomSchema } from "@/__generated__/models/SimpleRomSchema";

export type Search2RomModel = Partial<SimpleRomSchema> &
  Pick<SimpleRomSchema, "id">;
