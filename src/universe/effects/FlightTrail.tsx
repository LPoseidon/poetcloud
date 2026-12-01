import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  LineBasicMaterial,
  LineSegments,
  Vector3,
} from "three";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import { useAtlasStore } from "../../stores/useAtlasStore";

function getTarget(focus: ReturnType<typeof useAtlasStore.getState>["focus"]) {
  if (focus.kind === "galaxy") {
    const galaxy = galaxies.find((g) => g.id === focus.id);
    return galaxy ? new Vector3(...galaxy.center) : null;
  }
  if (focus.kind === "node") {
    const item = atlas.byId.get(focus.id);
    return item ? new Vector3(...item.position) : null;
  }
  return new Vector3(0, -2, -12);
}

export function FlightTrail() {
  const focus = useAtlasStore((s) => s.focus);
  const revision = useAtlasStore((s) => s.focusRevision);
  const reducedMotion = useAtlasStore((s) => s.reducedMotion);
  const line = useRef<LineSegments>(null);
  const material = useRef<LineBasicMaterial>(null);
  const previous = useRef(new Vector3(0, -2, -12));
  const started = useRef(0);
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    result.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(60 * 6), 3),
    );
    result.setDrawRange(0, 0);
    return result;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    const target = getTarget(focus);
    if (!target) return;
    const from = previous.current.clone();
    previous.current.copy(target);
    if (revision <= 1 || reducedMotion || from.distanceTo(target) < 20) {
      if (line.current) line.current.visible = false;
      return;
    }
    const middle = from
      .clone()
      .add(target)
      .multiplyScalar(0.5)
      .add(new Vector3(0, 8, 12));
    const curve = new CatmullRomCurve3([from, middle, target]);
    const points = curve.getPoints(60);
    const data = geometry.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < 60; i++) {
      data.setXYZ(i * 2, points[i].x, points[i].y, points[i].z);
      data.setXYZ(i * 2 + 1, points[i + 1].x, points[i + 1].y, points[i + 1].z);
    }
    data.needsUpdate = true;
    geometry.computeBoundingSphere();
    geometry.setDrawRange(0, 0);
    started.current = performance.now();
    if (line.current) line.current.visible = true;
  }, [focus, revision, reducedMotion, geometry]);

  useFrame(() => {
    if (!line.current?.visible || !material.current) return;
    const progress = Math.min(1, (performance.now() - started.current) / 2300);
    geometry.setDrawRange(0, Math.floor(progress * 60) * 2);
    material.current.opacity = 0.28 * (1 - progress);
    if (progress >= 1) line.current.visible = false;
  });
  return (
    <lineSegments ref={line} geometry={geometry} visible={false}>
      <lineBasicMaterial
        ref={material}
        color="#a7d6ff"
        transparent
        opacity={0}
        depthWrite={false}
      />
    </lineSegments>
  );
}
