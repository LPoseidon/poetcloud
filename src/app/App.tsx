import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Aperture, BookOpen, CalendarDays, ChevronDown, ChevronRight, ChevronUp, CircleHelp, Compass, Expand, Eye, Filter, GitFork, GraduationCap, Layers3, Minimize, Minus, MountainSnow, Navigation, Network, Orbit, PanelLeftClose, PanelRightClose, Pause, Play, Plus, RotateCcw, Search, Settings2, SlidersHorizontal, Star, X } from 'lucide-react'
import { eras, lifespan, matched, people, poemThemes, stars, worksOf } from '../explorer/model'
import { matchesCurriculum, poems } from '../poetry/poems'
import { catalogStages, gradeName, type BookId, type CatalogStage } from '../poetry/secondary'
import StellarMap,{type MapControl} from '../explorer/StellarMap'
import { Finder, Legend, Life, Modal, RelationStory } from '../explorer/Overlays'
import Prelude from '../explorer/Prelude'
import { useLitPoems } from '../learning/progress'
import { eventsById } from '../history/paths'
import type { MapVisit } from '../history/Geography'

const HistoryView=lazy(()=>import('../history/HistoryView'))
const Learning=lazy(()=>import('../learning/Learning'))
const Reader=lazy(()=>import('../learning/Reader'))
const modes=[['universe','宇宙星图',Orbit],['timeline','时间长河',CalendarDays],['relations','人物关系',Network],['map','山河足迹',MountainSnow],['learning','教材学习',BookOpen]] as const
type Mode=typeof modes[number][0]
type Panel='search'|'settings'|'legend'|'life'|'relation'|null
function read(key:string){try{return localStorage.getItem('shiyun.'+key)}catch{return null}}
function save(key:string,value:string){try{localStorage.setItem('shiyun.'+key,value)}catch{/* Storage is optional. */}}
const localArt=new URL(import.meta.env.BASE_URL+'art/',document.baseURI).href
function Brand(){return <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M24 2 43 13v22L24 46 5 35V13Z" stroke="currentColor" opacity=".52"/><ellipse cx="24" cy="24" rx="17" ry="7.5" transform="rotate(-38 24 24)" stroke="currentColor"/><ellipse cx="24" cy="24" rx="16" ry="6.8" transform="rotate(48 24 24)" stroke="currentColor" opacity=".6"/><path d="m24 12 2.9 9.4L36 24l-9.1 2.5L24 36l-2.8-9.4L12 24l9.2-2.6Z" fill="currentColor"/><circle cx="37" cy="13" r="2.2" fill="#e1c687"/></svg></span>}
function MiniLegend({open}:{open:()=>void}){return <button className="star-key" onClick={open} title="查看星体大小与关系线图例"><span><i className="key-sun"/>诗人</span><span><i className="key-planet"/>诗作</span><span><i className="key-edge"/>关系</span><CircleHelp size={13}/></button>}
function CompassMark(){return <svg className="compass-rose" viewBox="0 0 68 77" fill="none" aria-hidden="true"><text x="34" y="10" textAnchor="middle" fill="#9eabae" fontSize="9">N</text><circle cx="34" cy="41" r="23" stroke="#819998" opacity=".35"/><circle cx="34" cy="41" r="18" stroke="#819998" strokeDasharray="1 5" opacity=".5"/><path d="m34 15 2.5 23 23 3-23 2.5L34 66l-2.5-22.5L9 41l22.5-3Z" stroke="#99aaa7" opacity=".7" strokeWidth=".65"/><path d="m34 23 3 17-3 3Z" fill="#dec486"/><circle cx="34" cy="41" r="2" fill="#d5c398"/></svg>}
export function App(){
  const [mode,setMode]=useState<Mode>('universe'),[selected,setSelected]=useState('李白'),[panel,setPanel]=useState<Panel>(null)
  const [era,setEra]=useState(''),[grade,setGrade]=useState(0),[stage,setStage]=useState<CatalogStage>('all'),[theme,setTheme]=useState(''),[rel,setRel]=useState('')
  const [year,setYear]=useState(744),[place,setPlace]=useState(''),[activeEra,setActiveEra]=useState('隋唐')
  const [historyJump,setHistoryJump]=useState({revision:0,poem:'',event:'',relation:'',route:'',mapEvent:''})
  const [lifeId,setLifeId]=useState('')
  const [motion,setMotion]=useState(()=>read('motion')===null?!matchMedia('(prefers-reduced-motion:reduce)').matches:read('motion')==='1')
  const [intro,setIntro]=useState(()=>read('intro')!=='1'&&read('motion')!=='0'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
  const [roam,setRoam]=useState(false),[labels,setLabels]=useState(true),[trails,setTrails]=useState(true),[renderer,setRenderer]=useState('星图')
  const [filters,setFilters]=useState(()=>window.innerWidth>840),[profile,setProfile]=useState(()=>window.innerWidth>840),[timeline,setTimeline]=useState(true)
  const [playing,setPlaying]=useState(false),[full,setFull]=useState(false),[notice,setNotice]=useState(''),[pendingFocus,setPendingFocus]=useState('')
  const [poemId,setPoem]=useState(()=>{const id=new URLSearchParams(location.hash.slice(1)).get('poem');return poems.some(p=>p.id===id)?id!:''})
  const [readingBook,setReadingBook]=useState<BookId>()
  const map=useRef<MapControl>(null),lit=useLitPoems()
  const mapVisit=useRef<MapVisit | undefined>(undefined)
  const saveMapVisit=useCallback((visit:MapVisit)=>{mapVisit.current=visit},[])
  const poet=people.find(p=>p.id===selected)??people[0]
  const works=worksOf(selected),priority=['静夜思','望庐山瀑布','赠汪伦','早发白帝城','望天门山']
  const featured=[...works].sort((a,b)=>(priority.includes(a.title)?priority.indexOf(a.title):20)-(priority.includes(b.title)?priority.indexOf(b.title):20))
  const visible=useMemo(()=>new Set(stars.filter(s=>(!era||s.dynasty===era)&&matched(s.id,grade,theme,stage)).map(s=>s.id)),[era,grade,theme,stage])
  const visiblePoems=useMemo(()=>new Set(poems.filter(p=>visible.has(p.poetId) &&
    matchesCurriculum(p,stage,grade) && (!theme||p.themes.includes(theme))).map(p=>p.id)),[visible,grade,theme,stage])
  function finishIntro(){save('intro','1');setIntro(false)}
  function changeMotion(v:boolean){setMotion(v);save('motion',v?'1':'0');if(!v){finishIntro();setRoam(false);setPlaying(false)}}
  function changeMode(next:Mode){setMode(next);setPanel(null);setPoem('');setPlaying(false);finishIntro()}
  function selectPoet(id:string){finishIntro();setSelected(id);setPanel(null);setPoem('');setMode('universe');setProfile(true);if(window.innerWidth<=840)setFilters(false);setRoam(false)
    const p=people.find(a=>a.id===id);if(p)setActiveEra(p.dynasty)
    if(!visible.has(id)){setEra('');setTheme('');setStage('all');setGrade(0)}setPendingFocus(id)}
  useEffect(()=>{if(pendingFocus&&mode==='universe'){map.current?.focus(pendingFocus);setPendingFocus('')}},[pendingFocus,mode])
  function openPoem(id:string,book?:BookId){finishIntro();setPanel(null);setReadingBook(book);setPoem(id);setPlaying(false);setRoam(false)}
  function openYear(y:number,poem='',event=''){setYear(y);setHistoryJump(jump=>({...jump,revision:jump.revision+1,poem,event}));changeMode('timeline')}
  function openEvent(id:string){const event=eventsById.get(id);if(event)openYear(event.year,'',id)}
  function openPlace(id:string,route='',mapEvent=''){
    mapVisit.current=undefined
    setPlace(id);setHistoryJump(jump=>({...jump,revision:jump.revision+1,route,mapEvent}));changeMode('map')
  }
  function openHistoryRelation(id:string){setHistoryJump(jump=>({...jump,revision:jump.revision+1,relation:id}));changeMode('relations')}
  function openLife(id:string){setLifeId(id);opening('life')}
  function reset(){finishIntro();setMode('universe');setEra('');setStage('all');setGrade(0);setTheme('');setPlaying(false);setRoam(false);map.current?.reset()}
  function setDynasty(value:string,focus=false){finishIntro();setEra(value);if(value)setActiveEra(value)
    if(focus){const list=stars.filter(s=>(!value||s.dynasty===value)&&matched(s.id,grade,theme,stage));if(list[0]){setSelected(list[0].id);map.current?.focus(list[0].id)}else map.current?.reset()}}
  useEffect(()=>{if(!playing)return;let idx=Math.max(0,eras.findIndex(d=>d.name===activeEra));const timer=setInterval(()=>{idx=(idx+1)%eras.length;setDynasty(eras[idx].name,true)},3200);return()=>clearInterval(timer)},[playing,grade,theme,stage])
  async function toggleScreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{setNotice('浏览器限制了全屏显示，可在浏览器菜单中选择全屏。')}}
  useEffect(()=>{const cb=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',cb);return()=>document.removeEventListener('fullscreenchange',cb)},[])
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||document.querySelector('dialog[open]'))return
    if(e.key==='/'){e.preventDefault();setPanel('search');finishIntro()}if(e.key.toLowerCase()==='r'&&mode==='universe')reset()}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[mode])
  const opening=(p:Panel)=>{finishIntro();setPanel(p)}
  return <div className={'atlas-app'+(!motion?' still':'')} data-appearance={mode==='universe'?'night':'paper'} style={{'--nebula':`url("${localArt}nebula.webp")`} as CSSProperties}>
    <header className="topbar"><button className="brand" onClick={reset} aria-label="诗云·千年诗海，返回全景"><Brand/><span><strong>诗云</strong><small>千年诗海</small></span></button>
      <nav className="main-navigation" aria-label="探索模式">{modes.map(([key,label,Icon])=><button key={key} onClick={()=>changeMode(key)} className={key===mode?'active':''} aria-current={key===mode?'page':undefined}><Icon size={16}/><span>{label}</span></button>)}</nav>
      <div className="top-tools"><button className="search-trigger" onClick={()=>opening('search')} aria-label="搜索诗人、诗名或诗句"><Search size={16}/><span>搜索诗人、诗句</span><kbd>/</kbd></button><span className="toolbar-rule"/><button className="icon" onClick={toggleScreen} aria-label={full?'退出全屏':'课堂全屏'} title={full?'退出全屏':'课堂全屏'}>{full?<Minimize/>:<Expand/>}</button><button className="icon" onClick={()=>opening('settings')} aria-label="显示设置" title="显示设置"><Settings2/></button></div>
    </header>
    {mode==='universe'?<>
    <main className={'universe-stage'+(profile?' with-profile':'')+(filters?' with-filter':'')}>
      <div className="space-background"/><div className="space-falloff"/>
      <div className="map-viewport"><StellarMap ref={map} visible={visible} visiblePoems={visiblePoems} selected={selected} motion={motion} roaming={roam} labels={labels} trails={trails} lit={lit} onPoet={selectPoet} onPoem={openPoem} onRenderer={setRenderer} onRelation={id=>{setRel(id);opening('relation')}}/><CompassMark/></div>
      <div className="left-stack"><div className="view-title"><span className="mode-caption"><i/>自由探索</span><h1>诗词宇宙</h1><p>循着星光，与千年前的诗人相遇。</p></div>
      {filters?<aside className="filter-panel glass"><div className="panel-label"><span><SlidersHorizontal size={15}/>星图筛选</span><button className="icon small" aria-label="收起筛选" onClick={()=>setFilters(false)}><PanelLeftClose size={15}/></button></div>
      <div className="filter-body"><h3>朝代星云</h3><div className="era-options">{[{name:'全部',color:'#9bdbc8'},...eras].map(d=><button key={d.name} onClick={()=>{setPlaying(false);setDynasty(d.name==='全部'?'':d.name)}} aria-pressed={era===(d.name==='全部'?'':d.name)} style={{'--tint':d.color} as CSSProperties}>{d.name==='全部'?<Layers3 size={12}/>:<i/>}{d.name}</button>)}</div>
      <div className="filter-field"><label htmlFor="stage-filter"><GraduationCap size={14}/>教材学段</label><div><select id="stage-filter" value={stage} onChange={e=>{setStage(e.target.value as CatalogStage);setGrade(0)}}>{catalogStages.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select><ChevronDown size={13}/></div></div>
      <div className="filter-field"><label htmlFor="grade-filter"><GraduationCap size={14}/>教材年级</label><div><select id="grade-filter" disabled={stage==='senior'||stage==='extra'} value={grade} onChange={e=>setGrade(+e.target.value)}><option value={0}>全部年级</option>{(stage==='primary'?[1,2,3,4,5,6]:stage==='junior'?[7,8,9]:[1,2,3,4,5,6,7,8,9]).map(n=><option value={n} key={n}>{gradeName(n)}</option>)}</select><ChevronDown size={13}/></div></div>
      <div className="filter-field"><label htmlFor="theme-filter"><Filter size={13}/>诗歌主题</label><div><select id="theme-filter" value={theme} onChange={e=>setTheme(e.target.value)}><option value="">全部主题</option>{poemThemes.map(t=><option key={t}>{t}</option>)}</select><ChevronDown size={13}/></div></div></div></aside>:<button className="glass compact-toggle" onClick={()=>{setFilters(true);if(window.innerWidth<=840)setProfile(false)}}><SlidersHorizontal size={15}/>星图筛选</button>}
      <MiniLegend open={()=>opening('legend')}/></div>
      {profile&&poet?<aside className="profile-panel glass"><div className="panel-label"><span><Star size={15}/>诗人档案</span><button className="icon small" aria-label="收起诗人档案" onClick={()=>setProfile(false)}><PanelRightClose size={15}/></button></div>
        <div className={'profile-picture'+(selected==='李白'?' li-bai':'')} style={selected==='李白'?{backgroundImage:`url("${localArt}poet-moon.webp")`}:{backgroundImage:`url("${localArt}nebula.webp")`}}><div className="profile-heading"><span className="era-tag">{poet.dynasty==='隋唐'?'唐代':poet.dynasty}</span><h2>{poet.name}</h2></div><span className="art-credit">{selected==='李白'?'诗意绘景':'诗人星区'}</span></div>
        <div className="profile-body"><div className="identity-line"><span className="birth-date">{lifespan(poet)}</span><i/> <span>{works.some(w=>w.placements.length)?'教材诗人':'拓展人物'}</span></div>
        <p className="profile-alias">{poet.alias}</p><p className="profile-bio">{poet.bio}</p>
        {featured.length>0&&<div className="quick-works"><h3><BookOpen size={14}/>收录诗作 <span>{works.length} 首</span></h3>{featured.slice(0,2).map(p=><button key={p.id} onClick={()=>openPoem(p.id)}><span>{p.title}</span><ChevronRight size={14}/></button>)}</div>}
        <button className="profile-action" onClick={()=>openLife(selected)}><Compass size={15}/>探索诗人生平<ChevronRight size={15}/></button></div></aside>:<button className="open-profile glass compact-toggle" onClick={()=>{setProfile(true);if(window.innerWidth<=840)setFilters(false)}}><Star size={14}/>诗人档案</button>}
      <div className="scene-dock"><div className="map-toolbar"><button onClick={()=>{finishIntro();setRoam(!roam);if(!motion)changeMotion(true)}} className={roam?'on':''} aria-pressed={roam}>{roam?<Pause size={14}/>:<Navigation size={14}/>}<span>{roam?'暂停漫游':'自动漫游'}</span></button><i/><button onClick={reset} title="返回宇宙全景"><RotateCcw size={14}/><span>全景</span></button><i/><button className="solo" onClick={()=>map.current?.zoom(.8)} aria-label="缩小星图"><Minus size={16}/></button><button className="solo" onClick={()=>map.current?.zoom(1.25)} aria-label="放大星图"><Plus size={16}/></button></div></div>
      <div className="view-count"><span className="mint-dot"/><span>{visible.size} 位诗人</span><i/> <span>{visiblePoems.size} 篇作品</span></div>
      {intro&&<Prelude onFinish={finishIntro} onReduce={()=>changeMotion(false)}/>}
    </main>
    <section className={'time-dock'+(timeline?'':' closed')} aria-label="历史时间轴"><div className="time-dock-head"><button className="time-name" onClick={()=>{setTimeline(!timeline);setPlaying(false)}}><CalendarDays size={15}/><b>朝代时间轴</b>{timeline?<ChevronDown size={13}/>:<ChevronUp size={13}/>}</button><button className="time-open" onClick={()=>openYear(eras.find(d=>d.name===activeEra)?.year??744)}>进入时间长河 <ChevronRight size={13}/></button></div>
    {timeline&&<div className="time-rail"><button className={'play-era'+(playing?' on':'')} onClick={()=>{finishIntro();setPlaying(!playing)}} aria-label={playing?'暂停朝代巡游':'播放朝代巡游'} title="朝代巡游">{playing?<Pause size={14}/>:<Play size={14}/>}</button><div className="rail-epochs">{eras.map(d=><button key={d.name} aria-pressed={activeEra===d.name} style={{'--tint':d.color} as CSSProperties} onClick={()=>{setPlaying(false);setDynasty(d.name,true)}}><strong>{d.name}</strong><span className="rail-track"><i/></span><small>{d.start}</small></button>)}</div></div>}</section></>:<main className="alternative-view" key={mode}><Suspense fallback={<div className="view-loading" role="status"><BookOpen size={20}/>正在载入…</div>}>{mode==='learning'?<Learning onPoem={openPoem} onPoet={selectPoet} initialStage={stage} initialGrade={grade} onScope={(value,level)=>{setStage(value);setGrade(level)}} onTheme={setTheme}/>:<HistoryView key={historyJump.revision} mode={mode} poetId={selected} onPoet={openLife} onPoem={openPoem} initialYear={year} initialPoem={historyJump.poem} initialEvent={historyJump.event} initialPlace={place} initialRoute={historyJump.route} initialMapEvent={historyJump.mapEvent} mapVisit={mapVisit.current} saveMapVisit={saveMapVisit} mapCovered={!!(panel||poemId)} initialRelation={historyJump.relation} onYear={setYear} onEvent={openEvent} onPlace={openPlace} onRelation={openHistoryRelation} motion={motion}/>}</Suspense></main>}
    <footer className="footbar"><span><i className="mint-dot"/>{mode==='universe'?renderer+' · 星图在线':'诗云 · 千年诗海'}</span><div className="foot-hints">{mode==='universe'?<><span>拖动旋转</span><i/> <span>滚轮缩放</span><i/><span>点击星体探索</span></>:<span>中小学古典诗文互动星图</span>}</div><button onClick={()=>opening('legend')}><CircleHelp size={13}/>探索指南</button></footer>
    {panel==='search'&&<Finder onClose={()=>setPanel(null)} onPoem={openPoem} onPoet={selectPoet}/>}
    {panel==='legend'&&<Legend onClose={()=>setPanel(null)}/>}
    {panel==='relation'&&<RelationStory id={rel} onClose={()=>setPanel(null)} onPoem={openPoem} onYear={openYear}/>}
    {panel==='life'&&<Life key={lifeId} id={lifeId} onClose={()=>setPanel(null)} onPoem={openPoem} onPlace={openPlace} onEvent={openEvent} onRelation={openHistoryRelation}/>}
    {panel==='settings'&&<Modal title="显示设置" onClose={()=>setPanel(null)}><div className="preferences">{[{label:'动态星空',desc:'启用星体呼吸、轨道运动与镜头过渡',value:motion,change:()=>changeMotion(!motion),I:Aperture},{label:'星体名称',desc:'根据距离自动显示诗人与诗作名称',value:labels,change:()=>setLabels(!labels),I:Eye},{label:'关系光线',desc:'显示有资料来源的人物关系',value:trails,change:()=>setTrails(!trails),I:GitFork}].map(({label,desc,value,change,I})=><button key={label} role="switch" aria-checked={value} onClick={change}><I size={18}/><span><b>{label}</b><small>{desc}</small></span><i className={'switch '+(value?'on':'')}/></button>)}<button onClick={()=>{changeMode('universe');changeMotion(true);setIntro(true)}}><Play size={18}/><span><b>重看星空序章</b></span><ChevronRight size={16}/></button></div></Modal>}
    {poemId&&<Suspense fallback={null}><Reader poemId={poemId} book={readingBook} onPoem={openPoem} onPoet={selectPoet} onPlace={openPlace} onYear={openYear} onClose={()=>setPoem('')} motion={motion}/></Suspense>}
    {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="关闭提示"><X size={14}/></button></div>}
  </div>
}
