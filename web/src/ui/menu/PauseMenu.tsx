import { motion, useReducedMotion } from 'motion/react'
import { Play, Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useSceneContext } from '../../context/SceneContext'
import { useTelemetryStore } from '../../store/telemetryStore'
import { MENU_TABS, searchShortcut, useUiStore } from '../../store/uiStore'
import { MapTab } from './MapTab'
import { ExploreTab } from './ExploreTab'
import { GraphicsTab } from './GraphicsTab'
import { ControlsTab } from './ControlsTab'
import { ToolsTab } from './ToolsTab'

const pages = { map: MapTab, explore: ExploreTab, graphics: GraphicsTab, controls: ControlsTab, tools: ToolsTab }

function Position() {
  const x = useTelemetryStore((s) => Math.round(s.x))
  const z = useTelemetryStore((s) => Math.round(s.z))
  return <span className="font-mono opacity-65">{x} / {z} m</span>
}

export function PauseMenu() {
  const { mode } = useSceneContext()
  const { activeTab, setActiveTab, cycleTab, closeMenu, toggleSpotlight, livePreviewGraphics, toast, spotlightOpen } = useUiStore()
  const reduced = useReducedMotion()
  const Page = pages[activeTab]
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!spotlightOpen) current.current?.focus({ preventScroll: true })
  }, [activeTab, spotlightOpen])

  return (
    <motion.div role="dialog" aria-modal="true" aria-label="校园菜单"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      className="pause pointer-events-auto fixed inset-0 z-40"
      data-page={activeTab} data-live={livePreviewGraphics}>
      <header>
        <div className="brand">湖北恩施学院</div>
        <nav aria-label="主菜单导航" onKeyDown={e => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            cycleTab(e.key === 'ArrowLeft' ? -1 : 1)
          }
        }}>
          <button title="上一栏" onClick={() => cycleTab(-1)}><kbd>Q</kbd></button>
          {MENU_TABS.map(tab => (
            <button key={tab.id} ref={tab.id === activeTab ? current : null}
              aria-current={tab.id === activeTab ? 'page' : undefined}
              onClick={() => tab.id !== activeTab && setActiveTab(tab.id)}>
              {tab.label}
              {tab.id === activeTab && <motion.i layoutId="active-page" transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 425, damping: 36 }} />}
            </button>
          ))}
          <button title="下一栏" onClick={() => cycleTab(1)}><kbd>E</kbd></button>
        </nav>
        <div className="menu-actions">
          <button onClick={toggleSpotlight} aria-label="搜索"><Search size={17} /></button>
          <button onClick={closeMenu} aria-label="返回校园">
            <Play size={13} className="fill-current" /><span>继续漫游</span><X size={16} />
          </button>
        </div>
      </header>
      <main key={activeTab}><Page /></main>
      <footer>
        <span><i />{mode === 'god' ? '鸟瞰视角' : '第一人称'}<Position /></span>
        <span><kbd>Q</kbd><kbd>E</kbd> 切换栏目</span>
        <span><kbd>H</kbd> 纯净模式</span>
        <button onClick={toggleSpotlight}><kbd>{searchShortcut}</kbd> 搜索</button>
        <button onClick={closeMenu}><kbd>Esc</kbd> 返回校园</button>
      </footer>
      {toast && <div role="status" className="menu-toast liquid-glass-pill">{toast.title}　{toast.subtitle}</div>}
    </motion.div>
  )
}
