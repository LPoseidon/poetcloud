import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { BookOpen, Diamond } from 'lucide-react'
import { displayYear, dynasties, type Poet } from './history'
import { clamp, entryEnd, entryKey, entryTitle, indexYear, personAt, yearIndex, type ChronologyEntry } from './chronology'

export const trackColors = ['#825538', '#3f6f69', '#505e95', '#765180', '#4e692e', '#9b544d']
const position = (left: number) => ({ left: left + '%' })
const area = (left: number, right: number) => ({ ...position(left), width: Math.max(.25, right - left) + '%' })

type RiverPlotProps = {
  from: number
  to: number
  year: number
  selected: string
  nodes: ChronologyEntry[]
  people: Poet[]
  overlap: [number, number] | null
  onPick: (entry: ChronologyEntry) => void
  onSeek: (year: number) => void
  onPan: (years: number) => void
  onPoet: (id: string) => void
}

export default function RiverPlot({ from, to, year, selected, nodes, people, overlap, onPick, onSeek, onPan, onPoet }: RiverPlotProps) {
  const plot = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; moved: number; width: number } | null>(null)
  const span = to - from
  const raw = (y: number) => (yearIndex(y) - from) / span * 100
  const within = (y: number) => clamp(raw(y), 0, 100)
  const steps = [5, 10, 20, 25, 50, 100, 200, 500, 1000]
  const step = steps.find(s => span / s <= 6) ?? 1000
  const ticks: number[] = []
  for (let y = Math.ceil(indexYear(from) / step) * step; yearIndex(y || 1) <= to; y += step) {
    if (y !== 0 && raw(y) >= 1 && raw(y) <= 99) ticks.push(y)
  }
  const sections = dynasties.filter(e => yearIndex(e.end) >= from && yearIndex(e.start) <= to)
  const currentVisible = raw(year) >= 0 && raw(year) <= 100

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button')) return
    drag.current = { x: event.clientX, moved: 0, width: plot.current!.clientWidth }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !event.isPrimary) return
    const offset = drag.current.x - event.clientX
    if (Math.abs(offset) < 5 && drag.current.moved === 0) return
    const years = Math.round(offset / drag.current.width * span)
    onPan(years - drag.current.moved)
    drag.current.moved = years
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current
    if (!gesture || !event.isPrimary) return
    drag.current = null
    if (Math.abs(gesture.x - event.clientX) > 5 || gesture.moved) return
    const anchor = (event.clientX - plot.current!.getBoundingClientRect().left) / (gesture.width || 1)
    onSeek(indexYear(clamp(Math.round(from + span * anchor), from, to)))
  }

  function markers(kind: ChronologyEntry['kind']) {
    const row = nodes.filter(e => e.kind === kind)
    const levels = [-Infinity, -Infinity, -Infinity]
    return row.map(node => {
      const left = within(node.year)
      const right = within(entryEnd(node))
      const range = node.kind === 'poem' && node.end !== undefined
      const isUncertain = node.kind === 'event' ? node.event.approx : node.work.dating.kind !== 'year'
      const level = levels.findIndex(x => left - x >= 4.5)
      const lane = level < 0 ? levels.indexOf(Math.min(...levels)) : level
      levels[lane] = left
      const key = entryKey(node)
      const label = displayYear(node.year) + '年 ' + entryTitle(node)
      return <button
        type="button" key={key} aria-label={label} title={label}
        aria-pressed={selected === key}
        style={{ ...position(range ? (left + right) / 2 : left), '--lane': lane } as CSSProperties}
        className={'river-marker ' + kind + (isUncertain ? ' uncertain' : '')}
        onClick={() => onPick(node)}
      >
        {kind === 'event' ? <Diamond size={14} /> : <BookOpen size={14} />}
      </button>
    })
  }

  return <div className="river-chart" aria-label="诗史对照图">
    <div className="river-axis-label">公元纪年</div>
    <div className="river-axis">
      {sections.map(e => <div key={e.name} className="river-era-band" style={{ ...area(within(e.start), within(e.end)), '--tint': e.color } as CSSProperties}>
        {within(e.end) - within(e.start) > 12 && e.name}
      </div>)}
      {ticks.map(t => <span className="river-tick" key={t} style={position(raw(t))}>{displayYear(t)}</span>)}
    </div>
    <div className="river-labels">
      <div className="river-label river-events"><Diamond size={15} />史事</div>
      <div className="river-label river-poems"><BookOpen size={15} />诗作</div>
      {people.map((p, index) => <button key={p.id} className="river-person-label" onClick={() => onPoet(p.id)} title="打开诗人档案">
        <i style={{ backgroundColor: trackColors[index] }} /><b>{p.name}</b><small>{personAt(p, year)}</small>
      </button>)}
    </div>
    <div className="river-plot" ref={plot} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { drag.current = null }}>
      {ticks.map(t => <i className="river-gridline" key={t} style={position(raw(t))} />)}
      {overlap && yearIndex(overlap[1]) >= from && yearIndex(overlap[0]) <= to &&
        <div className="river-overlap" style={area(within(overlap[0]), within(overlap[1]))} title="所选人物共同在世的时段" />}
      {currentVisible && <div className="river-cursor" style={position(raw(year))} aria-hidden="true" />}
      <div className="river-lane river-events">{markers('event')}</div>
      <div className="river-lane river-poems">
        {nodes.filter(e => e.kind === 'poem' && e.end !== undefined).map(e =>
          <i key={entryKey(e)} className="river-work-range" style={area(within(e.year), within(entryEnd(e)))} />
        )}
        {markers('poem')}
      </div>
      {people.map((p, index) => {
        const start = p.born ?? p.died!
        const end = p.died ?? p.born!
        const inView = yearIndex(end) >= from && yearIndex(start) <= to
        const incomplete = p.born === null || p.died === null
        const alive = !incomplete && start <= year && year <= end
        const style = { '--tint': trackColors[index] } as CSSProperties
        return <div className="river-person-lane" key={p.id} style={style}>
          {inView && <div className={'river-life' + (alive ? ' alive' : '') + (p.confidence !== '通行纪年' ? ' approximate' : '')}
            title={p.name + ' · ' + p.confidence}
            style={area(within(start), within(end))}>
            {p.born !== null && raw(start) >= 0 && <i className="river-life-start"><span>{displayYear(start)}</span></i>}
            {p.died !== null && raw(end) <= 100 && <i className="river-life-end"><span>{displayYear(end)}</span></i>}
          </div>}
          {alive && currentVisible && <i className="river-alive-point" style={position(raw(year))} />}
        </div>
      })}
    </div>
  </div>
}
