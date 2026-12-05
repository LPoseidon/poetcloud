import { biographies } from '../history/poets'
import { placeLinks, type GeographyRole } from '../history/locations'
import { bookFiles, sectionNames, sourcesDirectory, type ReadingEntry, type Term } from './curriculum'
import { lowerBooks } from './curriculumLower'
import { middleBooks } from './curriculumMiddle'
import { upperBooks } from './curriculumUpper'
import { extensions } from './curriculumExtensions'
import evidence from './textbookEvidence.json'
import { poemDating, type PoemDating } from './dating'
import { gradeName, secondaryBooks, type CatalogStage, type Placement, type SchoolBook, type SecondaryWork, type SchoolStage } from './secondary'
import { juniorWorks } from './juniorBooks'
import { juniorUpperWorks } from './juniorUpperYears'
import { juniorNineWorks } from './juniorNine'
import { juniorProseWorks } from './juniorProse'
import { seniorRequiredWorks } from './seniorRequired'
import { seniorElectiveWorks } from './seniorElective'
import { extendedReading } from './extendedReading'
import { secondarySupplements } from './secondarySupplements'

export interface Poem {
  id: string
  title: string
  poetId: string
  dynasty: string
  lines: string[]
  grade: number
  term: Term
  section: string
  edition: string
  themes: string[]
  genre: string
  notes: string[]
  translation: string[]
  background: string
  year: number | null
  yearRange?: readonly [number, number]
  dating?: PoemDating
  places: string[]
  placeLinks: { id: string; role: GeographyRole }[]
  source: string
  textualSource: string
  status: string
  placements: Placement[]
}

const books = [...lowerBooks, ...middleBooks, ...upperBooks]
const poetsByName = new Map(biographies.map(p => [p.name, p]))
const verseSources = new Map<string, string>([
  ['李煜','《南唐二主词》'], ['陶渊明','《陶渊明集》'], ['苏轼','《东坡乐府》'],
  ['《诗经》','《诗经·小雅》'], ['古诗十九首','《文选》卷二十九'],
  ['汉乐府','《乐府诗集》'], ['北朝民歌','《乐府诗集》卷八十六'],
])
const eraSources: Record<string, string> = {'隋唐':'《全唐诗》','宋':'《全宋诗》或《全宋词》','元':'《元诗选》','明':'作者别集或明诗选本','清':'作者别集或清诗选本'}
const ciTitles = ['忆江南','清平乐','长相思','渔歌子','西江月·夜行黄沙道中','卜算子·送鲍浩然之浙东','浣溪沙','相见欢·无言独上西楼','水调歌头']
const extraThemes: Record<string,string> = {'四季':'春夏秋冬'}
const manuallyChecked = new Set(['村居','蝉','观书有感（其二）'])
const bookAudits = evidence as [number,string,[string,number|null,boolean,string][]][]
const primaryBooks = books.map((_, index): SchoolBook => {
  const grade = Math.floor(index / 2) + 1
  const term = index % 2 === 0 ? '上' : '下'
  return {
    id: `p${grade}${term === '上' ? 'a' : 'b'}`,
    stage: 'primary',
    label: gradeName(grade) + term + '册',
    grade, term,
    edition: '人教社统编版 · ' + bookAudits[index][1],
    source: `${sourcesDirectory}202209/${bookFiles[index]}.pdf`,
  }
})
export const schoolBooks: SchoolBook[] = [...primaryBooks, ...Object.values(secondaryBooks)]

export function placementLabel(placement: Placement) {
  return placement.book.label + ' · ' + placement.section
}

export function isInSchoolStage(poem: Poem, stage: SchoolStage | 'all') {
  return poem.placements.some(placement => stage === 'all' || placement.book.stage === stage)
}

export function isInGrade(poem: Poem, grade: number) {
  return grade === 0 || poem.placements.some(placement => placement.book.grade === grade)
}

export function matchesCurriculum(poem: Poem, stage: CatalogStage, grade = 0) {
  if (stage === 'all') return isInGrade(poem, grade)
  if (stage === 'extra') return !poem.placements.length
  return poem.placements.some(({ book }) => book.stage === stage && (!grade || book.grade === grade))
}

export const searchKey = (text: string) => text.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '')

export function matchesPoemQuery(poem: Poem, key: string) {
  return !key || [poem.title, poem.poetId, poem.genre, ...poem.placements.map(placementLabel), poem.lines.join('')].some(text => searchKey(text).includes(key))
}
function genreFor(title:string,author:string,lines:string[]) {
  if(ciTitles.includes(title)||ciTitles.some(t=>title.startsWith(t+'·'))) return '词'
  if(author==='北朝民歌'||author==='汉乐府'||title.startsWith('古朗月行'))return '乐府'
  if(author==='《诗经》')return '四言古诗'
  const lengths=lines.join('').split(/[，。？！；、：]/u).map(t=>t.trim()).filter(Boolean).map(t=>t.length)
  if(lengths.length===4&&lengths.every(n=>n===lengths[0])&&(lengths[0]===5||lengths[0]===7))return lengths[0]===5?'五言绝句':'七言绝句'
  if(lengths.length===8&&lengths.every(n=>n===lengths[0])&&(lengths[0]===5||lengths[0]===7))return lengths[0]===5?'五言律诗':'七言律诗'
  return '古诗'
}
function toPoem(entry:ReadingEntry, bookIndex:number):Poem {
  const [title,poetId,section,themes,text,translation,notes,background] = entry
  const isTextbook=bookIndex>=0
  const grade=isTextbook?Math.floor(bookIndex/2)+1:0
  const term:Term=isTextbook?(bookIndex%2===0?'上':'下'):'拓展'
  const dynasty=poetsByName.get(poetId)?.dynasty??'待考'
  const lines=text.split('/')
  const links=placeLinks.filter(l=>l.title===title&&l.poet===poetId)
  const audit=bookAudits[bookIndex]
  const record=audit?.[2].find(row=>row[0]===title)
  const page=record?.[1]
  const textbookPage=title==='村居'?null:page
  const textualSource=verseSources.get(poetId)??eraSources[dynasty]??'教材署名或选录'
  const historicalOrigin = title==='画'?'；作者及时代待考':''
  const dating = poemDating[title]
  const source = isTextbook?`${primaryBooks[bookIndex].source}${textbookPage?'#page='+textbookPage:''}`:'https://zh.wikisource.org/w/index.php?search='+encodeURIComponent(title+' '+poetId)
  const status = isTextbook?(record?.[2]||manuallyChecked.has(title)?'原教材正文及册次已对核'+historicalOrigin:'教材文本待核'):'公版古典作品 · '+textualSource
  const placements = isTextbook ? [{book:primaryBooks[bookIndex],section:sectionNames[section],source,status}] : []
  return {
    id:title,title,poetId,dynasty,lines,grade,term,section:sectionNames[section],
    edition:audit?('人教社统编版 · '+audit[1]):'公版古籍拓展阅读',
    themes:themes.split(',').map(t=>extraThemes[t]??t),genre:genreFor(title,poetId,lines),
    notes:notes.split('/').filter(Boolean),translation:translation.split('/'),background,
    year:dating?.kind==='year'?dating.year:null,yearRange:dating?.kind==='range'?dating.years:undefined,dating,
    places:[...new Set(links.map(l=>l.place))],
    placeLinks:links.map(l=>({id:l.place,role:l.role})),
    source, textualSource, status, placements,
  }
}
const catalog: Poem[] = [
  ...books.flatMap((entries,i)=>entries.map(entry=>toPoem(entry,i))),
  ...extensions.map(entry=>toPoem(entry,-1)),
]

const textKey = (lines: string[]) => lines.join('').replace(/[\p{P}\p{Z}\s]/gu, '')

function addSecondary(work: SecondaryWork) {
  const book = secondaryBooks[work.book]
  const requestedId = work.id ?? work.title
  const existing = catalog.find(p => p.id === requestedId)
  const placement: Placement = {
    book,
    section: work.section,
    source: work.source ?? book.source,
    status: '据统编教材目录归册',
  }
  const identical = existing?.poetId === work.poetId && textKey(existing.lines) === textKey(work.lines)
  if (existing && identical) {
    existing.placements.push(placement)
    return
  }
  const id = existing ? requestedId + '（' + book.label + '）' : requestedId
  const links = placeLinks.filter(l => l.title === work.title && l.poet === work.poetId)
  const dating = poemDating[id] ?? (existing?.poetId === work.poetId ? existing.dating : undefined)
  catalog.push({
    id, title: work.title, poetId: work.poetId, dynasty: work.dynasty, genre: work.genre,
    lines: work.lines, translation: work.translation, notes: work.notes, themes: work.themes, background: work.background,
    grade: book.grade, term: book.term === '中' ? '拓展' : book.term, section: work.section, edition: book.edition,
    year: dating?.kind === 'year' ? dating.year : null, yearRange: dating?.kind === 'range' ? dating.years : undefined, dating,
    places: [...new Set(links.map(l => l.place))], placeLinks: links.map(l => ({id:l.place, role:l.role})),
    source: placement.source, status: placement.status, textualSource: work.textualSource, placements: [placement],
  })
}

const drinkPoem = catalog.find(poem => poem.id === '饮酒（其五）')!
addSecondary({
  ...drinkPoem, dynasty:'魏晋南北朝', genre:'五言古诗',
  book:'j8a', section:'正式课文', source:secondaryBooks.j8a.source,
})
for (const work of [
  ...juniorWorks, ...juniorUpperWorks, ...juniorNineWorks, ...juniorProseWorks,
  ...seniorRequiredWorks, ...seniorElectiveWorks, ...secondarySupplements,
]) addSecondary(work)

for (const work of extendedReading) {
  if (catalog.some(p => p.title === work.title && p.poetId === work.poetId)) continue
  const dating = poemDating[work.title]
  const links = placeLinks.filter(link => link.title === work.title && link.poet === work.poetId)
  catalog.push({
    ...work, id:work.title, grade:0, term:'拓展', section:'非教材关联诗文', edition:'公版古籍拓展阅读',
    year:dating?.kind==='year'?dating.year:null, yearRange:dating?.kind==='range'?dating.years:undefined, dating,
    places:[...new Set(links.map(link=>link.place))], placeLinks:links.map(link=>({id:link.place,role:link.role})),
    source:'https://zh.wikisource.org/w/index.php?search='+encodeURIComponent(work.title+' '+work.poetId),
    status:'公版古典作品', placements:[],
  })
}

export const poems = catalog

