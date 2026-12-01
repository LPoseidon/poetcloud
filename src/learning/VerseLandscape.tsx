import { useEffect, useRef } from "react";
import { mountLandscape, sceneNames, type SceneKind } from "./poemArt";

export function VerseLandscape({kind,motion,description=true}:{kind:SceneKind;motion:boolean;description?:boolean}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>canvas.current ? mountLandscape(canvas.current,kind,motion) : undefined,[kind,motion]);
  return <canvas ref={canvas} className="verse-landscape" role={description?"img":undefined} aria-hidden={!description} aria-label={description?`诗意绘景 · ${sceneNames[kind]}`:undefined}/>;
}
