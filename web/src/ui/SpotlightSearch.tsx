import { Command } from 'cmdk'
import { AnimatePresence, motion } from 'motion/react'
import { Compass, EyeOff, LocateFixed, MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { tours } from '../config/tours'
import { useSceneContext } from '../context/SceneContext'
import { useGuide } from '../store/guideStore'
import { useUiStore } from '../store/uiStore'
import { byId, guidePlaces, matches } from './guideData'

/**
 * Apple Spotlight (Ctrl+K / ⌘K) floating glass quick launcher.
 * Lets users jump to any campus landmark, building number, walking route, or mode in 1 second.
 */
export function SpotlightSearch() {
  const spotlightOpen = useUiStore((s) => s.spotlightOpen)
  const setSpotlightOpen = useUiStore((s) => s.setSpotlightOpen)
  const openMenu = useUiStore((s) => s.openMenu)
  const setPureMode = useUiStore((s) => s.setPureMode)

  const { selectLandmark, overview, mode, setMode } = useSceneContext()
  const { setTour } = useGuide()
  const searchInput = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    if (spotlightOpen) searchInput.current?.focus({ preventScroll: true })
  }, [spotlightOpen])
  const [choice, setChoice] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!spotlightOpen) { setQuery(''); setChoice('') }
  }, [spotlightOpen])
  const matchedRoutes = tours.map((tour, index) => ({ tour, index })).filter(({tour}) => tour.name.includes(query.trim()))
  const matchedPlaces = guidePlaces.filter((p) => !query.trim() || matches(p, query))

  useEffect(() => {
    if (!spotlightOpen) return
    if (!query.trim()) setChoice('pure')
    else if (matchedPlaces.length) setChoice(matchedPlaces[0].id)
    else if (matchedRoutes.length) setChoice(matchedRoutes[0].tour.name)
    else setChoice('')
  }, [query, spotlightOpen])

  function close() {
    setSpotlightOpen(false)
    setQuery('')
  }

  return (
    <AnimatePresence>
      {spotlightOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={close}
          className="pointer-events-auto fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[min(14vh,90px)] backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass w-full max-w-[560px] overflow-hidden rounded-sm"
          >
            <Command value={choice} onValueChange={setChoice} label="校园速搜" shouldFilter={false} onKeyDown={e => { if (e.key === 'Tab') e.preventDefault() }} className="flex flex-col">
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
                <Search size={17} className="shrink-0 text-white/85" />
                <Command.Input
                  ref={searchInput}
                  value={query}
                  onValueChange={setQuery}
                  placeholder="搜索地标、楼号或步行路线"
                  className="w-full bg-transparent text-[14.5px] font-medium text-white outline-none placeholder:text-white/40"
                />
                <span className="keycap shrink-0">ESC</span>
              </div>

              <Command.List className="apple-scroll max-h-[min(55dvh,420px)] overflow-y-auto p-2">
                {!query.trim() && (
                  <Command.Group
                    heading="快捷操作"
                    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-white/40"
                  >
                    <Command.Item value="pure"
                      onSelect={() => {
                        setPureMode(true)
                        close()
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <EyeOff size={15} className="text-white/85" />
                        <span>进入纯净模式</span>
                      </span>
                      <span className="keycap">H</span>
                    </Command.Item>

                    <Command.Item
                      onSelect={() => {
                        overview()
                        useUiStore.getState().closeMenu()
                        close()
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <LocateFixed size={15} className="text-white/85" />
                        <span>回到全校鸟瞰总览</span>
                      </span>
                    </Command.Item>

                    <Command.Item
                      onSelect={() => {
                        setMode(mode === 'god' ? 'first-person' : 'god')
                        useUiStore.getState().closeMenu()
                        close()
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal size={15} className="text-white/85" />
                        <span>切换到{mode === 'god' ? '第一人称漫游' : '鸟瞰视角'}</span>
                      </span>
                      <span className="keycap">V</span>
                    </Command.Item>

                    <Command.Item
                      onSelect={() => {
                        openMenu('graphics')
                        close()
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal size={15} className="text-white/85" />
                        <span>打开画质与光影设置</span>
                      </span>
                    </Command.Item>
                  </Command.Group>
                )}

                {matchedPlaces.length > 0 && (
                  <Command.Group
                    heading="校园地标与建筑"
                    className="mt-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-white/40"
                  >
                    {matchedPlaces.map((place) => (
                      <Command.Item
                        key={place.id} value={place.id}
                        onSelect={() => {
                          selectLandmark(place, true)
                          useUiStore.getState().closeMenu()
                          close()
                        }}
                        className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <MapPin size={14} className="shrink-0 text-white/85" />
                          <span className="truncate font-semibold">{place.name}</span>
                          <span className="truncate text-[11.5px] text-white/45">{place.subtitle}</span>
                        </div>
                        <span className="shrink-0 text-[11px] text-white/45">回车传送</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {matchedRoutes.length > 0 && (
                  <Command.Group
                    heading="步行路线"
                    className="mt-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-white/40"
                  >
                    {matchedRoutes.map(({tour: r, index: i}) => (
                      <Command.Item
                        key={r.name} value={r.name}
                        onSelect={() => {
                          setTour(i)
                          const first = byId.get(r.stops[0])
                          if (first) selectLandmark(first, true)
                          useUiStore.getState().closeMenu()
                          close()
                        }}
                        className="flex cursor-pointer items-center justify-between rounded-sm px-3 py-2.5 text-[13px] text-white/85 aria-selected:bg-white/14 aria-selected:text-white"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Compass size={14} className="shrink-0 text-white/85" />
                          <span className="truncate">{r.name}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-white/45 tabular-nums">
                          {Math.round(r.distance)}m
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                {query.trim() && !matchedRoutes.length && matchedPlaces.length === 0 && (
                  <div className="py-10 text-center text-[13px] text-white/45">
                    没有匹配的地标或路线
                  </div>
                )}
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
