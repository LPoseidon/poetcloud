import { poets, relations } from '../history/history'
import { matchesCurriculum, poems } from '../poetry/poems'
import type { CatalogStage } from '../poetry/secondary'

export const eras = [
  { name:'先秦', start:'前221年以前', year:-300, color:'#87c9ad', x:-39, y:20 },
  { name:'秦汉', start:'前221年', year:-100, color:'#96c9ed', x:-26, y:29 },
  { name:'魏晋南北朝', start:'220年', year:420, color:'#ae9cd5', x:0, y:25 },
  { name:'隋唐', start:'581年', year:744, color:'#f3c982', x:-4, y:3 },
  { name:'五代十国', start:'907年', year:940, color:'#deab99', x:27, y:24 },
  { name:'宋', start:'960年', year:1082, color:'#84d4cb', x:24, y:-10 },
  { name:'元', start:'1271年', year:1300, color:'#92b8da', x:1, y:-22 },
  { name:'明', start:'1368年', year:1450, color:'#c1a4d7', x:-25, y:-18 },
  { name:'清', start:'1636年', year:1750, color:'#b8c997', x:39, y:-28 }
]
export const worksOf = (id:string) => poems.filter(p=>p.poetId===id)
export const people = poets
export const eraColor = (era:string) => eras.find(e=>e.name===era)?.color ?? '#a9b3cb'
export const lifespan = (p:typeof people[number]) => p.born || p.died ? `${p.born??'？'} — ${p.died??'？'}` : '生卒年待考'
export const poemThemes = [...new Set(poems.flatMap(p=>p.themes))]
export const matched = (poet:string,grade:number,theme:string,stage:CatalogStage = 'all') =>
  (stage==='all'&&!grade&&!theme) || worksOf(poet).some(p=>matchesCurriculum(p,stage,grade)&&(!theme||p.themes.includes(theme)))
export const knownRelations = relations
export const prioritized = ['李白','杜甫','王维','孟浩然','白居易','苏轼','李清照','陆游','陶渊明','曹操','屈原','李煜','王冕','于谦','郑燮','刘禹锡','柳宗元','杨万里','汪伦','高适','韩愈','王安石']
const coordinates:Record<string,[number,number,number]> = {
 '李白':[-5,4,5], '杜甫':[10,-1,3], '王维':[-16,17,1], '孟浩然':[-24,7,3], '白居易':[5,14,0], '汪伦':[-18,-5,0], '高适':[4,-8,2],
 '刘禹锡':[18,13,-3],'柳宗元':[23,5,-5],'苏轼':[29,-10,3],'陆游':[18,-22,1], '李清照':[40,-3,1], '杨万里':[34,-21,-2],
 '屈原':[-41,20,-5], '陶渊明':[-2,27,-2], '李煜':[35,26,1], '曹操':[-26,27,-6], '王冕':[0,-22,2], '于谦':[-30,-18,-5], '郑燮':[40,-26,2] }
export function random(seed:number) {
  return () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const count = new Map<string,number>()
export const stars = [...people].sort((a,b)=>{
  const rank=(id:string)=>prioritized.includes(id)?prioritized.indexOf(id):100
  return rank(a.id)-rank(b.id)||a.id.localeCompare(b.id,'zh')
}).map((p,index)=>{
  const region=eras.find(e=>e.name===p.dynasty)??{x:-42,y:-24,color:'#c1c5d3'}
  const i=count.get(p.dynasty)??0;count.set(p.dynasty,i+1)
  const a=i*2.399963; const r=3+Math.sqrt(i)*2.4
  const pos=coordinates[p.id]??[region.x+Math.cos(a)*r,region.y+Math.sin(a)*r*.68,Math.sin(a*2)*4]
  const works=worksOf(p.id)
  return {id:p.id,name:p.name,dynasty:p.dynasty,pos,works,index,featured:prioritized.includes(p.id),color:region.color,
    size:1.5+Math.sqrt(works.filter(w=>w.placements.length).length)*.9}
})
export type Star=typeof stars[number]



