import { biographies, type Biography } from './poets'
import { historyEvents } from './events'
import { places, placeLinks } from './locations'
import { relations as historicalRelations } from './relationships'
import { poems } from '../poetry/poems'
export { historyEvents, places, placeLinks }
export const relations = historicalRelations.map(r=>({
  ...r, poemIds:poems.filter(p=>[r.from,r.to].includes(p.poetId)&&r.titles.some(t=>p.title.includes(t))).map(p=>p.id),
}))
export { journeys } from './locations'
export { relationColors } from './relationships'
export type { HistoryEvent } from './events'
export type { Relation, RelationType } from './relationships'
export type { PlaceLink, PlaceRecord } from './locations'
export interface Era {name:string; start:number; end:number; color:string; note:string}
export const dynasties:Era[] = [
  {name:'先秦',start:-1046,end:-222,color:'#a99ac6',note:'展示范围从西周起，先秦还包括更早的历史。'},
  {name:'秦汉',start:-221,end:219,color:'#7ea9b5',note:'自秦统一六国至东汉末。'},
  {name:'魏晋南北朝',start:220,end:580,color:'#a79bc8',note:'包含三国、两晋及南北朝，部分政权同时存在。'},
  {name:'隋唐',start:581,end:906,color:'#e6b46e',note:'隋建于581年，唐建于618年。'},
  {name:'五代十国',start:907,end:959,color:'#ba9fbe',note:'五代在960年结束，一些南方政权仍与北宋并存。'},
  {name:'宋',start:960,end:1270,color:'#82b8bb',note:'960年建宋，1279年南宋灭亡。1271至1279年宋元并立。'},
  {name:'元',start:1271,end:1367,color:'#96a7c8',note:'1271年定国号，1279年南宋灭亡。'},
  {name:'明',start:1368,end:1643,color:'#c28c77',note:'1368年明朝建立。'},
  {name:'清',start:1644,end:1912,color:'#b59ab9',note:'清在1636年定国号，本时间带从1644年迁都北京起算。'},
]
export interface Poet extends Biography { id:string; events:string[]; places:string[]; works:string[]; connections:string[] }
const all:Biography[] = [...biographies]
const names = new Set(all.map(p=>p.name))
for (const poem of poems) {
  if (names.has(poem.poetId)) continue
  names.add(poem.poetId)
  all.push({name:poem.poetId,dynasty:poem.dynasty,born:null,died:null,alias:'',confidence:'生卒待核',source:poem.source,bio:`可从《${poem.title}》阅读这位作者的作品。生平细节仍待核考。`,style:'参看作品页面的逐句解读。'})
}
export const poets:Poet[] = all.map(p=>({
  ...p,id:p.name,events:historyEvents.filter(e=>e.people.includes(p.name)).map(e=>e.id),
  places:[...new Set(placeLinks.filter(l=>l.poet===p.name && (l.role==='到访'||l.role==='写作')).map(l=>l.place))],
  works:poems.filter(w=>w.poetId===p.name).map(w=>w.id),
  connections:relations.filter(r=>r.from===p.name||r.to===p.name).map(r=>r.id),
}))
export const displayYear = (y:number|null) => y===null ? '待考' : y<0 ? `前${-y}` : String(y)
export const yearEra = (year:number) => dynasties.find(e=>year>=e.start && year<=e.end) ?? dynasties[0]
