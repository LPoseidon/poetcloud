import { PerspectiveCamera, Ray, Vector3 } from "three";
import type { PositionedNode } from "../../data/schemas/universe";

export class SpatialIndex {
  private cells = new Map<string, number[]>();
  private cellSize = 5;
  private nodes: PositionedNode[];

  constructor(nodes: PositionedNode[]) {
    this.nodes = nodes;
    nodes.forEach((item, index) => {
      const [x, y, z] = item.position;
      const key = this.key(
        Math.floor(x / this.cellSize),
        Math.floor(y / this.cellSize),
        Math.floor(z / this.cellSize),
      );
      const cell = this.cells.get(key);
      if (cell) cell.push(index);
      else this.cells.set(key, [index]);
    });
  }

  private key(x: number, y: number, z: number) {
    return `${x},${y},${z}`;
  }

  pick(
    ray: Ray,
    camera: PerspectiveCamera,
    pointer: { x: number; y: number },
    height: number,
    visible: Set<number>,
  ): PositionedNode | null {
    const checked = new Set<number>();
    const sample = new Vector3();
    const world = new Vector3();
    let best: PositionedNode | null = null;
    let bestPixels = 13;
    for (let distance = 5; distance <= 260; distance += 4) {
      ray.at(distance, sample);
      const cx = Math.floor(sample.x / this.cellSize);
      const cy = Math.floor(sample.y / this.cellSize);
      const cz = Math.floor(sample.z / this.cellSize);
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++) {
            const cell = this.cells.get(this.key(cx + dx, cy + dy, cz + dz));
            if (!cell) continue;
            for (const index of cell) {
              if (!visible.has(index)) continue;
              if (checked.has(index)) continue;
              checked.add(index);
              const item = this.nodes[index];
              world.set(...item.position).project(camera);
              if (world.z < -1 || world.z > 1) continue;
              const px = ((world.x - pointer.x) * height * camera.aspect) / 2;
              const py = ((world.y - pointer.y) * height) / 2;
              const pixels = Math.hypot(px, py) / (item.featured ? 1.4 : 1);
              if (pixels < bestPixels) {
                bestPixels = pixels;
                best = item;
              }
            }
          }
    }
    return best;
  }
}
