import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowUpRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Clock3, Diamond, GitFork, MapPin, Pause, Play, Plus, ZoomIn, ZoomOut } from 'lucide-react'
import { datingLabel } from '../poetry/dating'
import { poems } from '../poetry/poems'
import { displayYear, dynasties, historyEvents, poets, relations, yearEra } from './history'
import {
  clamp, entries, entriesAt, entryEnd, entryKey, entryTitle, eraStartPoints, firstYear, indexYear,
  initialPeople, knownLifespans, lastYear, personAt, tours, yearIndex, type ChronologyEntry,
} from './chronology'
import RiverPlot, { trackColors } from './RiverPlot'
import { eventsById, narrativeByEvent, relationEvents } from './paths'
import type { HistoryProps } from './HistoryView'
import './timeline.css'

const minIndex = yearIndex(firstYear)
const maxIndex = yearIndex(lastYear)
const maxSpan = maxIndex - minIndex
const defaultSpan = 120
const endYears = [...new Set(entries.flatMap(entry => [entry.year, entryEnd(entry)]))].sort((a, b) => a - b)

function entryDate(entry: ChronologyEntry) {
  if (entry.kind === 'poem') return datingLabel(entry.work.dating)
  return (entry.event.approx ? '约 ' : '') + displayYear(entry.year) + ' 年'
}

export default function Timeline({ poetId, initialYear, initialPoem, initialEvent, onYear, onPoem, onPoet, onPlace, onRelation }: HistoryProps) {
  const first = clamp(initialYear ?? 744, firstYear, lastYear) || 1
  const launch = entriesAt(first).find(e => e.kind === 'poem' ? e.id === initialPoem : e.id === initialEvent)
  const launchPoet = launch?.kind === 'poem' ? launch.work.poetId : poetId
  const firstTour = tours.find(tour => historyEvents.some(ev => ev.id === tour.eventId && ev.year === first))
  const [year, setYear] = useState(first)
  const [center, setCenter] = useState(yearIndex(first))
  const [span, setSpan] = useState(defaultSpan)
  const [playing, setPlaying] = useState(false)
  const [selection, setSelection] = useState(launch ? entryKey(launch) : '')
  const [ids, setIds] = useState(() => initialPeople(first, [...(launch?.kind==='event'?launch.event.people:firstTour?.ids??[]), launchPoet]))
  const [listExpanded, setListExpanded] = useState(false)

  const from = clamp(Math.round(center - span / 2), minIndex, maxIndex - span)
  const to = from + span
  const era = yearEra(year)
  const nodes = entries.filter(e => yearIndex(e.year) <= to && yearIndex(entryEnd(e)) >= from)
  const matching = entriesAt(year).sort((a, b) => {
    const priority = (e: ChronologyEntry) => e.kind === 'event' ? 0 : e.work.dating.kind === 'year' ? 1 : 2
    return priority(a) - priority(b)
  })
  const active = matching.find(entry => entryKey(entry) === selection) ?? matching[0]
  const event = active?.kind === 'event' ? active.event : undefined
  const work = active?.kind === 'poem' ? active.work : undefined
  const relatedWorks = event ? poems.filter(p => event.titles.includes(p.id)) : []
  const relatedPeople = event?.people ?? (work ? [work.poetId] : [])
  const connections = event ? relations.filter(r => relationEvents[r.id]?.includes(event.id)) : []
  const narrative = event && narrativeByEvent.get(event.id)

  const people = ids.flatMap(id => poets.find(p => p.id === id) ?? [])
  const lifetimeKnown = people.every(p => p.born !== null && p.died !== null)
  const overlapStart = lifetimeKnown ? Math.max(...people.map(p => p.born!)) : Infinity
  const overlapEnd = lifetimeKnown ? Math.min(...people.map(p => p.died!)) : -Infinity
  const overlap: [number, number] | null = people.length >= 2 && overlapStart <= overlapEnd ? [overlapStart, overlapEnd] : null
  const overlappingText = overlap ? displayYear(overlap[0]) + '—' + displayYear(overlap[1]) + ' 年' : null
  const previous = endYears.filter(n => n < year).at(-1)
  const next = endYears.find(n => n > year)
  const list = nodes.filter(e => e.kind === 'event')
  const displayed = listExpanded ? list : [...list].sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year)).slice(0, 4).sort((a, b) => a.year - b.year)

  function seek(value: number, { recenter = false, key = '' } = {}) {
    setYear(value)
    setSelection(key)
    onYear?.(value)
    if (recenter || yearIndex(value) < from || yearIndex(value) > to) setCenter(yearIndex(value))
  }

  useEffect(() => {
    if (!playing) return
    if (!next) { setPlaying(false); return }
    const timeout = window.setTimeout(() => seek(next), 1700)
    return () => window.clearTimeout(timeout)
  })

  function jumpEra(name: string) {
    const point = eraStartPoints[name]
    setPlaying(false)
    setSpan(point.span)
    setIds(initialPeople(point.year))
    seek(point.year, { recenter: true })
  }
  function pick(entry: ChronologyEntry, recenter = false) {
    setPlaying(false)
    const firstVisibleYear = Math.max(entry.year, indexYear(from))
    const anchor = entryEnd(entry) > entry.year ? clamp(year, firstVisibleYear, entryEnd(entry)) : entry.year
    seek(anchor, { recenter, key: entryKey(entry) })
  }

  function followStory(id: string) {
    const entry = entries.find(e => e.kind === 'event' && e.id === id)
    if (entry?.kind !== 'event') return
    setIds(initialPeople(entry.year, entry.event.people))
    pick(entry, true)
  }
  function zoom(factor: number) {
    setSpan(value => clamp(Math.round(value * factor), 25, maxSpan))
    const selectedInView = yearIndex(year) >= from && yearIndex(year) <= to
    if (selectedInView) setCenter(yearIndex(year))
  }
  function addPerson(id: string) {
    const p = knownLifespans.find(p => p.id === id)
    if (!p || ids.length >= 6 || ids.includes(id)) return
    setIds([...ids, id])
    const start = Math.min(indexYear(from), p.born ?? p.died!)
    const end = Math.max(indexYear(to), p.died ?? p.born!)
    const startIndex = yearIndex(start)
    const endIndex = yearIndex(end)
    setSpan(Math.min(maxSpan, endIndex - startIndex))
    setCenter((startIndex + endIndex) / 2)
  }

  return <section className="chronology" aria-labelledby="river-title" style={{ '--era-tint': era.color } as CSSProperties}>
    <header className="river-header">
      <div className="river-title-block"><h1 id="river-title">千年诗词时间长河</h1><p>沿着时间读诗，看诗人在同一年经历了什么。</p></div>
      <div className="river-topics" aria-label="导览主题">
        {tours.map(tour => <button key={tour.eventId} aria-pressed={event?.id === tour.eventId} onClick={() => {
          const entry = entries.find(e => e.kind === 'event' && e.id === tour.eventId)!
          setSpan(defaultSpan)
          setIds(tour.ids)
          pick(entry, true)
        }}><span>{entryYearsLabel(tour.eventId)}</span><b>{tour.name}</b><ChevronRight size={15} /></button>)}
      </div>
    </header>

    <nav className="river-era-nav" aria-label="按朝代浏览">
      {dynasties.map(d => <button key={d.name} aria-current={era.name === d.name ? 'date' : undefined}
        style={{ '--tint': d.color } as CSSProperties} onClick={() => jumpEra(d.name)}>
        <i /><strong>{d.name}</strong><small>{displayYear(d.start)}年起</small>
      </button>)}
    </nav>

    <div className="river-layout">
      <div className="river-main">
        <section className="river-board" aria-label="诗史与人物对照">
          <div className="river-board-head">
            <div className="river-year-stack"><strong data-selected-year={year}>{displayYear(year)}</strong><div><b>年 · {era.name}</b><span>{displayYear(indexYear(from))}—{displayYear(indexYear(to))} 年</span></div></div>
            <div className="river-tools">
              <button aria-label="上一条时间记录" disabled={previous === undefined} onClick={() => { setPlaying(false); if (previous !== undefined) seek(previous) }}><ChevronLeft size={18} /></button>
              <button className="river-play" aria-label={playing ? '暂停时间导览' : '播放时间导览'} aria-pressed={playing} disabled={!playing && next === undefined}
                onClick={() => setPlaying(!playing)}>{playing ? <Pause size={16} /> : <Play size={16} />}<span>{playing ? '暂停' : '播放'}</span></button>
              <button aria-label="下一条时间记录" disabled={next === undefined} onClick={() => { setPlaying(false); if (next !== undefined) seek(next) }}><ChevronRight size={18} /></button>
              <i /><button aria-label="缩小年代刻度" onClick={() => zoom(1.6)}><ZoomOut size={18} /></button>
              <button aria-label="放大年代刻度" onClick={() => zoom(.625)}><ZoomIn size={18} /></button>
            </div>
          </div>

          <RiverPlot from={from} to={to} year={year} selected={active ? entryKey(active) : ''} nodes={nodes} people={people}
            overlap={overlap} onPick={pick} onSeek={value => { setPlaying(false); seek(value) }}
            onPan={years => {
              if (years) {
                setPlaying(false)
                setCenter(value => clamp(value + years, minIndex + span / 2, maxIndex - span / 2))
              }
            }}
            onPoet={onPoet} />

          <div className="river-scrub">
            <span>{displayYear(indexYear(from))}</span>
            <input type="range" min={from} max={to} value={clamp(yearIndex(year), from, to)}
              aria-label="选择历史年份" aria-valuetext={displayYear(year) + ' 年'}
              onChange={e => { setPlaying(false); seek(indexYear(Number(e.target.value))) }} />
            <span>{displayYear(indexYear(to))}</span>
          </div>
          <div className="river-legend"><span><Diamond size={13} />史事</span><span><BookOpen size={13} />诗作</span><span><i className="river-dash" />推定、约年或异说</span>
            {overlappingText && <span className="river-overlap-legend"><i className="river-shared" />共同在世 <strong>{overlappingText}</strong></span>}
          </div>
        </section>

        <section className="river-compare" aria-labelledby="river-compare-title">
          <div className="river-section-head"><h2 id="river-compare-title">人物对照</h2>
            <label className="river-add"><Plus size={15} />
              <select aria-label="添加对比诗人" value="" disabled={ids.length >= 6} onChange={e => addPerson(e.target.value)}>
                <option value="">{ids.length >= 6 ? '已选 6 人' : '添加诗人'}</option>
                {knownLifespans.filter(p => !ids.includes(p.id)).map(p => <option key={p.id} value={p.id}>{p.name} · {p.dynasty}</option>)}
              </select><ChevronDown size={14} />
            </label>
          </div>
          <div className="river-people">{people.map((p, index) => <button key={p.id} title={'移除' + p.name} onClick={() => setIds(ids.filter(id => id !== p.id))}>
            <i style={{ backgroundColor: trackColors[index] }} />{p.name} <span aria-hidden="true">×</span>
          </button>)}</div>
          <p>{overlappingText ? '年龄按年份估算。人物轨迹如有生年异说，用虚线显示。' :
            people.length < 2 ? '选择两位以上诗人，比较生卒与共同在世的时间。' :
            lifetimeKnown ? '所选人物没有共同在世的年份。' : '所选人物生卒有缺载，暂无法确定共同在世时段。'}</p>
        </section>

        <section className="river-records" aria-labelledby="river-records-title">
          <div className="river-section-head"><h2 id="river-records-title">这段时间的史事</h2>{list.length > 4 &&
            <button className="river-text-button" onClick={() => setListExpanded(!listExpanded)}>{listExpanded ? '收起列表' : '查看全部 ' + list.length + ' 条'}</button>}</div>
          {displayed.length ? <div className="river-record-grid">{displayed.map(e => <button key={entryKey(e)}
            aria-pressed={active ? entryKey(active) === entryKey(e) : false} onClick={() => pick(e)}>
            <span>{entryDate(e)}</span><b>{entryTitle(e)}</b></button>)}</div> :
            <p className="river-muted">这段时间暂无史事记录。可以缩小刻度，或跳到上一条、下一条记录。</p>}
        </section>
      </div>

      <aside className="river-evidence" aria-label="所选年份详情">
        <div className="river-evidence-head"><Clock3 size={16} /><span>此年档案</span><b>{displayYear(year)} 年</b></div>
        <section className="river-story">
          <span className="river-story-type">{event ? '历史纪事' : work ? '诗作系年' : '年代背景'}{event?.approx ? ' · 约年' : ''}</span>
          <h2>{active ? entryTitle(active) : era.name}</h2>
          {event?.places.length ? <div className="river-place-links">{event.places.map(place =>
            <button key={place} disabled={!onPlace} onClick={() => {setPlaying(false);onPlace?.(place,event.people[0],event.id)}}><MapPin size={13} />{place}</button>)}</div> : null}
          <p>{event?.story ?? work?.background ?? era.note}</p>
          {work && <p className="river-dating">{datingLabel(work.dating)}{work.dating.kind !== 'year' && '。' + work.dating.note}</p>}
          {!active && <p className="river-muted">本站暂无 {displayYear(year)} 年的可对照记录。</p>}
        </section>
        {narrative && <section className="river-evidence-section river-narrative"><h3>历史脉络</h3><p>{narrative.title}</p>
          {narrative.adjacent.map(id => { const next = eventsById.get(id)!; return <button className="river-detail-row" key={id} onClick={() => followStory(id)}>
            <Clock3 size={15}/><span>{next.title}<small>{next.approx?'约 ':''}{displayYear(next.year)} 年</small></span><ChevronRight size={15}/>
          </button> })}
        </section>}
        {active && <section className="river-citation"><h3>资料依据</h3><p>{event?.source ?? work?.dating.source}</p>
          {(event?.sourceUrl || work?.dating.url) && <a href={event?.sourceUrl ?? work?.dating.url} target="_blank" rel="noreferrer">查阅资料 <ArrowUpRight size={13} /></a>}
        </section>}
        {matching.length > 1 && <section className="river-evidence-section"><h3>同一年的其他记录</h3>
          {matching.filter(e => e !== active).map(e => <button className="river-detail-row" key={entryKey(e)} onClick={() => pick(e)}>
            {e.kind === 'event' ? <Diamond size={15} /> : <BookOpen size={15} />}<span>{entryTitle(e)}</span><ChevronRight size={15} />
          </button>)}</section>}
        {(work || !!relatedWorks.length) && <section className="river-evidence-section"><h3>{work ? '阅读作品' : '相关作品'}</h3>
          {(work ? [work] : relatedWorks).map(p => <button className="river-detail-row" key={p.id} onClick={() => {
            setPlaying(false)
            onPoem(p.id)
          }}><BookOpen size={15}/><span>《{p.title}》</span><ChevronRight size={15}/></button>)}</section>}
        {!!relatedPeople.length && <section className="river-evidence-section"><h3>相关人物</h3><div className="river-personages">
          {relatedPeople.map(id => <button key={id} title={id+'的生平'} onClick={() => {setPlaying(false);onPoet(id)}}>{id}<small>{personAt(poets.find(p => p.id === id)!, year)}</small></button>)}
        </div></section>}
        {!!connections.length && <section className="river-evidence-section"><h3>交往记录</h3>
          {connections.map(r => <button className="river-detail-row" key={r.id} onClick={() => { setPlaying(false); onRelation?.(r.id) }} disabled={!onRelation}>
            <GitFork size={15}/><span>{r.from}与{r.to}<small>{r.yearLabel.includes('前后') ? '约年' : r.type}</small></span><ChevronRight size={15}/>
          </button>)}</section>}
        {!active && next !== undefined && <button className="river-empty-next" onClick={() => seek(next)}>
          查看下一条记录 <span>{displayYear(next)} 年</span><ChevronRight size={15} />
        </button>}
      </aside>
    </div>
  </section>
}

function entryYearsLabel(eventId: string) {
  const event = historyEvents.find(event => event.id === eventId)!
  return displayYear(event.year) + ' 年'
}
