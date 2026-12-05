import { CalendarDays, GitFork, MountainSnow } from 'lucide-react'
import Timeline from './Timeline'
import RelationsView from './RelationsView'
import Geography, { type MapVisit } from './Geography'
import './history.css'
import './geography.css'

export interface HistoryProps {
  mode:'timeline'|'relations'|'map'; poetId:string; onPoet:(id:string)=>void
  onPoem:(id:string)=>void; onYear?:(year:number)=>void; initialYear?:number; initialPlace?:string; motion?:boolean
  initialPoem?:string; initialEvent?:string; initialRelation?:string; initialRoute?:string
  onPlace?:(id:string, poet?:string, event?:string)=>void; onRelation?:(id:string)=>void; onEvent?:(id:string)=>void
  initialMapEvent?:string; mapVisit?:MapVisit; saveMapVisit?:(visit:MapVisit)=>void; mapCovered?:boolean
}
const modes={
  timeline:{Icon:CalendarDays,title:'千年诗词时间长河',subtitle:'沿着年代移动，在同一把时间尺上读诗人的一生。'},
  relations:{Icon:GitFork,title:'诗人关系星图',subtitle:'沿着交往、赠答和传承，读懂人物之间的联系。'},
  map:{Icon:MountainSnow,title:'跟着诗人游山河',subtitle:'在地图上读一段生平，或从地名回到诗文。'},
}
export default function HistoryView(props:HistoryProps) {
  if (props.mode==='timeline') return <Timeline {...props}/>
  if (props.mode==='map') return <Geography {...props}/>
  const desc=modes[props.mode]
  return <div className="historical-view relations-view"><header className="historical-header"><i><desc.Icon strokeWidth={1.25}/></i><div><h1>{desc.title}</h1><p>{desc.subtitle}</p></div></header><RelationsView {...props}/></div>
}
