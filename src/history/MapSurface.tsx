import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { CircleHelp, X } from 'lucide-react'
import { places, type PlaceRecord } from './locations'
import { coord, landPath, path, priority, px, ridges, streams, zoomAt, type MapCamera } from './mapGeometry'
import { sceneryByPlace } from './scenery'

type Point = { x:number; y:number }
type Hit = { id:string; from:Point; now:Point }
const waterNames = [
  ['长 江',105.4,29.31],['黄 河',111.5,35.2],['汉 水',110,33.21],['湘 江',111.8,27.4],
  ['黄 海',123.4,35.2],['东 海',123.9,28.9],['南 海',113.2,19.5],
] as const
const graticule = [
  ...Array.from({length:13},(_,i)=>path([px([90+i*4,47]),px([90+i*4,14])])),
  ...Array.from({length:9},(_,i)=>path([px([87,14+i*4]),px([141,14+i*4])])),
].join(' ')

interface Props {
  camera:MapCamera; selected:string; routePoints:string[]; onPlace:(id:string)=>void
  onCamera:(change:(camera:MapCamera)=>MapCamera)=>void; onRatio:(ratio:number)=>void
}

export default function MapSurface({camera,selected,routePoints,onPlace,onCamera,onRatio}:Props) {
  const surface=useRef<SVGSVGElement>(null)
  const gesture=useRef({ fingers:new Map<number,Hit>(), moved:false })
  const [size,setSize]=useState({width:800,height:480})
  const [nearby,setNearby]=useState<PlaceRecord[]>([])
  const ratio=size.width/size.height, unit=camera.width/size.width, height=camera.width/ratio
  const left=camera.x-camera.width/2, top=camera.y-height/2
  const routeSet=new Set(routePoints)

  useLayoutEffect(()=>{
    const element=surface.current!
    function measure({width,height}:{width:number;height:number}){
      if(width>0&&height>0){setSize({width,height});onRatio(width/height)}
    }
    measure(element.getBoundingClientRect())
    const observer=new ResizeObserver(([entry])=>measure(entry.contentRect))
    observer.observe(element)
    function wheel(e:WheelEvent){
      e.preventDefault()
      const rect=element.getBoundingClientRect()
      const factor=Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.003)
      onCamera(before=>zoomAt(before,factor,
        before.x+(e.clientX-rect.left-rect.width/2)*before.width/rect.width,
        before.y+(e.clientY-rect.top-rect.height/2)*before.width/rect.width))
    }
    element.addEventListener('wheel',wheel,{passive:false})
    return ()=>{observer.disconnect();element.removeEventListener('wheel',wheel)}
  },[onCamera,onRatio])

  const onScreen = places.filter(p=>{
    const [x,y]=coord(p.id), margin=12*unit
    return x>=left+margin&&x<=left+camera.width-margin&&y>=top+margin&&y<=top+height-margin
  }).sort((a,b)=>rank(b.id)-rank(a.id))
  function rank(id:string){return (id===selected?100:0)+(routeSet.has(id)?20:0)+(sceneryByPlace[id]?5:0)+(priority.includes(id)?2:0)}
  const markers:{ x:number; y:number; places:PlaceRecord[] }[]=[]
  for(const place of onScreen){
    const [x,y]=coord(place.id)
    const group=markers.find(m=>Math.hypot(m.x-x,m.y-y)<23*unit)
    if(group)group.places.push(place)
    else markers.push({x,y,places:[place]})
  }

  function openMarker(id:string){
    const group=markers.find(marker=>marker.places[0].id===id)
    if(group&&group.places.length>1){setNearby(group.places);return}
    setNearby([])
    onPlace(id)
  }
  function start(e:PointerEvent<SVGSVGElement>){
    if(e.button!==0)return
    const state=gesture.current, point={x:e.clientX,y:e.clientY}
    if(!state.fingers.size)state.moved=false
    else state.moved=true
    const id=(e.target as Element).closest('[data-marker]')?.getAttribute('data-marker')??''
    state.fingers.set(e.pointerId,{id,from:point,now:point})
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const state=gesture.current, finger=state.fingers.get(e.pointerId)
    if(!finger)return
    const now={x:e.clientX,y:e.clientY}, previous=finger.now
    const other=[...state.fingers.values()].find(item=>item!==finger)?.now
    if(!state.moved&&Math.hypot(now.x-finger.from.x,now.y-finger.from.y)<5)return
    state.moved=true
    finger.now=now
    setNearby([])
    const rect=e.currentTarget.getBoundingClientRect()
    onCamera(before=>{
      const scale=before.width/rect.width
      if(!other)return {...before,x:before.x-(now.x-previous.x)*scale,y:before.y-(now.y-previous.y)*scale}
      const previousDistance=Math.max(10,Math.hypot(previous.x-other.x,previous.y-other.y))
      const nextDistance=Math.max(10,Math.hypot(now.x-other.x,now.y-other.y))
      const next=zoomAt(before,previousDistance/nextDistance,
        before.x+((previous.x+other.x)/2-rect.left-rect.width/2)*scale,
        before.y+((previous.y+other.y)/2-rect.top-rect.height/2)*scale)
      const newScale=next.width/rect.width
      return {...next,x:next.x-(now.x-previous.x)*newScale/2,y:next.y-(now.y-previous.y)*newScale/2}
    })
  }
  function end(e:PointerEvent<SVGSVGElement>){
    const state=gesture.current, finger=state.fingers.get(e.pointerId)
    state.fingers.delete(e.pointerId)
    if(e.type==='pointerup'&&finger&&!state.moved&&finger.id)openMarker(finger.id)
  }

  const labelRects:number[][]=[]
  return <div className="geo-map">
    <svg ref={surface} tabIndex={0} viewBox={`${left} ${top} ${camera.width} ${height}`} role="group"
      aria-label="山河地图，可拖动，使用方向键移动、加减键缩放"
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onKeyDown={e=>{
        if(e.target!==e.currentTarget)return
        const directions:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}}
        const step=directions[e.key]
        if(step){e.preventDefault();onCamera(c=>({...c,x:c.x+step.x*c.width*.12,y:c.y+step.y*c.width*.12}))}
        if(['+','=','-'].includes(e.key)){e.preventDefault();onCamera(c=>zoomAt(c,e.key==='-'?1.3:.77))}
      }}>
      <defs>
        <linearGradient id="geo-land-tone" x2="1" y2="1"><stop stopColor="#d9ddc2"/><stop offset=".53" stopColor="#e9e6ce"/><stop offset="1" stopColor="#e5e9d6"/></linearGradient>
        <radialGradient id="geo-terrain"><stop stopColor="#87926c" stopOpacity=".28"/><stop offset="1" stopColor="#a6aa82" stopOpacity="0"/></radialGradient>
      </defs>
      <path d={landPath} fill="url(#geo-land-tone)" stroke="#a2b3a0" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
      <path d={graticule} fill="none" stroke="#809684" opacity=".21" strokeWidth=".75" vectorEffect="non-scaling-stroke"/>
      {ridges.map(({name,pos,rotation})=>{
        const [x,y]=px(pos)
        return <g key={name} transform={`translate(${x} ${y}) rotate(${rotation})`}>
          <ellipse rx="92" ry="30" fill="url(#geo-terrain)"/>
          {[1,2,3,4].map(n=><path key={n} d={`M${-83+n*4} ${9-n*4}q18 -8 32 -3t26 -4t22 -1t${45-n*5} -9`} fill="none" stroke="#8d9671" opacity=".33" strokeWidth=".73"/>)}
          {camera.width>180&&<text y="13" className="geo-land-label" fontSize={10.5*unit} textAnchor="middle">{name}</text>}
        </g>
      })}
      {streams.map(s=><path key={s.name} d={path(s.points.map(px))} fill="none" stroke={s.name==='运河'?'#998859':'#67969d'}
        opacity={s.name==='长江'?.93:.73} strokeWidth={s.name==='长江'?2.4:1.35} vectorEffect="non-scaling-stroke" strokeDasharray={s.name==='运河'?'2 3':undefined}/>)}
      {waterNames.map(([name,lng,lat])=>{const [x,y]=px([lng,lat]);return <text key={name} x={x} y={y} className="geo-water-label" fontSize={11*unit}>{name}</text>})}
      {routePoints.length>1&&<g fill="none" strokeLinecap="round">
        <path d={path(routePoints.map(coord))} stroke="#f8f2dc" opacity=".92" strokeWidth="4" strokeDasharray="6 5" vectorEffect="non-scaling-stroke"/>
        <path d={path(routePoints.map(coord))} stroke="#a6513d" strokeWidth="1.9" strokeDasharray="6 5" vectorEffect="non-scaling-stroke"/>
      </g>}
      {markers.map(({x,y,places:group})=>{
        const place=group[0], active=group.some(p=>p.id===selected)
        const highlighted=active||group.some(p=>routeSet.has(p.id))
        const hasScenery=group.some(p=>sceneryByPlace[p.id])
        const showLabel=highlighted||hasScenery||priority.includes(place.id)||camera.width<500
        const width=(place.name.length*(active?15:12)+(group.length>1?13:0))*unit
        const label=showLabel&&[[x+11*unit,y-7*unit],[x-width-10*unit,y-7*unit],[x+10*unit,y+16*unit]].find(([tx,ty])=>
          tx>left&&tx+width<left+camera.width&&ty-13*unit>top&&ty<top+height&&
          !labelRects.some(([l,t,r,b])=>tx<r&&tx+width>l&&ty-13*unit<b&&ty>t))
        if(label)labelRects.push([label[0],label[1]-13*unit,label[0]+width,label[1]+3*unit])
        const caption=group.length>1?`附近地点：${group.map(p=>p.name).join('、')}`:place.name
        return <g key={place.id} className={`geo-marker${highlighted?' on-route':''}${hasScenery?' has-scenery':''}`} data-marker={place.id} tabIndex={0} role="button" aria-label={caption} aria-pressed={active}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMarker(place.id)}}}
          onClick={e=>{if(e.detail===0)openMarker(place.id)}}>
          <title>{caption}</title>
          <circle cx={x} cy={y} r={15*unit} fill="transparent"/>
          {active&&<circle className="geo-active-ring" cx={x} cy={y} r={12*unit} vectorEffect="non-scaling-stroke"/>}
          <circle className="geo-marker-dot" cx={x} cy={y} r={(active?7:highlighted?5.5:hasScenery?4.5:3.1)*unit} vectorEffect="non-scaling-stroke"/>
          {label&&<text x={label[0]} y={label[1]} fontSize={(active?15:12)*unit} strokeWidth={2.9*unit}>
            {place.name}{group.length>1&&<tspan className="geo-cluster-count" dx={4*unit} fontSize={9.5*unit}>{group.length}</tspan>}
          </text>}
        </g>
      })}
    </svg>
    <span className="geo-north" aria-hidden="true"><b>北</b><i/></span>
    <div className="geo-map-key" aria-hidden="true"><span><i/>行旅站点</span><span><i/>实景地点</span></div>
    <span className="geo-help"><CircleHelp size={14}/> 拖动地图 · 滚轮或双指缩放</span>
    {nearby.length>0&&<div className="geo-nearby">
      <header>附近地点<button aria-label="关闭附近地点" onClick={()=>setNearby([])}><X size={15}/></button></header>
      {nearby.map(p=><button key={p.id} onClick={()=>{setNearby([]);onPlace(p.id)}}>{p.name}</button>)}
    </div>}
  </div>
}
