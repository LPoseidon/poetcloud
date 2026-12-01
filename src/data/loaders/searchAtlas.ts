import { atlas } from "../../algorithms/layout/generateAtlas";
import type { PositionedNode } from "../schemas/universe";

const normalize = (text: string) =>
  text.toLocaleLowerCase().replace(/[\s·,，。/]/g, "");

function score(text: string, term: string) {
  if (text === term) return 100;
  if (text.startsWith(term)) return 80;
  if (text.includes(term)) return 60;
  let cursor = 0;
  for (const character of term) {
    cursor = text.indexOf(character, cursor);
    if (cursor < 0) return 0;
    cursor++;
  }
  return 20;
}

let cachedNodes: PositionedNode[] | null = null;
let cachedEntries: Array<{
  item: PositionedNode;
  name: string;
  description: string;
}> = [];

function entries() {
  if (cachedNodes !== atlas.nodes) {
    cachedNodes = atlas.nodes;
    cachedEntries = atlas.nodes.map((item) => ({
      item,
      name: normalize(item.node.name),
      description: normalize(item.node.description),
    }));
  }
  return cachedEntries;
}

export function searchAtlas(
  query: string,
  category = "all",
  limit = 30,
): PositionedNode[] {
  if (limit < 1) return [];
  const term = normalize(query.trim());
  if (!term)
    return atlas.featured
      .filter((item) => category === "all" || item.galaxyId === category)
      .sort((a, b) => b.node.importance - a.node.importance)
      .slice(0, limit);
  const best: Array<{ item: PositionedNode; rank: number }> = [];
  for (const entry of entries()) {
    if (category !== "all" && entry.item.galaxyId !== category) continue;
    const rank =
      Math.max(score(entry.name, term), score(entry.description, term) * 0.4) +
      (entry.item.featured ? 12 : 0);
    if (rank <= (entry.item.featured ? 12 : 0)) continue;
    if (best.length === limit && rank <= best[best.length - 1].rank) continue;
    best.push({ item: entry.item, rank });
    best.sort(
      (a, b) =>
        b.rank - a.rank || b.item.node.importance - a.item.node.importance,
    );
    if (best.length > limit) best.pop();
  }
  return best.map((result) => result.item);
}
