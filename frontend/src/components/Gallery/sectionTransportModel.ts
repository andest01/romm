import { formatPlatformRomCount } from "@/components/shared/platformSelect";
import type { LetterRange } from "@/composables/useGalleryVirtualItems";

export interface AdjacentSections {
  previous: string | null;
  next: string | null;
}

export function adjacentSections(
  ranges: readonly LetterRange[],
  current: string,
): AdjacentSections {
  const index = ranges.findIndex((range) => range.letter === current);
  if (index === -1) return { previous: null, next: ranges[0]?.letter ?? null };
  return {
    previous: ranges[index - 1]?.letter ?? null,
    next: ranges[index + 1]?.letter ?? null,
  };
}

export function sectionCountText(range: LetterRange): string {
  return formatPlatformRomCount(range.end - range.start);
}
