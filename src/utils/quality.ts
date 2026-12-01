import type { Quality } from "../stores/useAtlasStore";
import type { PositionedNode } from "../data/schemas/universe";

export function particleRatio(quality: Quality, autoLow: boolean) {
  if (quality === "low" || (quality === "auto" && autoLow)) return 0.3;
  if (quality === "medium") return 0.6;
  return 1;
}

export function visibleCount(total: number, featured: number, ratio: number) {
  return Math.min(total, Math.max(featured, Math.round(total * ratio)));
}

export function atlasVisibleCount(
  groups: Map<string, number[]>,
  nodes: PositionedNode[],
  ratio: number,
) {
  let count = 0;
  for (const indices of groups.values())
    count += visibleCount(
      indices.length,
      indices.filter((index) => nodes[index].featured).length,
      ratio,
    );
  return count;
}
