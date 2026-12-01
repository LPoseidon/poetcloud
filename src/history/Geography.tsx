import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, MapPin, Route, ZoomIn, ZoomOut } from 'lucide-react'
import { journeys, places, placeLinks } from './history'
import { poems } from '../poetry/poems'
import type { HistoryProps } from './HistoryView'
type Coord = [number,number]
const streams:{name:string;points:Coord[]}[]=[
  {name:'长江',points:[[100.2,26.9],[101.1,27.9],[102.1,26.1],[103.3,26.5],[103.9,28.6],[104.63,28.76],[105.44,28.88],[106.56,29.56],[107.40,29.72],[108.36,30.82],[109.58,31.04],[110.04,31.02],[110.7,30.98],[111.30,30.70],[112.2,30.33],[112.54,29.78],[113.1,29.45],[113.78,29.98],[114.30,30.54],[114.85,30.45],[115.2,30.16],[115.98,29.72],[116.22,29.75],[116.60,30.03],[117.05,30.50],[117.81,30.91],[118.36,31.35],[118.76,32.12],[119.44,32.25],[120.01,31.95],[121.1,31.78],[121.83,31.47]]},
  {name:'黄河',points:[[98.1,35],[100.50,34.1],[102.08,33.66],[102.1,35.93],[103.83,36.06],[104.70,36.6],[105.60,37.54],[106.40,38.50],[106.80,39.6],[107.4,40.7],[109.90,40.55],[111.1,39.95],[110.7,38.9],[110.50,37.5],[110.42,36.2],[110.30,34.62],[111.19,34.78],[112.44,34.91],[113.65,34.92],[114.31,34.81],[115.11,35.25],[116.05,35.95],[116.99,36.70],[117.6,37.25],[119.18,37.80]]},
  {name:'汉水',points:[[106.70,33.08],[107.03,33.07],[108.11,32.94],[109.02,32.69],[110.8,32.67],[111.48,32.54],[112.14,32.06],[112.39,31.70],[112.65,30.81],[113.48,30.45],[114.27,30.57]]},
  {name:'湘江',points:[[110.80,25.61],[111.62,26.44],[112.57,26.90],[112.96,27.84],[112.95,28.18],[112.96,28.82],[112.88,29.34],[113.10,29.45]]},
  {name:'赣江',points:[[114.92,25.85],[114.98,27.1],[115.13,27.58],[115.79,28.3],[115.91,28.67],[116.10,29.10],[116.22,29.75]]},
  {name:'运河',points:[[116.46,39.9],[117.18,39.12],[116.33,37.45],[115.99,36.46],[116.58,35.43],[117.22,34.27],[118.56,34.12],[119.02,33.61],[119.42,32.39],[119.44,32.25],[119.97,31.78],[120.61,31.31],[120.76,30.77],[120.16,30.25]]},
]
const ridges:{name:string;pos:Coord;rotation:number}[]=[
  {name:'秦 岭',pos:[108.2,33.73],rotation:4},{name:'大 巴 山',pos:[107.50,31.92],rotation:17},{name:'巫 山',pos:[110.20,31.68],rotation:-35},
  {name:'南 岭',pos:[112.9,25.23],rotation:2},{name:'武 夷 山',pos:[117.65,27.61],rotation:-40},{name:'太 行 山',pos:[113.3,37.05],rotation:-45},
]
const priority=['长安','洛阳','黄鹤楼','庐山','洞庭湖','扬州','杭州','三峡','泰山']
export default function Geography({poetId,onPoet,onPoem,initialPlace}:HistoryProps) {
  const resolve=(id:string|undefined)=>places.find(p=>id?.includes(p.id))?.id??'黄鹤楼'
  const [id,setId]=useState(()=>resolve(initialPlace)),[route,setRoute]=useState(journeys[poetId]?poetId:'')
  const [filter,setFilter]=useState('全部'),[zoom,setZoom]=useState(1)
  useEffect(()=>{if(initialPlace)setId(resolve(initialPlace))},[initialPlace])
  const place=places.find(p=>p.id===id)!
  const px=(ll:Coord):Coord=>[(ll[0]-102.1)*32.4+16,(37.5-ll[1])*40.4+24]
  const coord=(name:string):Coord=>{const p=places.find(p=>p.id===name)!;return px([p.lng,p.lat])}
  const selected=coord(id)
  const extent=useMemo(()=>{
    const western=id==='阳关'
    const width=(western?990:704)/zoom, height=width*.61
    const minX=western?-270:0
    const left=Math.max(minX,Math.min(711-width,selected[0]-width/2))
    const top=Math.max(-105,Math.min(506-height,selected[1]-height/2))
    return {left,top,width,height}
  },[id,zoom,selected[0],selected[1]])
  const inBounds=(pt:Coord)=>pt[0]>extent.left+10&&pt[0]<extent.left+extent.width-10&&pt[1]>extent.top+10&&pt[1]<extent.top+extent.height-10
  const d=(points:Coord[])=>points.map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(2)).join(' ')).join(' ')
  const links=placeLinks.filter(l=>l.place===id &&(filter==='全部'||l.role===filter))
  const relatedPoems=poems.filter(p=>links.some(l=>l.title&&p.title.includes(l.title)&&p.poetId===l.poet))
  const routePoints=journeys[route]??[]
  const sortedPlaces=[...places].sort((a,b)=>Number(b.id===id)*100-Number(a.id===id)*100+Number(priority.includes(b.id))-Number(priority.includes(a.id)))
  const labelRects:number[][]=[]
  const visible=sortedPlaces.filter(p=>inBounds(coord(p.id))).map(p=>{
    const [x,y]=coord(p.id),w=p.name.length*12+5
    const candidates=[[x+7,y-6],[x-w-7,y-6],[x+7,y+15],[x-w-7,y+15],[x+4,y-17]]
    const label=candidates.find(([tx,ty])=>tx>extent.left&&tx+w<extent.left+extent.width&&ty>extent.top+12&&ty<extent.top+extent.height&&!labelRects.some(([l,t,r,b])=>tx<r&&tx+w>l&&ty-12<b&&ty>t))
    if(label)labelRects.push([label[0],label[1]-12,label[0]+w,label[1]+3])
    return {p,x,y,label}
  })
  return <div className="hist-split"><section className="hist-chart"><div className="hist-tools">
    <select aria-label="选择古代地名" value={id} onChange={e=>{setId(e.target.value);setFilter('全部')}}>{places.map(p=><option key={p.id}>{p.name}</option>)}</select>
    <select aria-label="查看诗人行旅" value={route} onChange={e=>{setRoute(e.target.value);if(journeys[e.target.value]){setId(journeys[e.target.value][0]);setFilter('全部')}}}><option value="">全部足迹</option>{Object.keys(journeys).map(r=><option key={r} value={r}>{r}行旅</option>)}</select>
    <button aria-label="放大地图" onClick={()=>setZoom(z=>Math.min(2.8,z+.4))}><ZoomIn/></button><button aria-label="缩小地图" onClick={()=>setZoom(z=>Math.max(1,z-.4))}><ZoomOut/></button>
    </div><div className="hist-plot map-plot"><svg viewBox={`${extent.left} ${extent.top} ${extent.width} ${extent.height}`} role="img" aria-label="中国古诗山水地点图">
    <defs><pattern id="geogrid" width="64.8" height="80.8" patternUnits="userSpaceOnUse" x={px([102,38])[0]} y={px([102,38])[1]}><path d="M0 80.8V0H64.8" stroke="#889b99" strokeWidth=".65" opacity=".23" fill="none"/></pattern><radialGradient id="terrain-glow"><stop stopColor="#779082" stopOpacity=".15"/><stop offset="1" stopColor="#6f7e76" stopOpacity="0"/></radialGradient></defs>
    <rect x="-290" y="-250" width="1100" height="905" fill="url(#geogrid)"/>
    {ridges.map(({name,pos,rotation})=>{const [x,y]=px(pos);return <g key={name} transform={`translate(${x} ${y}) rotate(${rotation})`}><ellipse rx="84" ry="26" fill="url(#terrain-glow)"/>{[1,2,3].map((n)=><path key={n} d={`M-65 ${9-n*3}q18 -8 32 -3t26 -4t22 -1t36 -9`} fill="none" stroke="#859b83" opacity=".26" strokeWidth=".8"/>)}<text y="12" fill="#a2b2a0" fontSize="9" textAnchor="middle">{name}</text></g>})}
    {streams.map(s=><path key={s.name} d={d(s.points.map(px))} fill="none" stroke={s.name==='运河'?'#998e76':'#6d9eaa'} opacity={s.name==='长江'?.85:.57} strokeWidth={s.name==='长江'?2.1:1.15} strokeDasharray={s.name==='运河'?'2 3':undefined}/>)}
    {([['长 江',105.4,29.31],['黄 河',111.5,35.2],['汉 水',110,33.21],['湘 江',111.8,27.4]] as const).map(([s,lng,lat])=>{const [x,y]=px([lng,lat]);return <text key={s} x={x} y={y} fill="#91aeb6" fontSize="9">{s}</text>})}
    {!!routePoints.length&&<path className="geo-trail" d={d(routePoints.map(coord))} stroke="#edc389" fill="none" strokeWidth="1.7" strokeDasharray="6 5"/>}
    {visible.map(({p,x,y,label})=><g key={p.id} role="button" aria-label={p.name} tabIndex={0} onClick={()=>{setId(p.id);setFilter('全部')}} onKeyDown={e=>{if(e.key==='Enter'){setId(p.id);setFilter('全部')}}} className="geo-place" opacity={!route||routePoints.includes(p.id)||p.id===id?1:.65}>
      <title>{p.name} · {p.modern}</title><circle cx={x} cy={y} r="8" fill="transparent"/>{p.id===id&&<><circle cx={x} cy={y} r="11" fill="none" stroke="#d9ae77" strokeDasharray="7 3"/><circle cx={x} cy={y} r="7" fill="#e9bf81" fillOpacity=".19"/></>}
      <circle cx={x} cy={y} r={p.id===id||routePoints.includes(p.id)?3.5:2.5} fill={p.id===id||routePoints.includes(p.id)?'#f1c68e':'#bac7bb'}/>
      {label&&<text x={label[0]} y={label[1]} fontSize={p.id===id?13:11} fill={p.id===id?'#ffdba4':'#d1d8d3'}>{p.name}</text>}</g>)}
    </svg><span className="geo-compass">N<br/>↑</span></div>
    <p className="hist-muted"><MapPin size={14}/>地点为古今对照的近似坐标。河流和山脉作区域示意。</p>
    {!!routePoints.length&&<><h4><Route size={16}/> {route}行旅</h4><div className="hist-chiprow">{routePoints.map((p,i)=><button key={p} className={id===p?'is-on':''} onClick={()=>{setId(p);setFilter('全部')}}>{i+1} · {p}</button>)}</div><p className="hist-muted">虚线按生平先后连接有记录的节点，实际途经道路未详。</p></>}
    </section><aside className="hist-evidence"><span className="hist-kicker">古今地名对照</span><h3>{place.name}</h3><div className="hist-date">{place.modern}</div><p>{place.context}</p>
      <div className="hist-chiprow geo-role">{['全部','到访','描写','写作','提及'].map(f=><button key={f} className={filter===f?'is-on':''} onClick={()=>setFilter(f)}>{f}</button>)}</div>
      {links.map((l,i)=><div key={i} className="geo-link"><small>{l.role}</small><button onClick={()=>onPoet(l.poet)}>{l.poet}<ChevronRight size={14}/></button><p>{l.note}</p><span>{l.source}</span></div>)}
      {!links.length&&<p className="hist-muted">本站尚未收录此处的{filter}证据。</p>}
      {relatedPoems.map(p=><button className="hist-row" key={p.id} onClick={()=>onPoem(p.id)}>读《{p.title}》<ChevronRight/></button>)}
    </aside></div>
}
