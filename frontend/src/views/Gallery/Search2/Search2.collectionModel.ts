import type { CollectionSchema } from "@/__generated__/models/CollectionSchema";
import type { SmartCollectionSchema } from "@/__generated__/models/SmartCollectionSchema";

type Search2CollectionModelShared =
  "id" | "name" | "rom_count" | "path_cover_small" | "path_covers_small";

export type Search2CollectionModel = Pick<
  CollectionSchema,
  Search2CollectionModelShared | "rom_ids" | "is_public"
>;

export type Search2CollectionModelSmart = Pick<
  SmartCollectionSchema,
  Search2CollectionModelShared | "filter_summary"
>;

export type Search2CollectionModelKind = "regular" | "smart";

export interface Search2CollectionModelTarget {
  readonly kind: Search2CollectionModelKind;
  readonly id: number;
}

export type Search2CollectionModelSelected =
  | { readonly kind: "regular"; readonly collection: Search2CollectionModel }
  | {
      readonly kind: "smart";
      readonly collection: Search2CollectionModelSmart;
    };
