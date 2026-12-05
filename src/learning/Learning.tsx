import { useEffect, useMemo, useState } from 'react'
import { BookMarked, BookOpen, Check, ChevronLeft, ChevronRight, Feather, GraduationCap, Layers, Orbit, Search, Sparkles, Stars, X } from 'lucide-react'
import { matchesCurriculum, matchesPoemQuery, placementLabel, poems, schoolBooks, searchKey } from '../poetry/poems'
import { catalogStages, genreGroup, gradeName, type BookId, type CatalogStage } from '../poetry/secondary'
import { Challenge } from './Challenge'
import { useLitPoems } from './progress'
import { sceneFor } from './poemArt'
import { VerseLandscape } from './VerseLandscape'
import './learning.css'

interface LearningProps {
  onPoem: (id: string, book?: BookId) => void
  onPoet: (id: string) => void
  initialStage?: CatalogStage
  initialGrade?: number
  onScope?: (stage: CatalogStage, grade: number) => void
  onTheme?: (theme: string) => void
}
const channels = [
  { name: '分册学习', icon: BookOpen },
  { name: '主题学习', icon: Layers },
  { name: '知识挑战', icon: Sparkles },
  { name: '学习星图', icon: Orbit },
] as const
type Channel = typeof channels[number]['name']
const pageSize = 12

function ProgressMap({ids,onPoem}: {ids:string[]; onPoem:(id:string)=>void}) {
  const items = poems.filter(p => ids.includes(p.id))
  return <div className="learn-progress"><div><Stars size={27}/><h3>我的学习星图</h3>
    <p>{items.length ? '你已在挑战中点亮 ' + items.length + ' 篇作品。点击星名可以重读。' : '每答对一道知识挑战，对应的作品就会亮起。进度保存在当前浏览器。'}</p></div>
    <div className="learn-constellation">{items.map(p => <button key={p.id} onClick={() => onPoem(p.id)}><span>✧</span>{p.title}</button>)}</div>
  </div>
}

export default function Learning({onPoem,onPoet,initialStage='all',initialGrade=0,onScope,onTheme}: LearningProps) {
  const [channel,setChannel] = useState<Channel>('分册学习')
  const [stage,setStage] = useState<CatalogStage>(initialStage)
  const [grade,setGrade] = useState(initialGrade)
  const [book,setBook] = useState<BookId | ''>('')
  const [genre,setGenre] = useState('')
  const [theme,setTheme] = useState('')
  const [search,setSearch] = useState('')
  const [page,setPage] = useState(0)
  const lit = useLitPoems()

  useEffect(() => {
    setStage(initialStage)
    setGrade(initialGrade)
  }, [initialStage, initialGrade])

  const stageBooks = schoolBooks.filter(b => stage === 'all' || b.stage === stage)
  const availableBooks = stageBooks.filter(b => !grade || b.grade === grade)
  const availableGrades = [...new Set(stageBooks.map(b => b.grade).filter(Boolean))]
  const scope = useMemo(() => poems.filter(p => matchesCurriculum(p, stage, grade)), [stage,grade])
  const inBook = scope.filter(p => !book || p.placements.some(placement => placement.book.id === book))
  const genres = [...new Set(inBook.map(p => genreGroup(p.genre)))]
  const themes = [...new Set(inBook.flatMap(p => p.themes))]
  const isQuiz = channel === '知识挑战'
  const pool = inBook.filter(p => (!genre || genreGroup(p.genre) === genre) && (channel !== '主题学习' || !theme || p.themes.includes(theme)))
  const query = searchKey(search)
  const filtered = pool.filter(p => matchesPoemQuery(p, query))
  const pageCount = Math.ceil(filtered.length / pageSize)
  const activePage = Math.min(page, Math.max(0, pageCount - 1))
  const feature = stage === 'senior' || stage === 'extra' ? undefined : filtered.find(p => sceneFor(p.title) !== 'landscape')

  function filterScope(value: CatalogStage, year: number) {
    setStage(value)
    setGrade(year)
    setBook('')
    setGenre('')
    setTheme('')
    setPage(0)
    onScope?.(value, year)
    onTheme?.('')
  }

  function switchView(view: Channel) {
    setChannel(view)
    setPage(0)
    if (view !== '主题学习' && theme) {
      setTheme('')
      onTheme?.('')
    }
  }

  return <section className="learning-hub learning-surface" aria-label="教材学习">
    <div className="learn-heading">
      <div className="learn-emblem"><BookMarked size={24}/></div>
      <div><h2>教材学习</h2><p>按学段和册次阅读统编语文的古典作品。</p></div>
    </div>
    <nav className="learn-nav" aria-label="教学模式">
      {channels.map(({name,icon:Icon}) => <button className={name===channel?'active':''} aria-pressed={name===channel} key={name} onClick={()=>switchView(name)}><Icon size={16}/>{name}</button>)}
    </nav>
    {channel === '学习星图' ? <ProgressMap ids={lit} onPoem={onPoem}/> : <>
      <div className="learn-filters">
        <div className="learn-grade-row"><span><GraduationCap size={16}/>学段</span>
          <div className="learn-stage-options">
            {catalogStages.map(item => <button type="button" key={item.id} aria-pressed={stage === item.id} onClick={() => filterScope(item.id,0)}>{item.label}</button>)}
          </div>
        </div>
        <div className="learn-select-row">
          {!!availableGrades.length && <label><span id="learn-grade-label">年级</span><select aria-labelledby="learn-grade-label" value={grade} onChange={e => filterScope(stage,Number(e.target.value))}>
            <option value={0}>全部年级</option>
            {availableGrades.map(n => <option value={n} key={n}>{gradeName(n)}</option>)}
          </select></label>}
          {!!availableBooks.length && <label><span id="learn-book-label">册次</span><select aria-labelledby="learn-book-label" value={book} onChange={e => {setBook(e.target.value as BookId | '');setGenre('');setTheme('');onTheme?.('');setPage(0)}}>
            <option value="">全部册次</option>
            {availableBooks.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select></label>}
          <label><span id="learn-genre-label">体裁</span><select aria-labelledby="learn-genre-label" value={genre} onChange={e => {setGenre(e.target.value);setPage(0)}}>
            <option value="">全部体裁</option>{genres.map(g => <option key={g}>{g}</option>)}
          </select></label>
          {channel === '主题学习' && <label>主题<select value={theme} onChange={e => {setTheme(e.target.value);onTheme?.(e.target.value);setPage(0)}}>
            <option value="">全部主题</option>{themes.map(t => <option key={t}>{t}</option>)}
          </select></label>}
        </div>
      </div>
      {isQuiz ? <Challenge key={[stage,grade,book,genre].join(':')} pool={pool} onPoem={id => onPoem(id,book || undefined)}/> : <>
        {feature && !search && <button className="learn-feature" onClick={() => onPoem(feature.id,book || undefined)}>
          <VerseLandscape key={feature.id} kind={sceneFor(feature.title)} motion={false}/><span className="learn-feature-shade"/>
          <span className="learn-feature-content"><small><Feather size={14}/>诗歌意境</small><strong>{feature.title}</strong><em>{feature.poetId} · {feature.lines[0]}</em></span>
          <span className="learn-feature-open"><BookOpen size={15}/>阅读</span>
        </button>}
        <div className="learn-catalogue-head"><h3>{schoolBooks.find(b => b.id === book)?.label ?? (theme || '收录篇目')}<small>{filtered.length} 篇</small></h3>
          <label className="learn-search"><Search size={15}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="搜篇名、作者、名句" aria-label="在当前教材篇目中搜索"/>
            {search && <button onClick={()=>{setSearch('');setPage(0)}} aria-label="清除搜索"><X size={14}/></button>}
          </label>
        </div>
        {filtered.length ? <>
          <div className="learn-list">{filtered.slice(activePage*pageSize,(activePage+1)*pageSize).map(p => {
            const placement = p.placements.find(pl => book ? pl.book.id === book : (stage === 'all' || pl.book.stage === stage) && (!grade || pl.book.grade === grade))
            return <div className="learn-entry" key={p.id}>
              <button className="learn-poem-name" onClick={() => onPoem(p.id,placement?.book.id)}>
                <span className="learn-entry-mark">{lit.includes(p.id)?<Check size={15}/>:<BookOpen size={15}/>}</span>
                <span><strong>{p.title}</strong><small>{placement ? placementLabel(placement) : '拓展阅读'} · {p.genre}</small></span>
              </button>
              <button className="learn-poet-name" onClick={() => onPoet(p.poetId)}>{p.poetId}</button>
            </div>
          })}</div>
          {pageCount > 1 && <div className="learn-pager">
            <button disabled={!activePage} onClick={()=>setPage(activePage-1)} aria-label="上一页"><ChevronLeft size={17}/></button>
            <span>{activePage+1} / {pageCount}</span>
            <button disabled={activePage+1>=pageCount} onClick={()=>setPage(activePage+1)} aria-label="下一页"><ChevronRight size={17}/></button>
          </div>}
        </> : <p className="learn-empty">这个范围内没有匹配的作品。可更换册次、体裁或搜索词。</p>}
      </>}
    </>}
  </section>
}
