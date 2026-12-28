import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Footprints,
  LocateFixed,
  Map,
  Play,
  Ruler,
  Sparkles,
} from 'lucide-react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { tours } from '../../config/tours'
import { useSceneContext } from '../../context/SceneContext'
import { FILM_FILTERS, useShaderPackStore } from '../../engine/shaderPack/shaderPackStore'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import { useGuide } from '../../store/guideStore'
import { useTelemetryStore } from '../../store/telemetryStore'
import { useUiStore } from '../../store/uiStore'
import { cn } from '../cn'
import { byId, landmarks } from '../guideData'
import { CampusVectorMap } from '../map/CampusVectorMap'

const FILTER_SWATCH: Record<string, string> = {
  cinema: 'from-emerald-400/70 to-amber-300/70',
  kodak: 'from-teal-400/75 to-lime-300/70',
  amber: 'from-orange-400/80 to-amber-200/70',
  tealOrange: 'from-cyan-400/80 to-orange-400/80',
  pastel: 'from-sky-300/75 to-rose-300/75',
  neutral: 'from-slate-300/60 to-slate-500/60',
}

function TelemetryStats() {
  const x = useTelemetryStore((s) => Math.round(s.x))
  const z = useTelemetryStore((s) => Math.round(s.z))
  const y = useTelemetryStore((s) => Math.round(s.y))
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        ['东西 X', `${x} m`],
        ['南北 Z', `${z} m`],
        ['海拔 Y', `${y} m`],
      ].map(([label, val]) => (
        <div key={label} className="rounded-2xl bg-white/[0.05] px-3 py-2.5 ring-1 ring-white/8">
          <div className="text-[10px] tracking-wider text-white/45">{label}</div>
          <div className="mt-0.5 font-mono text-[13px] font-semibold text-white/95 tabular-nums">
            {val}
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * GTA VI Overview Dashboard:
 * Left editorial status sidebar + Right Apple Bento modular showcase cards.
 */
export function OverviewTab() {
  const { mode, setMode, selectedItem, selectLandmark, overview } = useSceneContext()
  const { tour, setTour } = useGuide()
  const closeMenu = useUiStore((s) => s.closeMenu)
  const setActiveTab = useUiStore((s) => s.setActiveTab)
  const setPureMode = useUiStore((s) => s.setPureMode)

  const filmFilter = useShaderPackStore((s) => s.filmFilter)
  const setFilmFilter = useShaderPackStore((s) => s.setFilmFilter)
  const renderTier = useShaderPackStore((s) => s.renderTier)
  const toggleInspector = useCampusEditorStore((s) => s.toggleInspector)
  const showInspector = useCampusEditorStore((s) => s.showInspector)

  const featuredTours = tours.slice(0, 3)

  return (
    <div className="apple-scroll grid h-full grid-cols-1 gap-4 overflow-y-auto pb-4 md:grid-cols-12">
      {/* Left Identity & Resume Column (GTA VI sidebar) */}
      <section className="liquid-glass flex flex-col justify-between gap-5 rounded-[28px] p-5 md:col-span-4 lg:p-6">
        <div className="space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10.5px] font-semibold tracking-widest text-[#f8c67e] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff7e67]" />
              HUBEI ENSHI COLLEGE
            </div>
            <h1 className="vice-gradient-text mt-3 text-[30px] font-bold leading-tight tracking-tight">
              数字校园漫游
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
              {landmarks.length} 处真实测绘校园地标 · {tours.length} 条精选步行路线 · 电影级实时 PBR 光影引擎。
            </p>
          </div>

          {/* Live Player Telemetry */}
          <TelemetryStats />

          {/* Current session status pills */}
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-[12.5px] ring-1 ring-white/8">
              <span className="text-white/55">当前视角</span>
              <span className="font-semibold text-white">
                {mode === 'god' ? '上帝鸟瞰视角' : '第一人称漫游'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-[12.5px] ring-1 ring-white/8">
              <span className="text-white/55">渲染档位</span>
              <span className="font-semibold text-[#5ce1e6]">
                {renderTier === 'balanced' ? '均衡高清 · AO 全开' : '极速高帧 · 性能优先'}
              </span>
            </div>
            {selectedItem && (
              <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-[12.5px] ring-1 ring-white/8">
                <span className="text-white/55">目标地标</span>
                <span className="truncate pl-4 font-semibold text-[#f8c67e]">{selectedItem.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Primary CTA Stack */}
        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={closeMenu}
            className="vice-gradient-bg flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-bold text-[#081018] shadow-lg shadow-[#ff7e67]/20 transition hover:brightness-110 active:scale-[0.985]"
          >
            <Play size={16} className="fill-current" />
            <span>继续漫游校园</span>
          </button>

          <button
            type="button"
            onClick={() => setPureMode(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/14 bg-white/[0.06] py-3 text-[13px] font-semibold text-white/90 transition hover:bg-white/12 active:scale-[0.985]"
          >
            <EyeOff size={15} className="text-[#5ce1e6]" />
            <span>进入无 UI 纯净模式</span>
            <span className="keycap ml-1">H</span>
          </button>
        </div>
      </section>

      {/* Right Apple Bento Modular Grid */}
      <section className="grid grid-cols-1 gap-4 md:col-span-8 md:grid-cols-2 lg:grid-rows-2">
        {/* Bento 1: Interactive Vector Map Portal */}
        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className="liquid-card-interactive group relative flex min-h-[230px] flex-col overflow-hidden rounded-[28px] p-5 text-left md:col-span-2"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-widest text-[#5ce1e6] uppercase">
                <Map size={13} />
                <span>INTERACTIVE MAP</span>
              </div>
              <h2 className="mt-1 text-[19px] font-bold text-white">校园全景互动地图</h2>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 transition group-hover:scale-105 group-hover:bg-white/20 group-hover:text-white">
              <ArrowUpRight size={17} />
            </span>
          </div>

          <div className="relative mt-3 flex-1 overflow-hidden rounded-2xl bg-[#070d18]/85 ring-1 ring-white/10">
            <CampusVectorMap
              mode="radar"
              tourIndex={tour}
              selectedId={selectedItem?.id ?? null}
              className="h-full max-h-[210px] w-full transition duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[11px] text-white/80 backdrop-blur-md">
              点击展开 2.5D 透视缩放地图 · 点击建筑直达传送
            </div>
          </div>
        </button>

        {/* Bento 2: Featured Walking Tours */}
        <div className="liquid-card-interactive flex flex-col justify-between rounded-[28px] p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-widest text-[#f8c67e] uppercase">
                <Compass size={12.5} />
                <span>GUIDED WALKS</span>
              </div>
              <h3 className="mt-0.5 text-[16px] font-bold text-white">精选步行路线</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="rounded-full bg-white/8 px-3 py-1 text-[11.5px] font-medium text-white/75 transition hover:bg-white/15 hover:text-white"
            >
              全部 {tours.length} 条
            </button>
          </div>

          <div className="mt-3.5 space-y-2">
            {featuredTours.map((item, idx) => {
              const active = tour === idx
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setTour(idx)
                    const first = byId.get(item.stops[0])
                    if (first) selectLandmark(first, true)
                    closeMenu()
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition',
                    active
                      ? 'bg-white/16 ring-1 ring-[#f8c67e]/60'
                      : 'bg-white/[0.04] hover:bg-white/10',
                  )}
                >
                  <div className="min-w-0 pr-3">
                    <div className="truncate text-[12.5px] font-semibold text-white">{item.name}</div>
                    <div className="mt-0.5 text-[11px] text-white/50">
                      {item.stops.length} 站 · 约 {Math.round(item.distance)} m
                    </div>
                  </div>
                  <ArrowUpRight size={14} className="shrink-0 text-white/55" />
                </button>
              )
            })}
          </div>
        </div>

        {/* Bento 3: Cinema Filter + Quick Cockpit */}
        <div className="flex flex-col gap-4">
          {/* Quick Film Filter Switcher */}
          <div className="liquid-card-interactive flex-1 rounded-[28px] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
                <Sparkles size={14} className="text-[#ff7e67]" />
                <span>电影滤镜快切</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('graphics')}
                className="text-[11.5px] text-white/55 transition hover:text-white"
              >
                精细调校 →
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {FILM_FILTERS.map((f) => {
                const active = filmFilter === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilmFilter(f.id)}
                    className={cn(
                      'group relative overflow-hidden rounded-2xl px-2.5 py-2 text-left transition',
                      active
                        ? 'bg-white/16 ring-1 ring-white/55'
                        : 'bg-white/[0.05] hover:bg-white/10',
                    )}
                  >
                    <span
                      className={cn(
                        'mb-1.5 block h-1.5 w-7 rounded-full bg-gradient-to-r',
                        FILTER_SWATCH[f.id] ?? 'from-white/60 to-white/20',
                      )}
                    />
                    <div className="truncate text-[11.5px] font-semibold text-white">{f.label}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 4-Tile Quick Actions */}
          <div className="grid grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => {
                overview()
                closeMenu()
              }}
              className="liquid-card-interactive flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-medium text-white/85"
            >
              <LocateFixed size={16} className="text-[#5ce1e6]" />
              <span>全校鸟瞰</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'god' ? 'first-person' : 'god')
                closeMenu()
              }}
              className="liquid-card-interactive flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-medium text-white/85"
            >
              {mode === 'god' ? (
                <Footprints size={16} className="text-[#f8c67e]" />
              ) : (
                <Eye size={16} className="text-[#5ce1e6]" />
              )}
              <span>{mode === 'god' ? '第一人称' : '上帝视角'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!showInspector) toggleInspector()
                closeMenu()
              }}
              className="liquid-card-interactive flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-medium text-white/85"
            >
              <Ruler size={16} className="text-[#ff7e67]" />
              <span>模型测距</span>
            </button>
            <a
              href={VR_TOUR_URL}
              target="_blank"
              rel="noreferrer"
              className="liquid-card-interactive flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-medium text-white/85"
            >
              <ExternalLink size={16} className="text-white/75" />
              <span>720°实景</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
