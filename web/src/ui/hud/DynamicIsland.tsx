import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Check, Compass, EyeOff, Footprints, Globe2, Map, MapPin, Menu, Navigation, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { local } from '../../config/planScale'
import { tours } from '../../config/tours'
import { useSceneContext } from '../../context/SceneContext'
import { useGuide } from '../../store/guideStore'
import { useTelemetryStore } from '../../store/telemetryStore'
import { useUiStore } from '../../store/uiStore'
import { byId, groups } from '../guideData'
import './island.css'

const places = groups.flatMap(group => group.ids.map(id => ({ place: byId.get(id), area: group.title })))

function useArea() {
  return useTelemetryStore(({ x, z }) => {
    const px = local(x), pz = local(z)
    let best = 95 ** 2, name = '湖北恩施学院'
    for (const { place, area } of places) {
      if (!place) continue
      const d = (px - place.position[0]) ** 2 + (pz - place.position[2]) ** 2
      if (d < best) { best = d; name = area }
    }
    return name
  })
}

const spring = { type: 'spring' as const, stiffness: 430, damping: 35, mass: 0.85 }

export function DynamicIsland() {
  const { mode, setMode, selectedItem: place, clearSelected, selectLandmark } = useSceneContext()
  const { tour, setTour } = useGuide()
  const { openMenu, toggleSpotlight, togglePureMode, toast } = useUiStore()
  const area = useArea()
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState(Boolean(place))
  const root = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const route = tour === null ? null : tours[tour]
  const step = route && place ? route.stops.indexOf(place.id) : -1
  const label = toast?.title ?? place?.name ?? route?.name ?? area
  const camera = mode === 'god' ? '鸟瞰' : '步行'
  const subtitle = toast?.subtitle ?? (route ? route.name : place?.subtitle) ?? area
  const open = expanded || Boolean(toast) || notice

  useEffect(() => {
    if (!place && !route) { setNotice(false); return }
    setNotice(true)
    const timer = window.setTimeout(() => setNotice(false), 2900)
    return () => window.clearTimeout(timer)
  }, [place, route])

  useEffect(() => {
    if (!expanded) return
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setExpanded(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !useUiStore.getState().spotlightOpen) {
        event.preventDefault()
        setExpanded(false)
      }
    }
    window.addEventListener('keydown', escape, true)
    document.addEventListener('pointerdown', dismiss)
    return () => {
      window.removeEventListener('keydown', escape, true)
      document.removeEventListener('pointerdown', dismiss)
    }
  }, [expanded])

  function stopAt(index: number) {
    const stop = route && byId.get(route.stops[index])
    if (stop) selectLandmark(stop, true)
  }

  return (
    <div className="island-anchor">
      <motion.div layout ref={root} className="island" data-open={open} data-detail={expanded}
        initial={reduced ? false : { opacity: 0, scale: 0.88, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : spring}
        style={{ borderRadius: expanded ? 26 : open ? 30 : 20 }}>
        <button type="button" className="island-summary" aria-expanded={expanded}
          onClick={() => { setExpanded(!expanded); setNotice(false) }}>
          <motion.div layout="position" className="island-art">
            {toast ? <Check size={16} /> : place ? <MapPin size={16} /> : route ? <Footprints size={16} /> : <Navigation size={15} fill="currentColor" />}
          </motion.div>
          <motion.div layout="position" className="island-title" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={label} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .2 }}>
                <strong>{label}</strong>
                {open && subtitle !== label && <small>{subtitle}</small>}
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <motion.div layout="position" className="island-mode">
            {expanded ? <X size={15} /> : step >= 0 && route ? (step + 1) + ' / ' + route.stops.length : camera}
          </motion.div>
        </button>
        {expanded && (
          <motion.div className="island-content" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : .22, delay: reduced ? 0 : .08 }}>
            {place && <p>{place.description}</p>}
            {route && <div className="island-actions">
              <button disabled={step <= 0} onClick={() => stopAt(step - 1)} aria-label="上一站"><ChevronLeft /></button>
              <span>{step < 0 ? '返回路线' : (step + 1) + ' / ' + route.stops.length}</span>
              <button disabled={step === route.stops.length - 1} onClick={() => stopAt(step + 1)} aria-label="下一站"><ChevronRight /></button>
              <button onClick={() => setTour(null)}>结束路线</button>
            </div>}
            {place && <div className="island-actions">
              <button onClick={() => { selectLandmark(place, true); setExpanded(false) }}><Navigation />前往</button>
              <a href={place.vrUrl ?? VR_TOUR_URL} target="_blank" rel="noreferrer"><Globe2 />实景</a>
              <button onClick={() => { clearSelected(); setExpanded(false) }}>取消选中</button>
            </div>}
            <div className="island-actions">
              <button onClick={() => { setMode(mode === 'god' ? 'first-person' : 'god'); setExpanded(false) }}>
                {mode === 'god' ? <Footprints /> : <Compass />}{mode === 'god' ? '步行' : '鸟瞰'}
              </button>
              <button onClick={() => openMenu('map')}><Map />地图</button>
              <button onClick={togglePureMode}><EyeOff />纯净</button>
            </div>
          </motion.div>
        )}
      </motion.div>
      <div className="hud-quick">
        <button onClick={toggleSpotlight} aria-label="搜索地标"><Search /></button>
        <button onClick={() => openMenu()} aria-label="打开菜单"><Menu /></button>
      </div>
    </div>
  )
}
