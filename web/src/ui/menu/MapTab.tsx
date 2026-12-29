import { useMemo, useRef, useState } from 'react'
import {
  Box,
  ExternalLink,
  Layers,
  List,
  LocateFixed,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { local, metresPerUnit } from '../../config/planScale'
import { useSceneContext } from '../../context/SceneContext'
import type { SelectedLandmark } from '../../domain/campus'
import { useGuide } from '../../store/guideStore'
import { useTelemetryStore } from '../../store/telemetryStore'
import { useUiStore } from '../../store/uiStore'
import { cn } from '../cn'
import { groups, guidePlaces, matches } from '../guideData'
import { CampusVectorMap } from '../map/CampusVectorMap'

/**
 * GTA VI Interactive Fullscreen Vector Map Tab.
 * Supports 2D / 2.5D perspective tilt toggle, smooth pan & zoom, category legend
 * with live straight-line distance readouts, and instant click-to-teleport.
 */
export function MapTab() {
  const { mode, selectedItem, selectLandmark, overview } = useSceneContext()
  const { tour, setTour } = useGuide()
  const closeMenu = useUiStore((s) => s.closeMenu)

  const playerX = useTelemetryStore((s) => local(s.x))
  const playerZ = useTelemetryStore((s) => local(s.z))

  const [category, setCategory] = useState<string>('全部')
  const [query, setQuery] = useState('')
  const [hovered, setHovered] = useState<SelectedLandmark | null>(null)
  const [picked, setPicked] = useState<SelectedLandmark | null>(selectedItem)
  const [drawer, setDrawer] = useState(false)
  const [isTilt, setIsTilt] = useState(false)

  // Pan & zoom state for interactive map viewport
  const [zoom, setZoom] = useState(0.96)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const moved = useRef(false)
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  })

  const filteredLandmarks = useMemo(() => {
    const allowed =
      category === '全部'
        ? null
        : new Set(groups.find((g) => g.title === category)?.ids ?? [])
    return guidePlaces.filter((item) => {
      if (allowed && !allowed.has(item.id)) return false
      if (query.trim() && !matches(item, query)) return false
      return true
    })
  }, [category, query])

  const visibleIds = useMemo(
    () => new Set(filteredLandmarks.map((l) => l.id)),
    [filteredLandmarks],
  )

  const focusCard = picked && visibleIds.has(picked.id) ? picked : hovered
  function pick(item: SelectedLandmark) {
    setPicked(item)
    setDrawer(false)
    setHovered(null)
  }

  function distanceMetres(item: SelectedLandmark) {
    return Math.round(
      Math.hypot(item.position[0] - playerX, item.position[2] - playerZ) * metresPerUnit,
    )
  }

  function handleTeleport(item: SelectedLandmark) {
    selectLandmark(item, true)
    closeMenu()
  }

  function handleWheel(e: React.WheelEvent) {
    setZoom((z) => Math.min(2.6, Math.max(0.8, Number((z - e.deltaY * 0.0012).toFixed(3)))))
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return
    moved.current = false
    dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current.active) return
    if (!moved.current && Math.hypot(e.clientX - dragRef.current.sx, e.clientY - dragRef.current.sy) < 5) return
    if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId)
    moved.current = true
    const scale = Math.min(e.currentTarget.clientWidth / 747, e.currentTarget.clientHeight / 560) * zoom
    setPan({
      x: Math.max(-380, Math.min(380, dragRef.current.ox - (e.clientX - dragRef.current.sx) / scale)),
      y: Math.max(-355, Math.min(305, dragRef.current.oy - (e.clientY - dragRef.current.sy) / scale)),
    })
  }

  function onPointerUp() {
    dragRef.current.active = false
  }

  return (
    <div className="map-stage" data-open={drawer}>
      <button className="map-toggle liquid-glass-pill" onClick={() => setDrawer(!drawer)}>
        {drawer ? <X size={16} /> : <List size={16} />} 地标
      </button>
      {/* Left GTA VI Legend & Filter Drawer */}
      <aside className="liquid-glass map-index flex min-h-0 flex-col p-4">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-[16px] font-bold text-white">校园地标</h2>
            <p className="text-[11px] text-white/45">选择地标查看详情，双击前往</p>
          </div>
          <span className="rounded-sm bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 tabular-nums">
            {filteredLandmarks.length}
          </span>
        </div>

        {/* Search input */}
        <label className="mt-3 flex items-center gap-2 rounded-sm border border-white/12 bg-white/[0.05] px-3 py-2 text-[12.5px] focus-within:border-white/30">
          <Search size={14} className="shrink-0 text-white/45" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索地标或公寓楼号..."
            className="w-full bg-transparent text-white outline-none placeholder:text-white/40"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-white/50 hover:text-white">
              <X size={13} />
            </button>
          )}
        </label>

        {/* Category filter chips */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {['全部', ...groups.map((g) => g.title)].map((title) => {
            const active = category === title
            return (
              <button
                key={title}
                type="button"
                onClick={() => { setCategory(title); setPicked(null); setHovered(null) }}
                className={cn(
                  'rounded-sm px-2.5 py-1 text-[11px] font-medium transition',
                  active
                    ? 'bg-white text-[#081018] font-semibold'
                    : 'bg-white/[0.06] text-white/70 hover:bg-white/12 hover:text-white',
                )}
              >
                {title}
              </button>
            )
          })}
        </div>

        {/* Landmark items with live distance */}
        <div className="apple-scroll mt-3 flex-1 space-y-1 overflow-y-auto pr-1">
          {filteredLandmarks.map((item) => {
            const idx = guidePlaces.findIndex((l) => l.id === item.id) + 1
            const isSelected = picked?.id === item.id
            const dist = distanceMetres(item)
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setHovered(item)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  pick(item)
                  setPan({ x: item.position[0] - 301.5, y: item.position[2] - 19 })
                  setZoom(1.85)
                }}
                onDoubleClick={() => handleTeleport(item)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left transition',
                  isSelected
                    ? 'bg-white/15 ring-1 ring-white/60'
                    : 'hover:bg-white/[0.07]',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-[10.5px] font-bold tabular-nums',
                    isSelected
                      ? 'bg-white text-[#081018]'
                      : 'bg-white/10 text-white/75',
                  )}
                >
                  {String(idx).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold text-white">{item.name}</div>
                  <div className="truncate text-[10.5px] text-white/45">{item.subtitle}</div>
                </div>
                <span className="shrink-0 font-mono text-[10.5px] text-white/45 tabular-nums">
                  {dist}m
                </span>
              </button>
            )
          })}
          {!filteredLandmarks.length && (
            <div className="py-10 text-center text-[12.5px] text-white/45">未找到匹配地标</div>
          )}
        </div>
      </aside>

      {/* Right Fullscreen Interactive Map Stage */}
      <section className="map-canvas relative flex min-h-0 flex-col overflow-hidden">
        {/* Top Floating Map Controls */}
        <div className="map-buttons pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto liquid-glass-pill flex items-center gap-1 rounded-sm p-1 text-[11.5px]">
            <button
              type="button"
              onClick={() => setIsTilt(false)}
              className={cn(
                'flex items-center gap-1.5 rounded-sm px-3 py-1 font-semibold transition',
                !isTilt ? 'bg-white text-[#081018]' : 'text-white/70 hover:text-white',
              )}
            >
              <Layers size={12.5} />
              <span>平面</span>
            </button>
            <button
              type="button"
              onClick={() => setIsTilt(true)}
              className={cn(
                'flex items-center gap-1.5 rounded-sm px-3 py-1 font-semibold transition',
                isTilt ? 'bg-white text-[#081018]' : 'text-white/70 hover:text-white',
              )}
            >
              <Box size={12.5} />
              <span>透视</span>
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {tour !== null && (
              <button
                type="button"
                onClick={() => setTour(null)}
                className="liquid-glass-pill flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[11.5px] font-medium text-white/85 hover:bg-white/15"
              >
                <span>清除导览路线</span>
                <X size={12.5} />
              </button>
            )}

            <button
              type="button"
              title="全校鸟瞰"
              onClick={() => {
                overview()
                closeMenu()
              }}
              className="liquid-glass-pill flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[11.5px] font-medium text-white/85 hover:bg-white/15"
            >
              <LocateFixed size={13} className="text-white/85" />
              <span>全校鸟瞰</span>
            </button>

            <div className="liquid-glass-pill flex items-center gap-0.5 rounded-sm p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(2))))}
                className="flex h-7 w-7 items-center justify-center rounded-sm text-white/80 hover:bg-white/15 hover:text-white"
                title="缩小"
              >
                <Minus size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsTilt(false)
                  setZoom(0.96)
                  setPan({ x: 0, y: 0 })
                }}
                className="flex h-7 w-7 items-center justify-center rounded-sm text-white/80 hover:bg-white/15 hover:text-white"
                title="复位视图"
              >
                <RotateCcw size={12} />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
                className="flex h-7 w-7 items-center justify-center rounded-sm text-white/80 hover:bg-white/15 hover:text-white"
                title="放大"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Pan/Zoom/Tilt Canvas */}
        <div
          onWheel={handleWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={e => { if (moved.current) e.stopPropagation() }}
          className="map-viewport relative flex flex-1 cursor-grab items-center justify-center touch-none overflow-hidden active:cursor-grabbing"
          style={{ perspective: isTilt ? '1200px' : undefined }}
        >
          <div
            className="h-full w-full"
            style={{
              transform: isTilt ? 'rotateX(34deg) rotateZ(-6deg)' : undefined,
            }}
          >
            <CampusVectorMap
              mode="full"
              pan={pan}
              zoom={zoom}
              showResidences={category === '学生公寓' || Boolean(query.trim()) || zoom > 1.35}
              tourIndex={tour}
              selectedId={picked?.id ?? null}
              hoveredId={hovered?.id ?? null}
              visibleLandmarkIds={visibleIds}
              onPickLandmark={pick}
              onHoverLandmark={setHovered}
              className="h-full w-full"
            />
          </div>
        </div>

        <div className="relative z-30 shrink-0 px-3 pb-2 text-[11px] leading-tight text-white/90">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="inline-block rounded-sm bg-black/40 px-2 py-1 underline-offset-2 hover:underline">
            © OpenStreetMap contributors · ODbL
          </a>
        </div>

        {/* Floating Apple Landmark Detail Card */}
        {focusCard && (
          <div className="map-info liquid-glass-pill absolute bottom-4 right-4 z-20 w-[min(340px,calc(100%-32px))] rounded-sm p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-[15px] font-bold text-white">{focusCard.name}</h3>
                  <span className="shrink-0 rounded-sm bg-white/10 px-2 py-0.5 font-mono text-[10.5px] text-white/85 tabular-nums">
                    {distanceMetres(focusCard)} m
                  </span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-white/50">{focusCard.subtitle}</div>
              </div>
              {picked && (
                <button
                  type="button"
                  onClick={() => { setPicked(null); setHovered(null) }}
                  className="flex h-6 w-6 items-center justify-center rounded-sm bg-white/10 text-white/65 hover:bg-white/20 hover:text-white"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-white/70">
              {focusCard.description}
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTeleport(focusCard)}
                className="bg-white flex flex-1 items-center justify-center gap-1.5 rounded-sm py-2 text-[12.5px] font-bold text-[#081018] transition hover:brightness-110"
              >
                <Navigation size={13.5} />
                <span>{mode === 'first-person' ? '瞬移到此处' : '飞往此处'}</span>
              </button>
              <a
                href={focusCard.vrUrl ?? VR_TOUR_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-sm border border-white/15 bg-white/8 px-3 py-2 text-[12px] font-medium text-white/90 hover:bg-white/15"
              >
                <ExternalLink size={13} />
                <span>720°</span>
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
