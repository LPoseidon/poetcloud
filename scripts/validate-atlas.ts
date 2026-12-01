import assert from "node:assert/strict";
import {
  atlas,
  buildAtlas,
  replaceAtlas,
} from "../src/algorithms/layout/generateAtlas";
import { featuredNodes, galaxies } from "../src/data/mock/galaxies";
import { activeGalaxies } from "../src/data/loaders/atlasSource";
import { searchAtlas } from "../src/data/loaders/searchAtlas";

const first = buildAtlas();
const second = buildAtlas();
assert.equal(first.nodes.length, 30_000 + featuredNodes.length);
assert.equal(first.byId.size, first.nodes.length);
assert.equal(first.featured.length, featuredNodes.length);
assert.equal(first.categoryIndex.size, galaxies.length);
for (const galaxy of galaxies)
  assert.equal(
    first.categoryIndex.get(galaxy.id)?.length,
    galaxy.count +
      featuredNodes.filter((node) => node.category === galaxy.id).length,
  );
for (const item of first.nodes) {
  assert.ok(
    item.position.every(Number.isFinite),
    `Invalid position: ${item.node.id}`,
  );
  for (const id of item.node.relatedIds)
    assert.ok(first.byId.has(id), `Missing relation: ${item.node.id} -> ${id}`);
}
for (const index of [0, 142, 7501, 19999, first.nodes.length - 1])
  assert.deepEqual(first.nodes[index].position, second.nodes[index].position);
assert.equal(searchAtlas("人工智能")[0]?.node.id, "ai");
assert.equal(searchAtlas("李白", "literature")[0]?.node.id, "libai");
assert.equal(searchAtlas("李白", "technology").length, 0);
const customSource = {
  galaxies: [{ ...galaxies[0], id: "custom", name: "自定义星系", count: 12 }],
  nodes: [
    {
      ...featuredNodes[0],
      id: "custom-node",
      name: "自定义知识",
      category: "custom",
      relatedIds: [],
    },
  ],
};
replaceAtlas(customSource);
assert.equal(atlas.nodes.length, 13);
assert.equal(activeGalaxies[0].name, "自定义星系");
assert.equal(searchAtlas("自定义知识")[0]?.node.id, "custom-node");
console.log(
  `Validated ${first.nodes.length.toLocaleString()} deterministic nodes, ${galaxies.length} galaxies, relations and search.`,
);
