import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronRight, ExternalLink, Navigation, Search, TrendingDown, TrendingUp, X } from 'lucide-react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { tours } from '../../config/tours'
import { useSceneContext } from '../../context/SceneContext'
import { useGuide } from '../../store/guideStore'
import { useUiStore } from '../../store/uiStore'
import { byId, groups, guidePlaces, matches } from '../guideData'
import { PlacePlan } from '../map/CampusVectorMap'
import './explore.css'

function ElevationChart({ tourIndex }: { tourIndex: number }) {
  const { samples, ascent, descent } = tours[tourIndex]
  const heights = samples.map((p) => p[1])
  const lo = Math.min(...heights)
  const diff = Math.max(0.5, Math.max(...heights) - lo)
  const points = heights
    .map((h, i) => [
      ((i * 296) / Math.max(1, heights.length - 1) + 2).toFixed(1),
      (56 - ((h - lo) / diff) * 48).toFixed(1),
    ].join(','))
    .join(' ')

  return (
    <div className="py-4">
      <div className="mb-2 flex items-center justify-between text-[11px] text-white/55">
        <span>路线高程</span>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <span className="flex items-center gap-1 text-white/80">
            <TrendingUp size={12.5} />+{ascent.toFixed(1)}m
          </span>
          <span className="flex items-center gap-1 text-white/80">
            <TrendingDown size={12.5} />-{descent.toFixed(1)}m
          </span>
        </div>
      </div>
      <svg viewBox="0 0 300 62" className="h-16 w-full" role="img" aria-label="路线海拔起伏图">
        <defs>
          <linearGradient id="elev-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.34" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`2,62 ${points} 298,62`} fill="url(#elev-fill)" />
        <polyline
          points={points}
          fill="none"
          stroke="white"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

export function ExploreTab() {
  const { mode, selectedItem, selectLandmark } = useSceneContext()
  const { tour, setTour } = useGuide()
  const closeMenu = useUiStore(s => s.closeMenu)
  const [routes, setRoutes] = useState(false)
  const [group, setGroup] = useState(() => groups.find(g => g.ids.includes(selectedItem?.id ?? '')) ?? groups[0])
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState(selectedItem?.id)
  const [preview, setPreview] = useState(tour ?? 0)
  const route = tours[preview]
  const ids = query.trim() ? guidePlaces.filter(p => matches(p, query)).map(p => p.id) : group.ids
  const place = byId.get(chosen && ids.includes(chosen) ? chosen : ids[0])

  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = list.current
    const row = el?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!row || !el) return
    const offset = row.getBoundingClientRect().top - el.getBoundingClientRect().top
    if (offset < 0 || offset + row.offsetHeight > el.clientHeight) {
      el.scrollTop += offset - (el.clientHeight - row.offsetHeight) / 2
    }
  }, [routes, preview, group, query, place])

  function go(id: string, onRoute = false) {
    const next = byId.get(id)
    if (!next) return
    if (onRoute) setTour(preview)
    selectLandmark(next, true)
    closeMenu()
  }

  return (
    <div className="directory apple-scroll">
      <div className="directory-head">
        <button aria-pressed={!routes} onClick={() => setRoutes(false)}>校园地标</button>
        <button aria-pressed={routes} onClick={() => setRoutes(true)}>步行路线 ({tours.length})</button>
        {!routes && <label>
          <Search size={16} />
          <input value={query} type="text" onChange={e => setQuery(e.target.value)}
            aria-label="搜索校园地标" placeholder="搜索地标、学院或楼号" />
          {query && <button aria-label="清除搜索" onClick={() => setQuery('')}><X size={15} /></button>}
        </label>}
      </div>

      {!routes ? (
        <div className="directory-layout" key="places">
          <div className="directory-index">
            <div className="zones apple-scroll">
              {groups.map(g => <button key={g.title} aria-pressed={!query.trim() && group === g}
                onClick={() => { setGroup(g); setQuery('') }}>{g.title}</button>)}
            </div>
            <div ref={list} className="index-rows apple-scroll" key={group.title + query}>
              {ids.map(id => {
                const item = byId.get(id)
                return item && <button key={id} aria-pressed={place?.id === id} onClick={() => setChosen(id)}>
                  {item.name}
                  <small>{item.subtitle}</small>
                  <ChevronRight size={15} />
                </button>
              })}
              {!ids.length && <p role="status">未找到匹配的地点</p>}
            </div>
          </div>
          {place && <section className="directory-detail apple-scroll">
            <PlacePlan position={place.position} />
            <div key={place.id} className="place-copy">
              <h2>{place.name}</h2>
              <small>{place.subtitle}</small>
              <p>{place.description}</p>
              <div className="directory-actions">
                <button onClick={() => go(place.id)}>
                  <Navigation size={15} />{mode === 'first-person' ? '前往此处' : '飞往此处'}
                </button>
                <a href={place.vrUrl ?? VR_TOUR_URL} target="_blank" rel="noreferrer">720° 实景<ExternalLink size={14} /></a>
              </div>
            </div>
          </section>}
        </div>
      ) : (
        <div className="directory-layout" key="routes">
          <div ref={list} className="index-rows apple-scroll">
            {tours.map((r,i) => <button key={r.name} aria-pressed={preview === i} onClick={() => setPreview(i)}>
              {r.name}
              <small>{tour === i ? '导览中 · ' : ''}{Math.round(r.distance)} m</small>
              <ChevronRight size={15} />
            </button>)}
          </div>
          <section className="directory-detail apple-scroll" key={preview}>
            <h2>{route.name}</h2>
            <small>全程约 {Math.round(route.distance)} 米 · {route.stops.length} 个站点</small>
            <ElevationChart tourIndex={preview} />
            <div className="directory-actions">
              <button onClick={() => go(route.stops[0], true)}><Navigation size={15} />从起点开始导览</button>
              {tour !== null && <button onClick={() => setTour(null)}>结束当前路线</button>}
            </div>
            <ol>{route.stops.map((id, i) => <li key={id + i}>
              <button onClick={() => go(id, true)}><small>{i + 1}</small>{byId.get(id)?.name}<ChevronRight size={14} /></button>
            </li>)}</ol>
          </section>
        </div>
      )}
    </div>
  )
}
