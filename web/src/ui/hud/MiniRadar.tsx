import { motion } from 'motion/react'
import { Maximize2 } from 'lucide-react'
import { useSceneContext } from '../../context/SceneContext'
import { useGuide } from '../../store/guideStore'
import { useTelemetryStore } from '../../store/telemetryStore'
import { useUiStore } from '../../store/uiStore'
import { CampusVectorMap } from '../map/CampusVectorMap'

function LiveCoords() {
  const x = useTelemetryStore((s) => Math.round(s.x))
  const z = useTelemetryStore((s) => Math.round(s.z))
  return (
    <span className="font-mono text-[10.5px] font-medium tracking-tight text-white/75 tabular-nums">
      {x}, {z} m
    </span>
  )
}

/**
 * GTA VI sleek bottom-left HUD radar.
 * Click or press M to seamlessly launch the fullscreen interactive Map tab.
 */
export function MiniRadar() {
  const { selectedItem } = useSceneContext()
  const tour = useGuide((s) => s.tour)
  const openMenu = useUiStore((s) => s.openMenu)

  return (
    <motion.button
      type="button"
      onClick={() => openMenu('map')}
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 14, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      className="group pointer-events-auto fixed bottom-5 left-5 z-20 hidden overflow-hidden rounded-sm liquid-glass p-1 text-left transition hover:border-white/28 sm:block"
      title="打开校园全景地图 (快捷键 M)"
    >
      <div className="relative h-[132px] w-[196px] overflow-hidden rounded-sm bg-[#21434a] ring-1 ring-white/10">
        <CampusVectorMap
          mode="radar"
          tourIndex={tour}
          selectedId={selectedItem?.id ?? null}
          className="h-full w-full"
        />

        {/* Subtle top-right expand pill */}
        <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-sm bg-black/45 text-white/75 backdrop-blur-md transition group-hover:scale-105 group-hover:bg-white/20 group-hover:text-white">
          <Maximize2 size={11} />
        </div>

        {/* Bottom fade & coordinates strip */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#060a12]/95 via-[#060a12]/65 to-transparent px-2.5 pb-1.5 pt-4">
          <span className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-white/85 uppercase">
            <span className="h-1.5 w-1.5 rounded-sm bg-white" />
            N ↑
          </span>
          <LiveCoords />
        </div>
      </div>
      <div className="px-1.5 pb-0.5 pt-1 text-[9px] leading-tight text-white/80">© OpenStreetMap contributors</div>
    </motion.button>
  )
}
