import { useRef, useState } from 'react'
import { BookOpen, ChevronRight, ExternalLink, RotateCcw } from 'lucide-react'
import { poets, relations, relationColors, type RelationType } from './history'
import { poems } from '../poetry/poems'
import type { HistoryProps } from './HistoryView'

// Each group has its own focal plane; rotation projects real three-component coordinates.
const nodes:Record<string,[number,number,number]> = {
  '李白':[-100,-30,32],'杜甫':[-188,-90,0],'高适':[-268,-28,-16],'孟浩然':[-203,38,28],'王维':[-287,89,-8],'汪伦':[-66,65,48],
  '白居易':[-18,-99,-22],'元稹':[69,-135,30],'刘禹锡':[45,-56,42],'柳宗元':[126,-62,-5],'韩愈':[202,-102,20],
  '苏轼':[83,57,27],'苏辙':[14,114,50],'王安石':[197,76,15],'欧阳修':[143,9,32],'黄庭坚':[149,137,49],
  '陶渊明':[-30,24,-60],'陆游':[253,-9,25],'辛弃疾':[307,43,15],'李清照':[-227,137,8],'杨万里':[-123,134,0],
}
export default function RelationsView({poetId,onPoet,onPoem,motion=true}:HistoryProps) {
  const initial=nodes[poetId]?poetId:'李白'
  const [focus,setFocus]=useState(initial), [relationId,setRelation]=useState(()=>(relations.find(r=>r.from===initial||r.to===initial)??relations[0]).id)
  const [type,setType]=useState('全部关系'),[angle,setAngle]=useState(0),[tilt,setTilt]=useState(.05)
  const pointer=useRef<{x:number;y:number;a:number;b:number}|null>(null)
  const active=relations.find(r=>r.id===relationId)!
  const filtered=relations.filter(r=>type==='全部关系'||r.type===type)
  const relevant=filtered.filter(r=>r.from===focus||r.to===focus)
  const related=new Set(relevant.flatMap(r=>[r.from,r.to]))
  const visible= new Set(filtered.flatMap(r=>[r.from,r.to]))
  const changeFocus=(id:string)=>{setFocus(id);const link=filtered.find(r=>r.from===id||r.to===id)??relations.find(r=>r.from===id||r.to===id);if(link) {setRelation(link.id);if(!filtered.includes(link))setType('全部关系')}}
  const changeType=(kind:string)=>{setType(kind);const next=relations.find(r=>(kind==='全部关系'||r.type===kind)&&(r.from===focus||r.to===focus))??relations.find(r=>r.type===kind); if(next){setRelation(next.id);if(next.from!==focus&&next.to!==focus)setFocus(next.from)}}
  const project=([x,y,z]:[number,number,number])=>{
    const rotatedX=x*Math.cos(angle)+z*Math.sin(angle), depth=-x*Math.sin(angle)+z*Math.cos(angle)
    const rotatedY=y*Math.cos(tilt)-depth*Math.sin(tilt), rotatedZ=y*Math.sin(tilt)+depth*Math.cos(tilt)
    const perspective=740/(840-rotatedZ)
    return {x:340+rotatedX*perspective,y:173+rotatedY*perspective,z:rotatedZ}
  }
  const projected=Object.fromEntries(Object.entries(nodes).map(([id,n])=>[id,project(n)]))
  const choose=(id:string)=>{const r=relations.find(r=>r.id===id)!;setRelation(id);if(![r.from,r.to].includes(focus))setFocus(r.from)}
  const relatedPoems=poems.filter(p=>active.titles.some(t=>p.title.includes(t)))
  const dashed=(kind:RelationType)=>['文学影响','同代','同地'].includes(kind)?'5 6':undefined
  return <div className="hist-split"><section className="hist-chart"><div className="hist-tools">
    <select aria-label="关系网络中心人物" value={focus} onChange={e=>changeFocus(e.target.value)}>{Object.keys(nodes).map(id=><option key={id}>{id}</option>)}</select>
    <select aria-label="选择关系类别" value={type} onChange={e=>changeType(e.target.value)}>{['全部关系',...Object.keys(relationColors)].map(t=><option key={t}>{t}</option>)}</select>
    <button aria-label="恢复关系视角" onClick={()=>{setAngle(0);setTilt(.05)}}><RotateCcw/></button>
    <span className="hist-tools-note">拖动旋转 · 点击光束读史料</span></div>
    <div className="hist-plot rel-plot"><svg viewBox="0 0 680 350" role="img" aria-label="三维诗人交往网络" onPointerDown={e=>{if((e.target as Element).closest('[data-hit]'))return;pointer.current={x:e.clientX,y:e.clientY,a:angle,b:tilt};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(pointer.current){setAngle(pointer.current.a+(e.clientX-pointer.current.x)*.006);setTilt(Math.max(-.9,Math.min(.9,pointer.current.b+(e.clientY-pointer.current.y)*.006)))}}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null}>
      <defs><radialGradient id="personhalo"><stop stopColor="#ffecd0" stopOpacity=".9"/><stop offset=".15" stopColor="#e5be81" stopOpacity=".85"/><stop offset=".45" stopColor="#ce9b5f" stopOpacity=".3"/><stop offset="1" stopColor="#ce9b5f" stopOpacity="0"/></radialGradient><marker id="relationdirection" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M1,1L9,5L1,9" fill="none" stroke="#80c9ad"/></marker></defs>
      {filtered.map(r=>{const a=projected[r.from],b=projected[r.to],on=r.id===active.id,lit=on||related.has(r.from)&&related.has(r.to);const d=`M${a.x},${a.y}L${b.x},${b.y}`;return <g key={r.id} data-hit="true" className="rel-edge" onClick={()=>choose(r.id)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')choose(r.id)}} aria-label={`${r.from}与${r.to} · ${r.type}`}><path d={d} stroke="transparent" strokeWidth="14"/><path d={d} fill="none" stroke={relationColors[r.type]} opacity={lit?.95:.32} strokeWidth={on?2:1.2} strokeDasharray={dashed(r.type)} markerEnd={r.type==='师承'?'url(#relationdirection)':undefined}/>{motion&&lit&&!dashed(r.type)&&<circle className="rel-traveler" r="2.5" fill={relationColors[r.type]}><animateMotion dur="5.5s" repeatCount="indefinite" path={d}/></circle>}</g>})}
      {Object.entries(projected).filter(([id])=>visible.has(id)).sort((a,b)=>a[1].z-b[1].z).map(([id,n])=>{const on=focus===id,lit=on||related.has(id), end=id===active.from||id===active.to;return <g key={id} data-hit="true" role="button" aria-label={id} tabIndex={0} className="rel-node" onClick={()=>changeFocus(id)} onKeyDown={e=>{if(e.key==='Enter')changeFocus(id)}} opacity={lit||end?1:.55} transform={`translate(${n.x} ${n.y})`}><circle r={on?19:11} fill="url(#personhalo)"/><circle r={on?4:3} fill={lit?'#fff0d2':'#c8bcc0'}/>{on&&<circle r="12" fill="none" stroke="#ebc58c" opacity=".73" strokeDasharray="8 4"/>}<text y="-13" textAnchor="middle" fontSize={on?16:13} fill={lit?'#f4dfbc':'#bdc6d0'}>{id}</text></g>})}
    </svg></div>
    <div className="hist-legend">{Object.entries(relationColors).map(([kind,color])=><button key={kind} className={type===kind?'is-on':''} onClick={()=>changeType(type===kind?'全部关系':kind)}><span style={{borderColor:color,borderStyle:dashed(kind as RelationType)?'dashed':'solid'}}/>{kind}</button>)}</div>
    <h4>{focus}的关联</h4><div className="hist-chiprow">{relevant.map(r=><button key={r.id} className={active.id===r.id?'is-on':''} onClick={()=>choose(r.id)}>{r.from===focus?r.to:r.from} · {r.type}</button>)}</div>
    </section><aside className="hist-evidence"><span className="hist-kicker">{active.confidence}</span><h3>{active.from}与{active.to}</h3><div className="hist-date" style={{color:relationColors[active.type]}}>{active.type} · {active.yearLabel}</div><p>{active.story}</p>
    <h4>相遇记录</h4><p>{active.meeting}</p><div className="hist-source"><strong>文献出处</strong><p>{active.evidence}</p><a href={active.source} target="_blank" rel="noreferrer">查阅文献 <ExternalLink size={13}/></a></div>
    <h4>人物与诗篇</h4>{[active.from,active.to].map(id=><button className="hist-row" key={id} onClick={()=>onPoet(id)}>{id}<small>{poets.find(p=>p.id===id)?.alias}</small><ChevronRight/></button>)}{relatedPoems.map(p=><button className="hist-row" key={p.id} onClick={()=>onPoem(p.id)}><BookOpen/>{p.title}<ChevronRight/></button>)}</aside></div>
}

