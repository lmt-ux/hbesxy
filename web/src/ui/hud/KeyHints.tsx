import { motion } from 'motion/react'
import { useSceneContext } from '../../context/SceneContext'
import { useUiStore } from '../../store/uiStore'
import { cn } from '../cn'

/**
 * Minimal GTA VI console-inspired key hints at bottom-right.
 * Automatically dims during pointer-locked first-person immersion.
 */
export function KeyHints() {
  const { mode, setMode, isPointerLocked } = useSceneContext()
  const openMenu = useUiStore((s) => s.openMenu)
  const togglePureMode = useUiStore((s) => s.togglePureMode)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: isPointerLocked ? 0.35 : 0.92, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.22 }}
      className={cn(
        'pointer-events-auto fixed bottom-5 right-5 z-20 hidden items-center gap-2.5 whitespace-nowrap rounded-sm liquid-glass-pill px-3.5 py-2 text-[11.5px] text-white/75 md:flex',
      )}
    >
      <button
        type="button"
        onClick={() => openMenu()}
        className="flex items-center gap-1.5 transition hover:text-white"
      >
        <span className="keycap">TAB</span>
        <span>菜单</span>
      </button>

      <button
        type="button"
        onClick={() => openMenu('map')}
        className="flex items-center gap-1.5 transition hover:text-white"
      >
        <span className="keycap">M</span>
        <span>地图</span>
      </button>

      <button onClick={() => setMode(mode === 'god' ? 'first-person' : 'god')} className="flex items-center gap-1.5 hover:text-white">
        <span className="keycap">V</span>
        <span>{mode === 'god' ? '第一人称' : '鸟瞰'}</span>
      </button>

      <button
        type="button"
        onClick={togglePureMode}
        className="flex items-center gap-1.5 transition hover:text-white"
      >
        <span className="keycap">H</span>
        <span>纯净</span>
      </button>

    </motion.div>
  )
}
