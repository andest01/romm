import type { Search2ContainerState } from "@/views/Gallery/Search2/search2.container";

export interface Search2GameDetailsContainerHandlers {
  collect(): void;
}

export function search2GameDetailsContainerHandlers(
  search2: Search2ContainerState,
): Search2GameDetailsContainerHandlers {
  return {
    collect: () => {
      const id = search2.games.activeRomId;
      if (id === null) return;
      search2.games.setSelected(id, true);
      search2.details.selectDetail("collectionDetails");
    },
  };
}
