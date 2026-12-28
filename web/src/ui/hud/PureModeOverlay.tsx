import { AnimatePresence, motion } from 'motion/react'
import { Eye, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useUiStore } from '../../store/uiStore'

/**
 * Pure UI-free immersion overlay.
 * Keeps 100% of the viewport completely unobstructed; only shows a fleeting toast
 * on entry and a subtle top-edge hover reveal pill so mouse/touch users can exit anytime.
 */
export function PureModeOverlay() {
  const toast = useUiStore((s) => s.toast)
  const setPureMode = useUiStore((s) => s.setPureMode)
  const [edgeHovered, setEdgeHovered] = useState(false)

  return (
    <>
      {/* Invisible top-center hover/tap strip to reveal exit pill */}
      <div
        onMouseEnter={() => setEdgeHovered(true)}
        onMouseLeave={() => setEdgeHovered(false)}
        onClick={() => setPureMode(false)}
        className="pointer-events-auto fixed left-1/2 top-0 z-40 flex h-12 w-56 -translate-x-1/2 cursor-pointer items-start justify-center pt-3"
        aria-label="退出无 UI 纯净模式"
      >
        <AnimatePresence>
          {edgeHovered && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="liquid-glass-pill flex items-center gap-2 rounded-sm px-3.5 py-1.5 text-[11.5px] font-medium text-white/90"
            >
              <Eye size={13} className="text-white/85" />
              <span>恢复界面</span>
              <span className="keycap">H</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fleeting entry notification */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-40 flex justify-center">
        <AnimatePresence>
          {toast && !edgeHovered && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="liquid-glass-pill flex items-center gap-2.5 rounded-sm px-4 py-1.5 text-[12px] text-white/95"
            >
              <SlidersHorizontal size={13} className="text-white/85" />
              <span className="font-semibold">{toast.title}</span>
              {toast.subtitle && <span className="text-white/55">· {toast.subtitle}</span>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
