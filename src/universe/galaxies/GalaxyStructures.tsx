import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Color } from "three";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";

function OrbitRing({
  radius,
  color,
  tilt,
}: {
  radius: number;
  color: string;
  tilt: number;
}) {
  const geometry = useMemo(() => {
    const values = new Float32Array(240 * 6);
    for (let i = 0; i < 240; i++) {
      for (let edge = 0; edge < 2; edge++) {
        const angle = ((i + edge) / 240) * Math.PI * 2;
        values.set(
          [
            Math.cos(angle) * radius,
            Math.sin(angle) * radius * 0.61,
            Math.sin(angle * 2) * tilt,
          ],
          i * 6 + edge * 3,
        );
      }
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new BufferAttribute(values, 3));
    return result;
  }, [radius, tilt]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        color={new Color(color)}
        transparent
        opacity={0.085}
        depthWrite={false}
      />
    </lineSegments>
  );
}

export function GalaxyStructures() {
  return (
    <>
      {galaxies.map((galaxy) => (
        <group key={galaxy.id} position={galaxy.center}>
          <OrbitRing
            radius={galaxy.radius * 0.58}
            color={galaxy.color}
            tilt={1.5}
          />
          <OrbitRing
            radius={galaxy.radius * 0.94}
            color={galaxy.color}
            tilt={2.5}
          />
        </group>
      ))}
    </>
  );
}
