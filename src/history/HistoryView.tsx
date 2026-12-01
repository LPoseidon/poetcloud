import { CalendarDays, GitFork, MountainSnow } from 'lucide-react'
import Timeline from './Timeline'
import RelationsView from './RelationsView'
import Geography from './Geography'
import './history.css'

export interface HistoryProps {
  mode:'timeline'|'relations'|'map'; poetId:string; onPoet:(id:string)=>void
  onPoem:(id:string)=>void; onYear?:(year:number)=>void; initialYear?:number; initialPlace?:string; motion?:boolean
  initialPoem?:string; onPlace?:(id:string)=>void; onRelation?:(id:string)=>void
}
const modes={
  timeline:{Icon:CalendarDays,title:'千年诗词时间长河',subtitle:'沿着年代移动，在同一把时间尺上读诗人的一生。'},
  relations:{Icon:GitFork,title:'诗人关系星图',subtitle:'沿着一束光，读一段有迹可循的交往。'},
  map:{Icon:MountainSnow,title:'跟着诗人游山河',subtitle:'从诗中的古地名出发，寻找山川、行旅与相遇的地方。'},
}
export default function HistoryView(props:HistoryProps) {
  if (props.mode==='timeline') return <Timeline {...props}/>
  const desc=modes[props.mode]
  return <div className="historical-view"><header className="historical-header"><i><desc.Icon strokeWidth={1.25}/></i><div><h1>{desc.title}</h1><p>{desc.subtitle}</p></div></header>{props.mode==='relations'?<RelationsView {...props}/>:<Geography {...props}/>}</div>
}
