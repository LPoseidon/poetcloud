import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, LineBasicMaterial } from "three";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { useAtlasStore } from "../../stores/useAtlasStore";

export function Connections() {
  const selectedId = useAtlasStore((s) => s.selectedId);
  const showLinks = useAtlasStore((s) => s.showLinks);
  const material = useRef<LineBasicMaterial>(null);
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    const item = selectedId ? atlas.byId.get(selectedId) : null;
    if (!item) return result;
    const points: number[] = [];
    const ids = [
      ...item.node.relatedIds,
      ...(item.node.parentId ? [item.node.parentId] : []),
    ];
    ids.forEach((id) => {
      const related = atlas.byId.get(id);
      if (related) points.push(...item.position, ...related.position);
    });
    result.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(points), 3),
    );
    return result;
  }, [selectedId]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (material.current)
      material.current.opacity = 0.27 + 0.1 * Math.sin(clock.elapsedTime * 1.3);
  });
  if (!selectedId || !showLinks) return null;
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        ref={material}
        color="#bfd7ff"
        transparent
        opacity={0.36}
        depthWrite={false}
      />
    </lineSegments>
  );
}

export function SelectionHalo() {
  const selectedId = useAtlasStore((s) => s.selectedId);
  const group = useRef<import("three").Group>(null);
  const item = selectedId ? atlas.byId.get(selectedId) : null;
  useFrame(({ clock, camera }) => {
    if (!group.current) return;
    group.current.lookAt(camera.position);
    const scale = 1 + ((clock.elapsedTime * 0.28) % 1.3);
    group.current.scale.setScalar(scale);
  });
  if (!item) return null;
  return (
    <group ref={group} position={item.position}>
      <mesh>
        <ringGeometry args={[0.5, 0.55, 64]} />
        <meshBasicMaterial
          color="#d9e9ff"
          transparent
          opacity={0.47}
          depthWrite={false}
          side={2}
        />
      </mesh>
      <mesh>
        <ringGeometry args={[0.8, 0.82, 64]} />
        <meshBasicMaterial
          color="#91b6ff"
          transparent
          opacity={0.19}
          depthWrite={false}
          side={2}
        />
      </mesh>
    </group>
  );
}
