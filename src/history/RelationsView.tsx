import { useRef, useState } from 'react'
import { BookOpen, CalendarDays, ChevronRight, ExternalLink, MapPin, RotateCcw } from 'lucide-react'
import { displayYear, poets, relations, type RelationType } from './history'
import { poems } from '../poetry/poems'
import type { HistoryProps } from './HistoryView'
import { eventsById, relationEvents } from './paths'
import { lifespan } from '../explorer/model'

const relationInk: Record<RelationType, string> = {
  '相遇': '#8e4735',
  '朋友交往': '#365c80',
  '亲属': '#984958',
  '赠答': '#72517d',
  '师承': '#356656',
  '文学影响': '#65597f',
  '同代': '#66665b',
  '同地': '#596872',
}

// Each group has its own focal plane; rotation projects real three-component coordinates.
const nodes:Record<string,[number,number,number]> = {
  '李白':[-100,-30,32],'杜甫':[-188,-90,0],'高适':[-268,-28,-16],'孟浩然':[-203,38,28],'王维':[-287,89,-8],'汪伦':[-66,65,48],
  '白居易':[-18,-99,-22],'元稹':[69,-135,30],'刘禹锡':[45,-56,42],'柳宗元':[126,-62,-5],'韩愈':[202,-102,20],
  '苏轼':[83,57,27],'苏辙':[14,114,50],'王安石':[197,76,15],'欧阳修':[143,9,32],'黄庭坚':[149,137,49],
  '陶渊明':[-30,24,-60],'陆游':[253,-9,25],'辛弃疾':[307,43,15],'李清照':[-227,137,8],'杨万里':[-123,134,0],
  '严武':[-269,-129,22],'张怀民':[64,143,10],
}
export default function RelationsView({poetId,initialRelation,onPoet,onPoem,onEvent,onPlace,motion=true}:HistoryProps) {
  const linked=relations.find(r=>r.id===initialRelation)
  const initial=linked?.from??(nodes[poetId]?poetId:'李白')
  const [focus,setFocus]=useState(initial), [relationId,setRelation]=useState(()=>(linked??relations.find(r=>r.from===initial||r.to===initial)??relations[0]).id)
  const [type,setType]=useState('全部关系'),[angle,setAngle]=useState(0),[tilt,setTilt]=useState(.05)
  const [whole,setWhole]=useState(false)
  const pointer=useRef<{x:number;y:number;a:number;b:number}|null>(null)
  const active=relations.find(r=>r.id===relationId)!
  const filtered=relations.filter(r=>type==='全部关系'||r.type===type)
  const relevant=filtered.filter(r=>r.from===focus||r.to===focus)
  const related=new Set(relevant.flatMap(r=>[r.from,r.to]))
  const edges=whole?filtered:relevant
  const visible=new Set(edges.flatMap(r=>[r.from,r.to]))
  const changeFocus=(id:string)=>{setFocus(id);const link=filtered.find(r=>r.from===id||r.to===id)??relations.find(r=>r.from===id||r.to===id);if(link) {setRelation(link.id);if(!filtered.includes(link))setType('全部关系')}}
  const changeType=(kind:string)=>{setType(kind);const next=relations.find(r=>(kind==='全部关系'||r.type===kind)&&(r.from===focus||r.to===focus))??relations.find(r=>r.type===kind); if(next){setRelation(next.id);if(next.from!==focus&&next.to!==focus)setFocus(next.from)}}
  const project=([x,y,z]:[number,number,number])=>{
    const rotatedX=x*Math.cos(angle)+z*Math.sin(angle), depth=-x*Math.sin(angle)+z*Math.cos(angle)
    const rotatedY=y*Math.cos(tilt)-depth*Math.sin(tilt), rotatedZ=y*Math.sin(tilt)+depth*Math.cos(tilt)
    const perspective=740/(840-rotatedZ)
    return {x:340+rotatedX*perspective,y:173+rotatedY*perspective,z:rotatedZ}
  }
  const projected=Object.fromEntries(Object.entries(nodes).map(([id,n])=>[id,project(n)]))
  const graphPeople=Object.entries(projected).filter(([id])=>visible.has(id))
  const xs=graphPeople.map(([,point])=>point.x),ys=graphPeople.map(([,point])=>point.y)
  const middleX=(Math.min(...xs)+Math.max(...xs))/2,middleY=(Math.min(...ys)+Math.max(...ys))/2
  const graphWidth=Math.max(300,Math.max(...xs)-Math.min(...xs)+100,(Math.max(...ys)-Math.min(...ys)+85)*1.65)
  const graphHeight=graphWidth/1.65
  const viewBox=whole||!graphPeople.length?'0 0 680 350':`${middleX-graphWidth/2} ${middleY-graphHeight/2} ${graphWidth} ${graphHeight}`
  const choose=(id:string)=>{const r=relations.find(r=>r.id===id)!;setRelation(id);if(![r.from,r.to].includes(focus))setFocus(r.from)}
  const relatedPoems=poems.filter(p=>active.poemIds.includes(p.id))
  const records=(relationEvents[active.id]??[]).map(id=>eventsById.get(id)!)
  const placeIds=[...new Set(records.filter(event=>event.year===active.year).flatMap(e=>e.places))]
  const people=[active.from,active.to].map(id=>poets.find(p=>p.id===id)!)
  const dashed=(kind:RelationType)=>['文学影响','同代','同地'].includes(kind)?'5 6':undefined
  return <div className="hist-split"><section className="hist-chart"><div className="hist-tools">
    <select aria-label="关系网络中心人物" value={focus} onChange={e=>changeFocus(e.target.value)}>{Object.keys(nodes).map(id=><option key={id}>{id}</option>)}</select>
    <select aria-label="选择关系类别" value={type} onChange={e=>changeType(e.target.value)}>{['全部关系',...Object.keys(relationInk)].map(t=><option key={t}>{t}</option>)}</select>
    <button aria-label="恢复关系视角" onClick={()=>{setAngle(0);setTilt(.05)}}><RotateCcw/></button>
    <button onClick={()=>setWhole(!whole)} aria-pressed={whole}>{whole?'只看中心人物':'查看全网'}</button>
    <span className="hist-tools-note">拖动旋转 · 选中连线读交往</span></div>
    <div className="hist-plot rel-plot" data-extent={whole?'network':'focused'}><svg viewBox={viewBox} role="group" aria-label="三维诗人交往网络" onPointerDown={e=>{if((e.target as Element).closest('[data-hit]'))return;pointer.current={x:e.clientX,y:e.clientY,a:angle,b:tilt};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(pointer.current){setAngle(pointer.current.a+(e.clientX-pointer.current.x)*.006);setTilt(Math.max(-.9,Math.min(.9,pointer.current.b+(e.clientY-pointer.current.y)*.006)))}}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null}>
      <defs>
        <marker id="relationdirection" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M1,1L9,5L1,9" fill="none" stroke={relationInk['师承']}/>
        </marker>
      </defs>
      {edges.map(r=>{const a=projected[r.from],b=projected[r.to],on=r.id===active.id,lit=on||r.from===focus||r.to===focus;const d=`M${a.x},${a.y}L${b.x},${b.y}`;return <g key={r.id} data-hit="true" className="rel-edge" onClick={()=>choose(r.id)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')choose(r.id)}} aria-pressed={on} aria-label={`${r.from}与${r.to} · ${r.type}`}><path d={d} stroke="transparent" strokeWidth="14"/><path d={d} fill="none" stroke={relationInk[r.type]} opacity={lit?.94:.52} strokeWidth={on?2.5:1.3} strokeDasharray={dashed(r.type)} markerEnd={r.type==='师承'?'url(#relationdirection)':undefined}/>{motion&&on&&!dashed(r.type)&&<circle className="rel-traveler" r="2.5" fill={relationInk[r.type]}><animateMotion dur="5.5s" repeatCount="indefinite" path={d}/></circle>}</g>})}
      {graphPeople.sort((a,b)=>a[1].z-b[1].z).map(([id,n])=>{const on=focus===id,lit=on||related.has(id), end=id===active.from||id===active.to;return <g key={id} data-hit="true" role="button" aria-label={id} aria-pressed={on} tabIndex={0} className="rel-node" onClick={()=>changeFocus(id)} onKeyDown={e=>{if(e.key==='Enter')changeFocus(id)}} opacity={lit||end?1:.82} transform={`translate(${n.x} ${n.y})`}><circle className="rel-ring" r={on?13:8}/><circle className="rel-center" r={on?4.5:3.2}/><text y={on?-20:-13} textAnchor="middle" fontSize={on?16:13}>{id}</text></g>})}
    </svg></div>
    <div className="hist-legend hist-key"><span><i/>文献记载</span><span><i className="dashed"/>文学影响或时空参照</span><span>箭头表示文学提携及师承方向</span></div>
    <h4>{focus}的关联</h4><div className="hist-chiprow">{relevant.map(r=><button key={r.id} className={active.id===r.id?'is-on':''} onClick={()=>choose(r.id)}>{r.from===focus?r.to:r.from} · {r.type}</button>)}</div>
    </section><aside className="hist-evidence"><span className="hist-kicker">{active.confidence}</span><h3>{active.from}与{active.to}</h3><div className="hist-date" style={{color:relationInk[active.type]}}>{active.type} · {active.yearLabel}</div><p>{active.story}</p>
    <div className="hist-source"><strong>文献能说明什么</strong><p>{active.meeting}</p><details><summary>具体出处</summary><p>{active.evidence}</p></details><a href={active.source} target="_blank" rel="noreferrer">查阅文献 <ExternalLink size={13}/></a></div>
    {(records.length>0||placeIds.length>0)&&<><h4>时间与地点</h4>{records.map(e=><button className="hist-row" key={e.id} onClick={()=>onEvent?.(e.id)}><CalendarDays/>{e.title}<small>{e.approx?'约 ':''}{displayYear(e.year)} 年</small><ChevronRight/></button>)}<div className="hist-chiprow">{placeIds.map(id=><button key={id} onClick={()=>onPlace?.(id,active.from)}><MapPin size={14}/>{id}</button>)}</div></>}
    <h4>人物生平</h4><div className="hist-people">{people.map(p=><button key={p.id} onClick={()=>onPoet(p.id)}><b>{p.name}</b><small>{lifespan(p)}</small><ChevronRight size={15}/></button>)}</div>
    {!!relatedPoems.length&&<><h4>相关作品</h4>{relatedPoems.map(p=><button className="hist-row" key={p.id} onClick={()=>onPoem(p.id)}><BookOpen/>{p.title}<ChevronRight/></button>)}</>}</aside></div>
}

