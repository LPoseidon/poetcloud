import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { isInSchoolStage, matchesPoemQuery, poems, schoolBooks, searchKey } from '../src/poetry/poems'
import { poets, relations, historyEvents, places, placeLinks, dynasties } from '../src/history/history'
import { eventsById, narrativeByEvent, relationEvents, travelRoutes } from '../src/history/paths'
import { sceneryByPlace } from '../src/history/scenery'
import { makeQuestion, quizKinds } from '../src/learning/quiz'
import { sceneFor } from '../src/learning/poemArt'
import { poemDating } from '../src/poetry/dating'
import { entriesAt, firstYear, indexYear, lastYear, yearIndex } from '../src/history/chronology'

function ids<T extends {id:string}>(items:T[]) {
  const keys = new Set(items.map(p=>p.id))
  assert.equal(keys.size, items.length, 'Duplicate IDs')
  return keys
}
const poemIds=ids(poems),poetIds=ids(poets),placeIds=ids(places)
ids(relations)
ids(historyEvents)
const primary=poems.filter(p=>isInSchoolStage(p,'primary'))
const bookIds=ids(schoolBooks)
const worksIn=(bookId:string)=>poems.filter(p=>p.placements.some(({book})=>book.id===bookId))
assert.equal(primary.length,112)
assert.deepEqual(schoolBooks.filter(b=>b.stage==='primary').map(b=>worksIn(b.id).length),[6,7,7,7,9,9,10,9,11,11,9,17])
assert.deepEqual(schoolBooks.filter(b=>b.stage==='junior').map(b=>worksIn(b.id).length),[12,14,20,14,12,18])
assert.deepEqual(schoolBooks.filter(b=>b.stage==='senior').map(b=>worksIn(b.id).length),[18,9,8,5,15])
assert(worksIn('j8a').some(p=>p.id==='饮酒（其五）'))
assert(worksIn('sra').some(p=>p.id==='赤壁赋'&&matchesPoemQuery(p,searchKey('清风徐来 水波不兴'))))
for(const p of poems){
  assert(poetIds.has(p.poetId),p.title)
  assert(p.lines.every(Boolean)&&p.lines.length>0&&p.notes.length>0&&p.themes.length>0,p.id)
  assert.equal(p.translation.length,p.lines.length,p.id)
  assert(new URL(p.source).protocol==='https:',p.title)
  assert(p.places.every(id=>placeIds.has(id)),p.id)
  assert(p.placeLinks.every(link=>placeIds.has(link.id)),p.id)
  const placementIds = new Set<string>()
  for (const placement of p.placements) {
    const bookId = placement.book.id
    assert(bookIds.has(bookId) && !placementIds.has(bookId) && placement.section && placement.status, p.id)
    placementIds.add(bookId)
    assert.equal(new URL(placement.source).protocol, 'https:', p.id)
    if (placement.book.stage === 'primary') {
      assert(placement.status.includes('已对核') && placement.source.includes('.pdf'), p.id)
    }
  }
  if(p.year!==null){const author=poets.find(a=>a.id===p.poetId)!;assert(p.year>=(author.born??-Infinity)&&p.year<=(author.died??Infinity),p.id)}
}
for(const p of poets){
  assert(p.source&&p.bio&&p.confidence,p.id)
  assert(p.born===null||p.died===null||p.born<=p.died,p.id)
  assert(p.works.every(id=>poemIds.has(id)),p.id)
  assert(p.places.every(id=>placeIds.has(id)),p.id)
}
for(const r of relations){
  assert(poetIds.has(r.from)&&poetIds.has(r.to)&&r.from!==r.to,r.id)
  assert(r.evidence&&r.meeting&&r.confidence&&new URL(r.source).protocol==='https:',r.id)
  assert(r.poemIds.every(id=>poemIds.has(id)),r.id)
}
for(const e of historyEvents)assert(e.source&&e.people.every(id=>poetIds.has(id))&&e.places.every(id=>placeIds.has(id)),e.id)
for (const e of historyEvents) {
  assert(e.year !== 0 && e.year >= firstYear && e.year <= lastYear, e.id)
  assert(e.titles.every(id => poemIds.has(id)), e.id)
  if (e.sourceUrl) assert.equal(new URL(e.sourceUrl).protocol, 'https:', e.id)
}
for (const [id, dating] of Object.entries(poemDating)) {
  assert(dating && poemIds.has(id) && dating.source, id)
  if (dating.url) assert.equal(new URL(dating.url).protocol, 'https:', id)
  const years = dating.kind === 'year' ? [dating.year] : dating.years
  if (dating.kind !== 'year') assert(years[0] < years[1] && dating.note, id)
  const author = poets.find(p => p.id === poems.find(work => work.id === id)?.poetId)!
  assert(years.every(y => y !== 0 && y >= firstYear && y <= lastYear &&
    y >= (author.born ?? -Infinity) && y <= (author.died ?? Infinity)), id)
}
assert.equal(indexYear(yearIndex(-1) + 1), 1, 'No year zero')
assert(entriesAt(744).some(e => e.kind === 'event' && e.id === 'li-du'))
assert(!entriesAt(743).some(e => e.kind === 'event'))
assert([725, 759].every(year => entriesAt(year).some(e => e.id === '早发白帝城')))
assert(!entriesAt(744).some(e => e.id === '早发白帝城'), 'Alternative dates do not form an interval')
assert(entriesAt(810).some(e => e.id === '江雪'), 'An inferred interval has interior years')
for (const [poet,route] of Object.entries(travelRoutes)) {
  assert(poetIds.has(poet)&&route.length>1, poet)
  for (const [index,{place,event}] of route.entries()) {
    assert(placeIds.has(place)&&event.places.includes(place)&&event.people.includes(poet), poet+' '+place)
    if (index) assert(route[index-1].event.year<=event.year, poet)
  }
}
for (const [id, related] of Object.entries(relationEvents)) {
  const relation=relations.find(r=>r.id===id)
  assert(relation,id)
  for (const record of related) {
    const event=eventsById.get(record)
    assert(event?.people.includes(relation.from)&&event.people.includes(relation.to),id+' '+record)
  }
}
for (const [id,story] of narrativeByEvent) {
  assert(eventsById.has(id) && story.adjacent.every(record=>record!==id&&eventsById.has(record)),id)
}
for (const [place,scene] of Object.entries(sceneryByPlace)) {
  assert(placeIds.has(place)&&scene.readings?.every(id=>poemIds.has(id))!==false,place)
  for (const photo of scene.alternate?[scene,scene.alternate]:[scene]) {
    assert(photo.alt&&photo.photographer&&/^\d{4}-\d{2}-\d{2}$/.test(photo.date),place)
    assert.equal(new URL(photo.source).protocol,'https:',place)
    assert.equal(new URL(photo.licenseUrl).protocol,'https:',place)
    for(const size of ['preview','large']) {
      const asset=new URL(`../public/scenery/${photo.image}-${size}.webp`,import.meta.url)
      assert(statSync(asset).size>0,asset.pathname)
    }
  }
}
for(const link of placeLinks)assert(placeIds.has(link.place)&&poetIds.has(link.poet)&&link.source,link.place)
for(const era of dynasties)assert(poets.some(p=>p.dynasty===era.name),era.name)
const illustrated=['静夜思','望庐山瀑布','春晓','江雪','小池','送元二使安西','望洞庭','早发白帝城']
assert.equal(new Set(illustrated.map(title=>{assert(poemIds.has(title));return sceneFor(title)})).size,8)
for(const kind of quizKinds)assert(makeQuestion(kind,primary),kind)
for (const stage of ['junior', 'senior'] as const) {
  const pool = poems.filter(p=>isInSchoolStage(p,stage))
  for (const kind of ['诗句寻人','诗人寻诗','古诗填空','上下句连线'] as const) {
    const question = makeQuestion(kind,pool)
    assert(question && pool.some(p=>p.id===question.poemId), stage+' '+kind)
  }
}
console.log(`已校验 ${poems.length} 篇诗文、${schoolBooks.length} 册教材、${poets.length} 位作者或署名、${relations.length} 条关系、${historyEvents.length} 个事件、${places.length} 处地名和 8 类挑战。`)

