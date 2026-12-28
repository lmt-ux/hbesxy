import { useState } from 'react'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  MapPinned,
  Route,
  Search,
  TrendingUp,
  TrendingDown,
  X,
} from 'lucide-react'
import { useSceneContext } from '../context/SceneContext'
import { byId, groups, landmarks, matches } from './guideData'
import { tours } from '../config/tours'
import { useGuide } from '../store/guideStore'
import './guide.css'

function RouteProfile({ index }: { index: number }) {
  const { samples, ascent, descent } = tours[index]
  const heights = samples.map((p) => p[1]),
    lo = Math.min(...heights),
    diff = Math.max(0.5, Math.max(...heights) - lo)
  const line = heights
    .map((h, i) =>
      [((i * 198) / (heights.length - 1) + 1).toFixed(1), (33 - ((h - lo) / diff) * 29).toFixed(1)].join(','),
    )
    .join(' ')
  return (
    <div className="route-profile">
      <svg viewBox="0 0 200 38" width="100%" role="img" aria-label="路线相对高度变化">
        <polygon points={'1,38 ' + line + ' 199,38'} fill="#69cead" opacity=".17" />
        <polyline points={line} fill="none" stroke="#86ead2" strokeWidth="1.55" strokeLinejoin="round" />
      </svg>
      <div>
        <TrendingUp size={14} />
        上升 {ascent.toFixed(1)} m <TrendingDown size={14} />
        下降 {descent.toFixed(1)} m
      </div>
    </div>
  )
}
export function LandmarkSidebar() {
  const [open, setOpen] = useState(() => window.innerWidth > 960)
  const [query, setQuery] = useState('')
  const { tour, setTour } = useGuide()
  const [tab, setTab] = useState<'list' | 'walk'>('list')
  const { selectedItem, selectLandmark, overview, mode } = useSceneContext()
  const entries = groups
    .map((g) => ({ ...g, ids: g.ids.filter((id) => matches(byId.get(id)!, query)) }))
    .filter((g) => g.ids.length)
  function select(id: string) {
    selectLandmark(byId.get(id)!, true)
    if (mode === 'first-person' || window.innerWidth < 960) setOpen(false)
  }
  function row(id: string, i: number) {
    const p = byId.get(id)!
    return (
      <button
        key={id}
        className={'landmark-item ' + (selectedItem?.id === id ? 'selected' : '')}
        aria-current={selectedItem?.id === id ? 'location' : undefined}
        onClick={() => select(id)}
      >
        <span className="place-no">{String(i + 1).padStart(2, '0')}</span>
        <span>{p.name}</span>
      </button>
    )
  }
  return (
    <aside className="hud-top-left" aria-label="校园导览">
      <div className="glass-card brand-card">
        <div>
          <div className="brand-title">湖北恩施学院 · 3D 校园</div>
          <div className="brand-sub">
            {landmarks.length} 个地标　{tours.length} 条步行路线
          </div>
        </div>
        <button
          className="icon-btn"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          title={open ? '收起导览' : '展开导览'}
        >
          {open ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>
      {open && (
        <div className="glass-card landmark-list">
          <div className="guide-bar">
            <button aria-pressed={tab === 'list'} onClick={() => setTab('list')}>
              <MapPinned size={15} />
              地标
            </button>
            <button aria-pressed={tab === 'walk'} onClick={() => setTab('walk')}>
              <Route size={15} />
              路线
            </button>
            <button
              title="全校鸟瞰"
              onClick={() => {
                overview()
                if (window.innerWidth < 960) setOpen(false)
              }}
            >
              <LocateFixed size={15} />
            </button>
          </div>
          {tab === 'list' && (
            <label className="guide-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索地标或楼号"
                aria-label="搜索地标或楼号"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setQuery('')
                  if (e.key === 'Enter' && entries.length) select(entries[0].ids[0])
                }}
              />
              {query && (
                <button title="清空搜索" onClick={() => setQuery('')}>
                  <X size={14} />
                </button>
              )}
            </label>
          )}
          {tour !== null && (
            <button className="end-route" onClick={() => setTour(null)}>
              <span>清除路线 · {Math.round(tours[tour].distance)} m</span>
              <X size={14} />
            </button>
          )}
          <div className="landmark-scroll" key={tab + query}>
            {tab === 'list' ? (
              <>
                {!entries.length && <p className="empty-search">未找到匹配地点</p>}
                {entries.map((g) => (
                  <section key={g.title}>
                    <h3 className="section-label">{g.title}</h3>
                    {g.ids.map(row)}
                  </section>
                ))}
              </>
            ) : (
              tours.map((r, i) => (
                <section key={r.name} className={'tour-choice ' + (i === tour ? 'chosen' : '')}>
                  <button
                    className="route-button"
                    aria-expanded={i === tour}
                    onClick={() => {
                      if (tour === i) {
                        setTour(null)
                        return
                      }
                      setTour(i)
                      selectLandmark(byId.get(r.stops[0])!, true)
                    }}
                  >
                    <span>{r.name}</span>
                    <small>
                      <BookOpen size={12} />
                      {r.stops.length} 站　约 {Math.round(r.distance)} m
                    </small>
                  </button>
                  {tour === i && (
                    <>
                      <RouteProfile index={i} />
                      {r.stops.map(row)}
                    </>
                  )}
                </section>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
