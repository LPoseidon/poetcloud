import {
  demoSource,
  setActiveGalaxies,
  type AtlasSource,
} from "../../data/loaders/atlasSource";
import type { PositionedNode, UniverseNode } from "../../data/schemas/universe";

function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  return (
    Math.sqrt(-2 * Math.log(Math.max(1e-8, rand()))) *
    Math.cos(2 * Math.PI * rand())
  );
}

export function buildAtlas(source: AtlasSource = demoSource) {
  const rand = random(20261025);
  const nodes: PositionedNode[] = [];
  const byId = new Map<string, PositionedNode>();
  const categoryIndex = new Map<string, number[]>();

  for (const galaxy of source.galaxies) {
    const featured = source.nodes.filter((node) => node.category === galaxy.id);
    const indices: number[] = [];
    for (let i = 0; i < galaxy.count; i++) {
      const parent = featured[i % featured.length];
      const arm = i % galaxy.arms;
      const radius = Math.pow(rand(), 0.68) * galaxy.radius;
      const angle =
        (arm * Math.PI * 2) / galaxy.arms +
        radius * 0.14 +
        galaxy.rotation +
        gaussian(rand) * (0.13 + radius * 0.008);
      const spread = 1.6 + radius * 0.15;
      const x =
        galaxy.center[0] + Math.cos(angle) * radius + gaussian(rand) * spread;
      const y =
        galaxy.center[1] +
        Math.sin(angle) * radius * 0.61 +
        gaussian(rand) * spread * 0.55;
      const z =
        galaxy.center[2] +
        gaussian(rand) * (2.6 + radius * 0.21) +
        Math.sin(angle * 1.4) * radius * 0.12;
      const id = `${galaxy.id}-${i + 1}`;
      const node: UniverseNode = {
        id,
        name: `${parent.name} · 知识索引 ${String(i + 1).padStart(4, "0")}`,
        category: galaxy.id,
        description: `这颗星是「${parent.name}」主题下的演示知识坐标。它展示了未来数据源可扩展的空间位置与关联入口。`,
        importance: 0.12 + rand() * 0.45,
        parentId: parent.id,
        relatedIds: [parent.id],
        metadata: { 数据类型: "演示索引", 主题: parent.name },
      };
      const item: PositionedNode = {
        node,
        position: [x, y, z],
        galaxyId: galaxy.id,
        featured: false,
        index: nodes.length,
      };
      nodes.push(item);
      byId.set(id, item);
      indices.push(item.index);
    }
    featured.forEach((node, i) => {
      const angle = i * 2.399963 + galaxy.rotation;
      const radius = 3.1 + Math.sqrt(i) * 3.65;
      const item: PositionedNode = {
        node,
        position: [
          galaxy.center[0] + Math.cos(angle) * radius,
          galaxy.center[1] + Math.sin(angle) * radius * 0.67,
          galaxy.center[2] + ((i % 3) - 1) * 2.8,
        ],
        galaxyId: galaxy.id,
        featured: true,
        index: nodes.length,
      };
      nodes.push(item);
      byId.set(node.id, item);
      indices.push(item.index);
    });
    categoryIndex.set(galaxy.id, indices);
  }
  return {
    nodes,
    byId,
    categoryIndex,
    featured: nodes.filter((item) => item.featured),
  };
}

export let atlas = buildAtlas();

export function replaceAtlas(source: AtlasSource) {
  atlas = buildAtlas(source);
  setActiveGalaxies(source.galaxies);
}
