import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";

export function GalaxyLabelTracker() {
  const positions = useMemo(
    () =>
      galaxies.map(
        (g) =>
          new Vector3(
            g.center[0],
            g.center[1] - g.radius * 0.37,
            g.center[2] + 3,
          ),
      ),
    [],
  );
  useFrame(({ camera, size }) => {
    const occupied: Array<{ x: number; y: number }> = [];
    positions.forEach((position, i) => {
      const label = document.getElementById(`galaxy-label-${galaxies[i].id}`);
      if (!label) return;
      const projection = position.clone().project(camera);
      const projectedX = ((projection.x + 1) * size.width) / 2;
      const projectedY = ((-projection.y + 1) * size.height) / 2;
      const x =
        size.width < 650
          ? Math.max(62, Math.min(size.width - 62, projectedX))
          : projectedX;
      const y =
        size.width < 650
          ? Math.max(100, Math.min(size.height - 135, projectedY))
          : projectedY;
      const collision = occupied.some(
        (other) => Math.abs(other.x - x) < 135 && Math.abs(other.y - y) < 58,
      );
      const visible =
        projection.z <= 1 &&
        projection.z >= -1 &&
        (size.width < 650 ||
          (x > -80 &&
            x < size.width + 80 &&
            y > -40 &&
            y < size.height + 40)) &&
        !collision;
      label.style.display = visible ? "block" : "none";
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
      label.style.opacity = `${Math.max(0.52, Math.min(1, 1.12 - camera.position.distanceTo(position) / 350))}`;
      if (visible) occupied.push({ x, y });
    });
  });
  return null;
}
