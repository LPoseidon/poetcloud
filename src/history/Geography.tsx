import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Expand, LocateFixed, MapPin, MountainSnow, Pause, Play, Search, X, ZoomIn, ZoomOut } from 'lucide-react'
import { matchesPoemQuery, poems, searchKey } from '../poetry/poems'
import { displayYear, historyEvents, places, placeLinks, type HistoryEvent } from './history'
import type { GeographyRole } from './locations'
import { travelRoutes } from './paths'
import { fitPlaces, zoomAt, type MapCamera } from './mapGeometry'
import MapSurface from './MapSurface'
import SceneryViewer, { PhotoCredit } from './SceneryViewer'
import { photoUrl, sceneryByPlace } from './scenery'
import type { HistoryProps } from './HistoryView'

export interface MapVisit {
  place: string
  route: string
  event: string
  camera: MapCamera
}

const defaultRoute='杜甫', allPlaces=places.map(p=>p.id)
const featuredViews=['岳阳楼','三峡','黄州']
const placeRoles=['全部','到访','写作','描写','提及'] as const
const placesById=new Map(places.map(place=>[place.id,place]))
const poemsById=new Map(poems.map(poem=>[poem.id,poem]))
const placeNames:Record<string,string>={浔阳江:'江州',密州:'密州 诸城',杭州:'杭州 钱塘 临安 西湖 苏堤',三峡:'三峡 瞿塘峡 夔门 巫峡 西陵峡',白帝城:'白帝城 白帝庙',黄州:'黄州 黄冈 东坡赤壁 承天寺',长安:'长安 西安',岳阳楼:'岳阳楼 岳阳 洞庭湖'}
const recordsByPlace = new Map(places.map(place=>[place.id,
  historyEvents.filter(e=>e.places.includes(place.id)).sort((a,b)=>a.year-b.year),
]))

function sceneTitle(id:string){return id==='浔阳江'?'江州 · 浔阳江':id}
function eventLabel(event:HistoryEvent){return (event.approx?'约 ':'')+displayYear(event.year)+' 年'}

export default function Geography({onPoet,onPoem,onEvent,initialPlace,initialRoute,initialMapEvent,mapVisit,saveMapVisit,mapCovered,motion=true}:HistoryProps) {
  const firstRoute=initialPlace?(initialRoute&&travelRoutes[initialRoute]?initialRoute:''):defaultRoute
  const firstPlace=placesById.has(initialPlace??'')?initialPlace!:travelRoutes[firstRoute]?.[0].place??'黄鹤楼'
  const [route,setRoute]=useState(mapVisit?.route??firstRoute)
  const [id,setId]=useState(mapVisit?.place??firstPlace)
  const [eventId,setEventId]=useState(mapVisit?.event??initialMapEvent??'')
  const [ratio,setRatio]=useState(()=>innerWidth<=720?1.04:1.65)
  const [camera,setCamera]=useState(()=>mapVisit?.camera??fitPlaces((firstRoute?travelRoutes[firstRoute].map(s=>s.place):[firstPlace]).concat(firstPlace),ratio,firstRoute?465:650))
  const [playing,setPlaying]=useState(false)
  const [viewer,setViewer]=useState(false)
  const [query,setQuery]=useState('')
  const [searchOpen,setSearchOpen]=useState(false)
  const [role,setRole]=useState<GeographyRole|'全部'>('全部')
  const chartRef=useRef<HTMLElement>(null), detailsRef=useRef<HTMLElement>(null), itineraryRef=useRef<HTMLOListElement>(null)
  const stops=travelRoutes[route]??[]
  const station=stops.findIndex(stop=>stop.place===id)
  const nextStop=stops[station+1]
  const place=placesById.get(id)!
  const photo=sceneryByPlace[id]
  const records=recordsByPlace.get(id)??[]
  const primaryEvent=stops[station]?.event
  const activeEvent=records.find(event=>event.id===eventId)??primaryEvent??records[0]
  const placeEvidence=placeLinks.filter(link=>link.place===id)
  const links=placeEvidence.filter(link=>role==='全部'||link.role===role)
  const linkedPoems=poems.filter(poem=>poem.placeLinks.some(link=>link.id===id))
  const readingIds=[...new Set([...(activeEvent?.titles??[]),...(photo?.readings??[]),...linkedPoems.map(poem=>poem.id)])]
  const readings=readingIds.flatMap(work=>poemsById.get(work)??[]).filter(poem=>
    role==='全部'||poem.placeLinks.some(link=>link.id===id&&link.role===role))
  const key=searchKey(query)
  const placeResults=key?places.filter(p=>searchKey(p.name+p.modern+(placeNames[p.id]??'')+(sceneryByPlace[p.id]?.caption??'')).includes(key)).slice(0,6):[]
  const poemResults=key?poems.filter(poem=>poem.places.length&&matchesPoemQuery(poem,key)).slice(0,5):[]

  useEffect(()=>{saveMapVisit?.({place:id,route,event:eventId,camera})},[id,route,eventId,camera,saveMapVisit])
  useEffect(()=>{if(mapCovered)setPlaying(false)},[mapCovered])
  useEffect(()=>{
    if(!playing||!nextStop||mapCovered)return
    const timer=window.setTimeout(()=>{
      setId(nextStop.place)
      setEventId(nextStop.event.id)
      setRole('全部')
      setCamera(fitPlaces([nextStop.place],ratio,540))
      if(station+1===stops.length-1)setPlaying(false)
    },6500)
    return ()=>window.clearTimeout(timer)
  },[playing,nextStop,ratio,station,stops.length,mapCovered])
  useEffect(()=>{
    const strip=itineraryRef.current, item=strip?.querySelector('[aria-current="step"]')
    if(strip&&item){
      const box=strip.getBoundingClientRect(), current=item.getBoundingClientRect()
      if(current.left<box.left||current.right>box.right)strip.scrollBy({left:current.left-box.left-10,behavior:motion?'smooth':'instant'})
    }
  },[route,id,motion])

  function showDetails(){
    if(matchMedia('(max-width: 720px)').matches)requestAnimationFrame(()=>{
      detailsRef.current?.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'})
    })
  }
  function selectPlace(next:string, recenter=false, event='', reveal=true){
    setPlaying(false);setId(next);setEventId(event);setRole('全部')
    if(recenter)setCamera(fitPlaces([next],ratio,540))
    if(reveal)showDetails()
  }
  function selectRoute(next:string, keepPlace=false){
    setPlaying(false);setRoute(next);setRole('全部')
    const path=travelRoutes[next]
    const matching=keepPlace?path?.find(stop=>stop.place===id):undefined
    const start=matching??path?.[0]
    if(start){setId(start.place);setEventId(start.event.id)}
    setCamera(fitPlaces(path?.map(stop=>stop.place)??allPlaces,ratio,465))
  }
  function jumpStation(index:number,reveal=false){
    const stop=stops[index]
    if(stop)selectPlace(stop.place,true,stop.event.id,reveal)
  }
  function submitSearch(next:string){
    setQuery('');setSearchOpen(false)
    selectPlace(next,true)
  }
  function poemPlace(poem:typeof poems[number]){
    const role=poem.placeLinks.find(link=>link.role==='写作')??poem.placeLinks.find(link=>link.role==='到访')??poem.placeLinks[0]
    return role?.id??poem.places[0]
  }
  function read(id:string){setPlaying(false);onPoem(id)}
  function history(id:string){setPlaying(false);onEvent?.(id)}
  function showImage(){setPlaying(false);setViewer(true)}
  function startTour(){
    if(playing){setPlaying(false);return}
    if(station<0||!nextStop){
      jumpStation(0)
    }
    setPlaying(stops.length>1)
  }
  function fitRoute(){
    const ids=stops.length?stops.map(stop=>stop.place):allPlaces
    setCamera(fitPlaces(ids,ratio,465))
  }

  return <div className="historical-view geography-view">
    <header className="geo-title">
      <div className="geo-heading">
        <i aria-hidden="true"><MountainSnow size={23}/></i>
        <div><h1>山河足迹</h1><p>从诗句出发，看山川与行旅。</p></div>
      </div>
      <nav className="geo-showcase" aria-label="实景入口">
        {featuredViews.map(placeId=>{
          const scene=sceneryByPlace[placeId]
          return <button key={placeId} className="geo-feature" aria-label={'在地图看'+scene.caption.split(' · ').at(-1)+'实景'} onClick={()=>selectPlace(placeId,true)}>
            <img src={photoUrl(scene,'preview')} alt="" decoding="async"/>
            <span>{placeId==='黄州'?'东坡赤壁':placeId}<ChevronRight size={13}/></span>
          </button>
        })}
      </nav>
    </header>
    <div className="geo-stage">
      <section className="geo-chart" ref={chartRef} aria-label="地图与行旅">
        <div className="geo-toolbar">
          <label className="geo-route-select"><span>行旅</span><select aria-label="查看诗人行旅" value={route} onChange={e=>selectRoute(e.target.value)}>
            <option value="">自由探索</option>
            {Object.keys(travelRoutes).map(name=><option key={name} value={name}>{name}行旅</option>)}
          </select></label>
          <div className="geo-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setSearchOpen(false)}}>
            <Search size={16} aria-hidden="true"/>
            <input aria-label="搜索地图地点或诗句" placeholder="搜古今地名、篇名、诗句" value={query}
              onChange={e=>{setQuery(e.target.value);setSearchOpen(true)}} onFocus={()=>setSearchOpen(true)}
              onKeyDown={e=>{
                if(e.key==='Escape')setSearchOpen(false)
                if(e.key==='Enter'){
                  const first=placeResults[0]?.id??(poemResults[0]?poemPlace(poemResults[0]):'')
                  if(first)submitSearch(first)
                }
              }}/>
            {query&&<button aria-label="清除地图搜索" onClick={()=>setQuery('')}><X size={15}/></button>}
            {searchOpen&&key&&<div className="geo-search-results" aria-label="地图搜索结果">
              {placeResults.map(result=><button key={result.id} onClick={()=>submitSearch(result.id)}><MapPin size={15}/><b>{sceneTitle(result.id)}</b><small>{result.modern}</small></button>)}
              {poemResults.map(poem=><button key={poem.id} onClick={()=>submitSearch(poemPlace(poem))}><BookOpen size={15}/><b>{poem.title}</b><small>{poemPlace(poem)}</small></button>)}
              {!placeResults.length&&!poemResults.length&&<p>没有找到可定位的地点或诗文。</p>}
            </div>}
          </div>
          <div className="geo-camera-tools">
            <button aria-label="放大地图" title="放大地图" onClick={()=>setCamera(c=>zoomAt(c,.75))}><ZoomIn size={17}/></button>
            <button aria-label="缩小地图" title="缩小地图" onClick={()=>setCamera(c=>zoomAt(c,1.33))}><ZoomOut size={17}/></button>
            <button onClick={fitRoute}><LocateFixed size={16}/>{route?'查看全程':'查看全图'}</button>
          </div>
        </div>
        <MapSurface camera={camera} selected={id} onPlace={next=>selectPlace(next)} routePoints={stops.map(stop=>stop.place)}
          onCamera={setCamera} onRatio={setRatio}/>
        {stops.length>0&&<section className="geo-itinerary" aria-label={route+'路线站点'}>
          <div className="geo-tour-controls">
            {station>=0&&<span aria-live="polite">第 {station+1} / {stops.length} 站</span>}
            <button disabled={station<=0} aria-label="上一站" onClick={()=>jumpStation(station-1)}><ChevronLeft size={17}/></button>
            <button onClick={startTour} aria-pressed={playing}>{playing?<Pause size={14}/>:<Play size={14}/>} {playing?'暂停导览':'播放导览'}</button>
            <button disabled={!nextStop} aria-label="下一站" onClick={()=>jumpStation(station+1)}><ChevronRight size={17}/></button>
          </div>
          <ol ref={itineraryRef}>{stops.map(({place,event},i)=><li key={event.id+place}>
            <button className={id===place?'is-on':''} aria-current={id===place?'step':undefined} onClick={()=>jumpStation(i,true)}>
              <i>{i+1}</i><span><b>{place==='浔阳江'?'江州':place}</b><small>{eventLabel(event)}</small></span>
            </button>
          </li>)}</ol>
          <p className="hist-muted">虚线按生平先后连接有记录的节点，实际途经道路未详。</p>
        </section>}
      </section>
      <aside className="hist-evidence geo-card" ref={detailsRef} aria-label="地点详情">
        {photo&&<figure className="scenery-preview">
          <button className="scenery-image" aria-label={'查看'+photo.caption+'大图'} onClick={showImage}>
            <img src={photoUrl(photo,'preview')} alt={photo.alt} decoding="async"/>
            <span><Expand size={14}/>查看大图</span>
          </button>
          <figcaption><PhotoCredit photo={photo}/></figcaption>
        </figure>}
        <div className="geo-card-body">
        <div className="geo-card-head"><div><h2>{sceneTitle(id)}</h2><p><MapPin size={13}/>{place.modern}</p></div>
          <button className="geo-return" onClick={()=>chartRef.current?.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'})}><ArrowUp size={14}/>地图</button>
        </div>
        {activeEvent?<section className="geo-record" aria-labelledby="geo-event-title">
          <div className="geo-record-year"><CalendarDays size={14}/>{eventLabel(activeEvent)}</div>
          <h3 id="geo-event-title">{activeEvent.title}</h3><p>{activeEvent.story}</p>
          <button className="geo-event-link" onClick={()=>history(activeEvent.id)}><CalendarDays size={14}/>在时间长河看{activeEvent.title}<ChevronRight size={14}/></button>
          {records.length>1&&<details key={id} className="geo-other-events"><summary>此地其他年代 · {records.length-1} 条</summary>
            {records.filter(record=>record!==activeEvent).map(record=><button key={record.id}
              onClick={()=>{setPlaying(false);setEventId(record.id)}}><span>{eventLabel(record)}</span>{record.title}</button>)}
          </details>}
        </section>:<p className="geo-place-context">{place.context}</p>}
        {id==='洛阳'&&(route==='李白'||route==='杜甫')&&<button className="geo-crossing" onClick={()=>selectRoute(route==='李白'?'杜甫':'李白',true)}>
          <MapPin size={15}/>沿{route==='李白'?'杜甫':'李白'}的路线继续<ChevronRight size={15}/>
        </button>}
        {readings.length>0&&<section className="geo-readings" aria-labelledby="geo-readings-title">
          <h4 id="geo-readings-title">{id==='岳阳楼'?'同地读诗文':'相关诗文'}</h4>
          {readings.map(poem=>{
            const role=poem.placeLinks.find(link=>link.id===id)?.role
            return <button key={poem.id} className="hist-row" onClick={()=>read(poem.id)}>
              <BookOpen size={15}/><span>{poem.title}<small>{poem.poetId}{role?' · '+role:''}</small></span><ChevronRight size={15}/>
            </button>
          })}
        </section>}
        {(activeEvent||placeEvidence.length>0)&&<details key={id} className="geo-sources">
          <summary>地名与出处</summary>
          {activeEvent&&<><p>{place.context}</p><p>{activeEvent.source} {activeEvent.sourceUrl&&<a href={activeEvent.sourceUrl} target="_blank" rel="noreferrer">查看史料</a>}</p></>}
          {placeEvidence.length>0&&<div className="hist-chiprow geo-role" aria-label="筛选地点证据">
            {placeRoles.map(option=><button key={option} aria-pressed={option===role} className={option===role?'is-on':''} onClick={()=>setRole(option)}>{option}</button>)}
          </div>}
          {links.map((link,i)=><div className="geo-link" key={link.poet+link.role+i}>
            <small>{link.role}</small><button onClick={()=>{setPlaying(false);onPoet(link.poet)}}>{link.poet}<ChevronRight size={14}/></button>
            <p>{link.note}</p><span>{link.source}</span>
          </div>)}
          {role!=='全部'&&!links.length&&<p>此处暂无相应的地点记录。</p>}
        </details>}
        </div>
      </aside>
    </div>
    {viewer&&photo&&<SceneryViewer key={photo.image} photo={photo} onClose={()=>setViewer(false)}/>}
  </div>
}
