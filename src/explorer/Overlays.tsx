import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, BookOpen, Check, ChevronRight, Compass, History, MapPin, Network, Search, Sparkles, Star, X } from 'lucide-react'
import { people, worksOf, lifespan, prioritized } from './model'
import { matchesPoemQuery, poems, searchKey } from '../poetry/poems'
import { displayYear, relations, historyEvents } from '../history/history'

export function Modal({title,onClose,children,wide=false}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=dialog.current!;const previous=document.activeElement;el.showModal();return()=>{el.close();if(previous instanceof HTMLElement)previous.focus()}},[])
  return <dialog ref={dialog} className={'atlas-modal'+(wide?' wide':'')} aria-label={title} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target!==dialog.current)return;const box=dialog.current!.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)onClose()}}>
    <header><h2>{title}</h2><button className="icon" aria-label={'关闭'+title} onClick={onClose}><X size={18}/></button></header>{children}</dialog>
}
export function Finder({onClose,onPoet,onPoem}:{onClose:()=>void;onPoet:(id:string)=>void;onPoem:(id:string)=>void}){
  const [q,setQ]=useState(''),[tab,setTab]=useState('全部')
  const term=q.trim()
  const query=searchKey(term)
  const authors=[...people].sort((a,b)=>(prioritized.includes(a.id)?prioritized.indexOf(a.id):100)-(prioritized.includes(b.id)?prioritized.indexOf(b.id):100))
  const works=tab==='诗人'?[]:poems.filter(p=>matchesPoemQuery(p,query)).sort((a,b)=>Number(searchKey(b.title)===query)-Number(searchKey(a.title)===query))
  const results=[
    ...(tab==='作品'?[]:authors.filter(p=>[p.name,p.alias,p.dynasty].some(x=>searchKey(x??'').includes(query))).map(p=>({id:p.id,text:p.name,meta:[p.dynasty,p.alias].filter(Boolean).join(' · '),kind:'poet'}))),
    ...works.map(p=>{
      const line=p.lines.find(l=>query&&searchKey(l).includes(query))??p.lines[0]
      const excerpt=line.length>54?line.slice(0,54)+'…':line
      return {id:p.id,text:p.title,meta:[p.poetId,p.placements[0]?.book.label??'拓展阅读',excerpt].join(' · '),kind:'poem'}
    }),
  ]
  const open=(r:typeof results[number])=>{onClose();if(r.kind==='poet')onPoet(r.id);else onPoem(r.id)}
  return <Modal title="搜索星图" onClose={onClose}><div className="find-input"><Search size={20}/><input autoFocus value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&results[0]){e.preventDefault();open(results[0])}}} placeholder="输入诗人、诗名或任意一句诗" aria-label="搜索诗人、诗名或诗句"/></div>
  <div className="mini-tabs">{['全部','诗人','作品'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</div>
  <div className="find-list">{results.map(r=><button key={r.kind+r.id} onClick={()=>open(r)}>{r.kind==='poet'?<Star size={17}/>:<BookOpen size={17}/>}<span><strong>{r.text}</strong><small>{r.meta}</small></span><ChevronRight size={15}/></button>)}{!results.length&&<p className="empty-text">没有找到“{term}”。可以试试诗题中的两个字。</p>}</div></Modal>
}
export function Life({id,onClose,onPoem,onEvent,onRelation,onPlace}:{id:string;onClose:()=>void;onPoem:(id:string)=>void;onEvent:(id:string)=>void;onRelation:(id:string)=>void;onPlace:(id:string,poet:string)=>void}){
  const [showWorks,setShowWorks]=useState(false)
  const p=people.find(a=>a.id===id)!,works=worksOf(id)
  const events=historyEvents.filter(e=>e.people.includes(id)).sort((a,b)=>a.year-b.year)
  const friends=relations.filter(r=>r.from===id||r.to===id)
  return <Modal title="诗人的一生" onClose={onClose} wide><div className="life-doc">
    <div className="life-splash"><span className="tone-tag">{p.dynasty} · {works.some(w=>w.placements.length)?'教材作者':'拓展人物'}</span><h3>{p.name}</h3><p>{p.alias}　{lifespan(p)}</p></div>
    <section><h4><Compass/>认识{p.name}</h4><p>{p.bio}</p>{p.style&&<p>{p.style}</p>}<small>{p.confidence}</small></section>
    {!!events.length&&<section><h4><History/>生平足迹</h4>{events.map(e=><div className="life-event" key={e.id}><button aria-label={`在时间长河看${e.title}`} onClick={()=>onEvent(e.id)}>{e.approx?'约':''}{displayYear(e.year)} 年 <ChevronRight size={13}/></button><div><b>{e.title}</b><p>{e.story}</p>{e.places.map(place=><button className="text-link" key={place} onClick={()=>onPlace(place,id)}><MapPin size={12}/>{place}</button>)}</div></div>)}</section>}
    {!!works.length&&<section><h4><BookOpen/>收录作品</h4><div className="doc-links">{(showWorks?works:works.slice(0,6)).map(w=><button key={w.id} onClick={()=>onPoem(w.id)}>{w.title}<small>{w.placements[0]?.book.label??'拓展阅读'}</small></button>)}{works.length>6&&<button aria-expanded={showWorks} onClick={()=>setShowWorks(!showWorks)}>{showWorks?'收起作品':'展开全部 '+works.length+' 篇'}</button>}</div></section>}
    {!!friends.length&&<section><h4><Network/>相关人物</h4><div className="doc-links">{friends.map(r=>{const other=r.from===id?r.to:r.from;return <button key={r.id} onClick={()=>onRelation(r.id)}>{other}<small>{r.type}</small></button>})}</div></section>}
    <section className="ref-note">生平依据　{p.source}</section></div></Modal>
}
export function RelationStory({id,onClose,onPoem,onYear}:{id:string;onClose:()=>void;onPoem:(id:string)=>void;onYear:(y:number)=>void}){
  const r=relations.find(a=>a.id===id);if(!r)return null
  const works=poems.filter(p=>r.titles.includes(p.title))
  return <Modal title="关系考据" onClose={onClose}><div className="life-doc"><div className="relation-intro"><Network/><h3>{r.from} <i>与</i> {r.to}</h3><span className="tone-tag">{r.type}</span></div><section><h4>{r.yearLabel}</h4><p>{r.story}</p><p>{r.meeting}</p></section><section><h4><Check/>文献证据</h4><p>{r.evidence}</p><small>{r.confidence}{r.disputed?' · 存在异说':''}</small></section><div className="doc-links">{works.map(w=><button key={w.id} onClick={()=>onPoem(w.id)}><BookOpen size={15}/>{w.title}</button>)}{r.year!==null&&<button onClick={()=>onYear(r.year!)}><History size={15}/>前往 {r.year} 年</button>}<a href={r.source} target="_blank" rel="noreferrer">查看来源 <ArrowUpRight size={14}/></a></div></div></Modal>
}
export function Legend({onClose}:{onClose:()=>void}){
  return <Modal title="读懂星图" onClose={onClose}><div className="life-doc legend-doc"><section><h4><Sparkles/>恒星与诗作</h4><p>有光晕的恒星代表诗人，绕行的小星体代表作品。恒星大小按本馆收录的教材作品数计算，与文学成就高低无关。答对知识挑战的作品会亮起青绿光芒。</p></section><section><h4><Network/>关系光线</h4><div className="relation-key">{Object.entries({'相遇':'#e5bc75','朋友交往':'#83bcea','亲属':'#e69992','赠答':'#bd9bea','师承':'#80c9ad','文学影响':'#b8b1da','同时期生活':'#a5aab5','同地活动':'#878e9e'}).map(([n,c],i)=><span key={n}><i style={{borderColor:c,borderTopStyle:i>=5?'dashed':'solid'}}/>{n}</span>)}</div><p>点击连线可查阅证据。相同时代和地点只说明时空有重叠。</p></section><section><h4>移动视角</h4><p>拖动旋转，滚轮或双指捏合缩放。右键拖动或双指拖动可以平移。键盘按 / 搜索，按 R 回到全景。</p></section></div></Modal>
}

