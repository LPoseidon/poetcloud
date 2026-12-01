import { featuredNodes, galaxies } from "../mock/galaxies";
import type { GalaxyDefinition, UniverseNode } from "../schemas/universe";

export interface AtlasSource {
  galaxies: GalaxyDefinition[];
  nodes: UniverseNode[];
}

// Replace this module's source to switch to imported JSON or an API response.
// The layout, renderer and interaction modules consume the same AtlasSource shape.
export const demoSource: AtlasSource = { galaxies, nodes: featuredNodes };
export let activeGalaxies: GalaxyDefinition[] = galaxies;

export function setActiveGalaxies(definitions: GalaxyDefinition[]) {
  activeGalaxies = definitions;
}

export async function loadAtlasSource(url: string): Promise<AtlasSource> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`无法读取星图数据：HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== "object" ||
    !("galaxies" in data) ||
    !("nodes" in data)
  )
    throw new Error("星图数据缺少 galaxies 或 nodes");
  const source = data as AtlasSource;
  if (
    !Array.isArray(source.galaxies) ||
    !Array.isArray(source.nodes) ||
    source.galaxies.length === 0
  )
    throw new Error("星图数据格式无效");
  if (
    source.galaxies.some(
      (g) =>
        typeof g.id !== "string" ||
        typeof g.name !== "string" ||
        !Array.isArray(g.center) ||
        g.center.length !== 3 ||
        g.center.some((value) => !Number.isFinite(value)) ||
        !Number.isFinite(g.radius) ||
        !Number.isInteger(g.count) ||
        g.count < 0 ||
        !Number.isInteger(g.arms) ||
        g.arms < 1,
    )
  )
    throw new Error("星系定义格式无效");
  const galaxyIds = new Set(source.galaxies.map((g) => g.id));
  if (
    source.nodes.some(
      (node) =>
        typeof node.id !== "string" ||
        typeof node.name !== "string" ||
        typeof node.description !== "string" ||
        !galaxyIds.has(node.category) ||
        !Number.isFinite(node.importance) ||
        !Array.isArray(node.relatedIds),
    )
  )
    throw new Error("知识节点格式无效");
  const nodeIds = new Set(source.nodes.map((node) => node.id));
  if (
    nodeIds.size !== source.nodes.length ||
    source.nodes.some((node) => node.relatedIds.some((id) => !nodeIds.has(id)))
  )
    throw new Error("知识节点 ID 或关联无效");
  return source;
}
