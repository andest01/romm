import collectionApi from "@/services/api/collection";
import storeAuth from "@/stores/auth";
import type {
  Search2CollectionModel,
  Search2CollectionModelSmart,
} from "@/views/Gallery/Search2/Search2.collectionModel";
import type { Search2RomModel } from "@/views/Gallery/Search2/Search2.romModel";

export type Search2StateCollectionsSourceRomIds =
  readonly Search2RomModel["id"][];

export interface Search2StateCollectionsSource {
  collections(): Promise<readonly Search2CollectionModel[]>;
  smartCollections(): Promise<readonly Search2CollectionModelSmart[]>;
  addRoms(
    id: Search2CollectionModel["id"],
    romIds: Search2StateCollectionsSourceRomIds,
  ): Promise<Search2CollectionModel>;
  removeRoms(
    id: Search2CollectionModel["id"],
    romIds: Search2StateCollectionsSourceRomIds,
  ): Promise<Search2CollectionModel>;
  create(name: string, isPublic: boolean): Promise<Search2CollectionModel>;
}

export const search2StateCollectionsApiSource: Search2StateCollectionsSource = {
  collections: () =>
    collectionApi
      .getCollections()
      .then(({ data }) =>
        data.filter(
          (collection) => collection.user_id === storeAuth().user?.id,
        ),
      ),
  smartCollections: () =>
    collectionApi.getSmartCollections().then(({ data }) => data),
  addRoms: (id, romIds) =>
    collectionApi.addRomsToCollection(id, [...romIds]).then(({ data }) => data),
  removeRoms: (id, romIds) =>
    collectionApi
      .removeRomsFromCollection(id, [...romIds])
      .then(({ data }) => data),
  create: (name, isPublic) =>
    collectionApi.createCollection({
      collection: { name, is_public: isPublic },
    }),
};
