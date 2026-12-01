import { useEffect, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Vector3 } from "three";
import { atlas } from "../../algorithms/layout/generateAtlas";
import { activeGalaxies as galaxies } from "../../data/loaders/atlasSource";
import { useAtlasStore } from "../../stores/useAtlasStore";

const overviewPosition = new Vector3(0, 7, 126);
const origin = new Vector3(0, -2, -12);

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const { camera } = useThree();
  const entered = useAtlasStore((s) => s.entered);
  const focus = useAtlasStore((s) => s.focus);
  const revision = useAtlasStore((s) => s.focusRevision);
  const reducedMotion = useAtlasStore((s) => s.reducedMotion);
  const paused = useAtlasStore((s) => s.paused);
  const finishIntro = useAtlasStore((s) => s.finishIntro);

  useEffect(() => {
    if (!entered || !controls.current) return;
    tween.current?.kill();
    let target = origin.clone();
    let position = overviewPosition.clone();
    let duration = 2.4;
    if (focus.kind === "galaxy") {
      const galaxy = galaxies.find((item) => item.id === focus.id);
      if (galaxy) {
        target = new Vector3(...galaxy.center);
        position = target.clone().add(new Vector3(0, 2, 48));
        duration = 2.2;
      }
    } else if (focus.kind === "node") {
      const item = atlas.byId.get(focus.id);
      if (item) {
        target = new Vector3(...item.position).add(new Vector3(3.8, 0, 0));
        position = target.clone().add(new Vector3(0, 1.4, 18));
        duration = 1.9;
      }
    } else if (revision === 1 && !reducedMotion) {
      camera.position.set(0, 20, 172);
      duration = 4;
    }
    const state = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      tx: controls.current.target.x,
      ty: controls.current.target.y,
      tz: controls.current.target.z,
    };
    tween.current = gsap.to(state, {
      x: position.x,
      y: position.y,
      z: position.z,
      tx: target.x,
      ty: target.y,
      tz: target.z,
      duration: reducedMotion ? 0.01 : duration,
      ease: "power3.inOut",
      overwrite: true,
      onUpdate: () => {
        camera.position.set(state.x, state.y, state.z);
        controls.current?.target.set(state.tx, state.ty, state.tz);
        controls.current?.update();
      },
      onComplete: finishIntro,
    });
    return () => {
      tween.current?.kill();
    };
  }, [camera, entered, focus, revision, reducedMotion, finishIntro]);

  useFrame(({ clock }) => {
    if (!entered && !paused && !reducedMotion && controls.current) {
      const drift = Math.sin(clock.elapsedTime * 0.15) * 1.4;
      camera.position.x += (drift - camera.position.x) * 0.004;
      controls.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.46}
      zoomSpeed={0.72}
      minDistance={9}
      maxDistance={210}
      minPolarAngle={0.17}
      maxPolarAngle={Math.PI - 0.17}
      enablePan={false}
      onStart={() => tween.current?.kill()}
      target={[0, -2, -12]}
    />
  );
}
