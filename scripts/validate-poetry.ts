import assert from 'node:assert/strict'
import { poems } from '../src/poetry/poems'
import { poets, relations, historyEvents, places, placeLinks, journeys, dynasties } from '../src/history/history'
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
const books=poems.filter(p=>p.grade>0)
assert.equal(books.length,112)
assert.deepEqual(Array.from({length:12},(_,i)=>books.filter(p=>p.grade===Math.floor(i/2)+1&&p.term===(i%2?'下':'上')).length),[6,7,7,7,9,9,10,9,11,11,9,17])
for(const p of poems){
  assert(poetIds.has(p.poetId),p.title)
  assert(p.lines.every(Boolean)&&p.lines.length>0&&p.notes.length>0&&p.themes.length>0,p.id)
  assert.equal(p.translation.length,p.lines.length,p.id)
  assert(new URL(p.source).protocol==='https:',p.title)
  assert(p.places.every(id=>placeIds.has(id)),p.id)
  assert(p.placeLinks.every(link=>placeIds.has(link.id)),p.id)
  if(p.grade)assert(p.status.includes('已对核')&&p.source.includes('.pdf'),p.id)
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
for(const [poet,route] of Object.entries(journeys))assert(poetIds.has(poet)&&route.every(id=>placeIds.has(id)),poet)
for(const link of placeLinks)assert(placeIds.has(link.place)&&poetIds.has(link.poet)&&link.source,link.place)
for(const era of dynasties)assert(poets.some(p=>p.dynasty===era.name),era.name)
const illustrated=['静夜思','望庐山瀑布','春晓','江雪','小池','送元二使安西','望洞庭','早发白帝城']
assert.equal(new Set(illustrated.map(title=>{assert(poemIds.has(title));return sceneFor(title)})).size,8)
for(const kind of quizKinds)assert(makeQuestion(kind,books),kind)
console.log(`已校验 ${poems.length} 首诗词、${poets.length} 位诗人或署名、${relations.length} 条关系、${historyEvents.length} 个事件、${places.length} 处地名和 8 类挑战。`)

