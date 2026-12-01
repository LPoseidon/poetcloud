import { poems, type Poem } from '../poetry/poems'
import { dynasties, historyEvents, poets, yearEra, type HistoryEvent, type Poet } from './history'

export const firstYear = dynasties[0].start
export const lastYear = dynasties[dynasties.length - 1].end
export const yearIndex = (year: number) => year > 0 ? year - 1 : year
export const indexYear = (index: number) => index >= 0 ? index + 1 : index
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const datedPoems = poems.filter((poem): poem is Poem & { dating: NonNullable<Poem['dating']> } => !!poem.dating)

export type ChronologyEntry =
  | { kind: 'event'; id: string; year: number; event: HistoryEvent }
  | { kind: 'poem'; id: string; year: number; work: typeof datedPoems[number]; end?: number }

export const entries: ChronologyEntry[] = [
  ...historyEvents.map(event => ({ kind: 'event' as const, id: event.id, year: event.year, event })),
  ...datedPoems.flatMap((work): ChronologyEntry[] => {
    const date = work.dating
    switch (date.kind) {
      case 'year':
        return [{ kind: 'poem', id: work.id, year: date.year, work }]
      case 'range':
        return [{ kind: 'poem', id: work.id, year: date.years[0], end: date.years[1], work }]
      case 'alternatives':
        return date.years.map(year => ({ kind: 'poem', id: work.id, year, work }))
    }
  }),
].sort((a, b) => a.year - b.year)

export const entryTitle = (entry: ChronologyEntry) => entry.kind === 'event' ? entry.event.title : entry.work.title
export const entryEnd = (entry: ChronologyEntry) => entry.kind === 'poem' ? entry.end ?? entry.year : entry.year
export const entriesAt = (year: number) => entries.filter(entry => entry.year <= year && entryEnd(entry) >= year)
export const entryKey = (entry: ChronologyEntry) => [entry.kind, entry.id, entry.year].join(':')
export const knownLifespans = poets.filter(p => p.born !== null || p.died !== null)

export const tours = [
  { eventId: 'li-du', name: '李杜相遇', ids: ['李白', '杜甫', '王维'] },
  { eventId: 'yangzhou', name: '扬州唱和', ids: ['刘禹锡', '白居易', '柳宗元'] },
  { eventId: 'sushi-moon', name: '密州中秋', ids: ['苏轼', '苏辙', '王安石'] },
  { eventId: 'lu-xin', name: '南宋诗人', ids: ['陆游', '辛弃疾', '杨万里'] },
]

export const eraStartPoints: Record<string, { year: number; span: number }> = {
  '先秦': { year: -278, span: 210 },
  '秦汉': { year: -221, span: 260 },
  '魏晋南北朝': { year: 405, span: 170 },
  '隋唐': { year: 744, span: 120 },
  '五代十国': { year: 950, span: 90 },
  '宋': { year: 1076, span: 105 },
  '元': { year: 1271, span: 150 },
  '明': { year: 1449, span: 170 },
  '清': { year: 1839, span: 180 },
}

export function initialPeople(year: number, preferred: string[] = []) {
  const era = yearEra(year).name
  const inEra = knownLifespans.filter(p => p.dynasty === era)
  const living = inEra.filter(p => p.born !== null && p.died !== null && p.born <= year && p.died >= year)
  const nearest = [...inEra].sort((a, b) => {
    const distance = (p: Poet) => Math.abs((p.born ?? p.died ?? year) - year)
    return distance(a) - distance(b)
  })
  const ids = [...preferred, ...living.map(p => p.id), ...nearest.map(p => p.id)]
  return [...new Set(ids)].filter(id => knownLifespans.some(p => p.id === id)).slice(0, 3)
}

export function personAt(poet: Poet, year: number) {
  const { born, died } = poet
  if (born !== null && year < born) return '尚未出生'
  if (died !== null && year > died) return '已经离世'
  if (born === null || died === null) return '生卒有待考'
  return '约 ' + (yearIndex(year) - yearIndex(born)) + ' 岁'
}
