import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Raycaster,
  ShaderMaterial,
  Vector2,
} from "three";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { SpatialIndex } from "../../algorithms/spatial/SpatialIndex";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import type { PositionedNode } from "../../data/schemas/universe";
import { useAtlasStore } from "../../stores/useAtlasStore";
import { particleRatio, visibleCount } from "../../utils/quality";
import { starFragmentShader, starVertexShader } from "../shaders/starShaders";

export function StarField() {
  const { gl, camera, size } = useThree();
  const selectedId = useAtlasStore((s) => s.selectedId);
  const hoverId = useAtlasStore((s) => s.hoverId);
  const query = useAtlasStore((s) => s.query);
  const filter = useAtlasStore((s) => s.filter);
  const searchOpen = useAtlasStore((s) => s.searchOpen);
  const paused = useAtlasStore((s) => s.paused);
  const quality = useAtlasStore((s) => s.quality);
  const autoLow = useAtlasStore((s) => s.autoLow);
  const reducedMotion = useAtlasStore((s) => s.reducedMotion);
  const setHover = useAtlasStore((s) => s.setHover);
  const selectNode = useAtlasStore((s) => s.selectNode);
  const ratio = particleRatio(quality, autoLow);
  const index = useMemo(() => new SpatialIndex(atlas.nodes), []);
  const chunks = useMemo(
    () =>
      galaxies.map((galaxy) => {
        const items = (atlas.categoryIndex.get(galaxy.id) ?? []).map(
          (index) => atlas.nodes[index],
        );
        const ordered: PositionedNode[] = [
          ...items.filter((item) => item.featured),
          ...items.filter((item) => !item.featured),
        ];
        const count = ordered.length;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const phases = new Float32Array(count);
        const emphasis = new Float32Array(count).fill(1);
        const baseColor = new Color(galaxy.color);
        ordered.forEach((item, i) => {
          positions.set(item.position, i * 3);
          const color = baseColor
            .clone()
            .multiplyScalar(
              item.featured ? 1 : 0.67 + ((item.index * 73) % 100) / 300,
            );
          colors.set([color.r, color.g, color.b], i * 3);
          sizes[i] = item.featured
            ? 8.5 + item.node.importance * 5
            : 2.1 + item.node.importance * 4.2;
          phases[i] = (item.index * 2.399963) % 6.283;
        });
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new BufferAttribute(positions, 3));
        geometry.setAttribute("aColor", new BufferAttribute(colors, 3));
        geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
        geometry.setAttribute("aPhase", new BufferAttribute(phases, 1));
        geometry.setAttribute("aEmphasis", new BufferAttribute(emphasis, 1));
        geometry.computeBoundingSphere();
        return {
          id: galaxy.id,
          geometry,
          items: ordered,
          featuredCount: ordered.filter((item) => item.featured).length,
        };
      }),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: starVertexShader,
        fragmentShader: starFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPaused: { value: 0 },
          uPixelRatio: { value: 1 },
        },
      }),
    [],
  );
  const visibleSet = useMemo(() => {
    const result = new Set<number>();
    chunks.forEach((chunk) =>
      chunk.items
        .slice(0, visibleCount(chunk.items.length, chunk.featuredCount, ratio))
        .forEach((item) => result.add(item.index)),
    );
    return result;
  }, [chunks, ratio]);

  useEffect(() => {
    chunks.forEach((chunk) =>
      chunk.geometry.setDrawRange(
        0,
        visibleCount(chunk.items.length, chunk.featuredCount, ratio),
      ),
    );
  }, [chunks, ratio]);
  useEffect(
    () => () => {
      chunks.forEach((chunk) => chunk.geometry.dispose());
      material.dispose();
    },
    [chunks, material],
  );

  useEffect(() => {
    const selected = selectedId ? atlas.byId.get(selectedId) : null;
    const related = new Set(selected?.node.relatedIds ?? []);
    if (selected?.node.parentId) related.add(selected.node.parentId);
    const term = query.trim().toLocaleLowerCase();
    chunks.forEach((chunk) => {
      const attribute = chunk.geometry.getAttribute(
        "aEmphasis",
      ) as BufferAttribute;
      const values = attribute.array as Float32Array;
      chunk.items.forEach((item, i) => {
        let value = 1;
        if (selected)
          value =
            item.node.id === selectedId
              ? 1.85
              : related.has(item.node.id)
                ? 1.25
                : item.galaxyId === selected.galaxyId
                  ? 0.32
                  : 0.12;
        else if (searchOpen && (term || filter !== "all")) {
          const match =
            (filter === "all" || item.galaxyId === filter) &&
            (term === "" ||
              item.node.name.toLocaleLowerCase().includes(term) ||
              item.node.description.toLocaleLowerCase().includes(term));
          value = match ? 1.5 : 0.16;
        }
        if (item.node.id === hoverId) value = 1.9;
        values[i] = value;
      });
      attribute.needsUpdate = true;
    });
  }, [chunks, selectedId, hoverId, searchOpen, query, filter]);

  useFrame((_, delta) => {
    if (!paused && !reducedMotion)
      material.uniforms.uTime.value += Math.min(delta, 0.05);
    material.uniforms.uPaused.value = paused || reducedMotion ? 1 : 0;
    material.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);
  });

  useEffect(() => {
    const canvas = gl.domElement;
    const raycaster = new Raycaster();
    let lastMove = 0;
    let down: { x: number; y: number } | null = null;
    const pointer = (event: PointerEvent | MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((event.clientY - rect.top) / rect.height) * 2 + 1,
      };
    };
    const pick = (event: PointerEvent | MouseEvent) => {
      const point = pointer(event);
      raycaster.setFromCamera(new Vector2(point.x, point.y), camera);
      return index.pick(
        raycaster.ray,
        camera as PerspectiveCamera,
        point,
        size.height,
        visibleSet,
      );
    };
    const onMove = (event: PointerEvent) => {
      if (performance.now() - lastMove < 65) return;
      lastMove = performance.now();
      const item = pick(event);
      setHover(
        item?.node.id ?? null,
        item ? { x: event.clientX, y: event.clientY } : null,
      );
      canvas.style.cursor = item ? "pointer" : "grab";
    };
    const onDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY };
    };
    const onUp = (event: PointerEvent) => {
      if (
        !down ||
        Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5
      ) {
        down = null;
        return;
      }
      down = null;
      const item = pick(event);
      if (item) selectNode(item.node.id);
    };
    const onLeave = () => setHover(null);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [gl, camera, size.height, setHover, selectNode, visibleSet, index]);

  return (
    <>
      {chunks.map((chunk) => (
        <points
          key={chunk.id}
          geometry={chunk.geometry}
          material={material}
          frustumCulled
        />
      ))}
    </>
  );
}
