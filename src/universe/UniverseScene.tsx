import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { CameraRig } from "./camera/CameraRig";
import { StarField } from "./particles/StarField";
import { GalaxyStructures } from "./galaxies/GalaxyStructures";
import { GalaxyLabelTracker } from "./galaxies/GalaxyLabelTracker";
import { Connections, SelectionHalo } from "./effects/Connections";
import { FlightTrail } from "./effects/FlightTrail";
import { useAtlasStore } from "../stores/useAtlasStore";

function PerformanceGovernor() {
  const quality = useAtlasStore((s) => s.quality);
  const setAutoLow = useAtlasStore((s) => s.setAutoLow);
  const setPerformance = useAtlasStore((s) => s.setPerformance);
  const samples = useRef({
    frames: 0,
    seconds: 0,
    totalFrames: 0,
    totalSeconds: 0,
    done: false,
  });
  const renderer = useThree((s) => s.gl);
  useEffect(() => {
    const previous = renderer.info.autoReset;
    renderer.info.autoReset = false;
    renderer.info.reset();
    return () => {
      renderer.info.autoReset = previous;
    };
  }, [renderer]);
  useFrame(({ gl }, delta) => {
    samples.current.frames++;
    samples.current.seconds += Math.min(delta, 0.2);
    samples.current.totalFrames++;
    samples.current.totalSeconds += Math.min(delta, 0.2);
    if (samples.current.seconds >= 1.5) {
      const fps = samples.current.frames / samples.current.seconds;
      const frameCount = samples.current.frames;
      queueMicrotask(() => {
        const browserPerformance = performance as Performance & {
          memory?: { usedJSHeapSize: number };
        };
        setPerformance({
          fps: Math.round(fps),
          calls: Math.round(gl.info.render.calls / frameCount),
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
          heapMb: browserPerformance.memory
            ? Math.round(browserPerformance.memory.usedJSHeapSize / 1048576)
            : null,
        });
        gl.info.reset();
      });
      if (
        quality === "auto" &&
        !samples.current.done &&
        samples.current.totalSeconds >= 7
      ) {
        if (samples.current.totalFrames / samples.current.totalSeconds < 27)
          setAutoLow(true);
        samples.current.done = true;
      }
      samples.current.frames = 0;
      samples.current.seconds = 0;
    }
  });
  return null;
}

function VisibilityController() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  useEffect(() => {
    const update = () => setFrameloop(document.hidden ? "never" : "always");
    document.addEventListener("visibilitychange", update);
    update();
    return () => document.removeEventListener("visibilitychange", update);
  }, [setFrameloop]);
  return null;
}

function SceneContents() {
  const quality = useAtlasStore((s) => s.quality);
  const autoLow = useAtlasStore((s) => s.autoLow);
  const effective = quality === "auto" ? (autoLow ? "low" : "high") : quality;
  return (
    <>
      <color attach="background" args={["#030711"]} />
      <fog attach="fog" args={["#030711", 130, 300]} />
      <StarField />
      <GalaxyStructures />
      <GalaxyLabelTracker />
      <Connections />
      <FlightTrail />
      <SelectionHalo />
      <CameraRig />
      <PerformanceGovernor />
      <VisibilityController />
      {effective !== "low" && (
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={effective === "high" ? 0.45 : 0.26}
            luminanceThreshold={0.62}
            mipmapBlur
          />
        </EffectComposer>
      )}
    </>
  );
}

export function UniverseScene() {
  const quality = useAtlasStore((s) => s.quality);
  const autoLow = useAtlasStore((s) => s.autoLow);
  const dpr: [number, number] =
    quality === "low" || (quality === "auto" && autoLow)
      ? [1, 1]
      : quality === "medium"
        ? [1, 1.35]
        : [1, 1.7];
  return (
    <Canvas
      className="universe-canvas"
      camera={{ position: [0, 20, 172], fov: 58, near: 0.1, far: 400 }}
      dpr={dpr}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        alpha: false,
      }}
    >
      <SceneContents />
    </Canvas>
  );
}
