import { AnimatePresence } from 'motion/react'
import { lazy, Suspense, useEffect } from 'react'
import { useSceneContext } from '../context/SceneContext'
import { useCampusEditorStore } from '../store/campusEditorStore'
import { useUiStore } from '../store/uiStore'
import { cn } from './cn'
import { DynamicIsland } from './hud/DynamicIsland'
import { KeyHints } from './hud/KeyHints'
import { MiniRadar } from './hud/MiniRadar'
import { PureModeOverlay } from './hud/PureModeOverlay'
import { PauseMenu } from './menu/PauseMenu'
import { SpotlightSearch } from './SpotlightSearch'

const SurveyPanel = lazy(() => import('./SurveyPanel'))

export function HudOverlay() {
  const { mode, isPointerLocked } = useSceneContext()
  const showInspector = useCampusEditorStore((s) => s.showInspector)

  const menuOpen = useUiStore((s) => s.menuOpen)
  const spotlightOpen = useUiStore((s) => s.spotlightOpen)
  const pureMode = useUiStore((s) => s.pureMode)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ui = useUiStore.getState()
      if (e.isComposing || e.defaultPrevented || document.querySelector('.arrival')) return
      const inInput =
        (e.target instanceof HTMLInputElement && e.target.type !== 'range') ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)

      // Spotlight: Cmd+K or Ctrl+K works anywhere
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') {
        e.preventDefault()
        ui.toggleSpotlight()
        return
      }

      if (e.code === 'Escape') {
        if (ui.spotlightOpen) {
          e.preventDefault()
          ui.setSpotlightOpen(false)
          return
        }
        if (ui.menuOpen) {
          e.preventDefault()
          ui.closeMenu()
          return
        }
        if (ui.pureMode) {
          e.preventDefault()
          ui.setPureMode(false)
          return
        }
        if (!inInput && !document.pointerLockElement) {
          e.preventDefault()
          ui.openMenu()
        }
        return
      }

      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || ui.spotlightOpen) return
      if (inInput) return

      // Tab toggles GTA VI Pause Menu
      if (e.code === 'Tab' && !ui.menuOpen) {
        e.preventDefault()
        ui.toggleMenu()
        return
      }

      if (e.code === 'Tab' && ui.menuOpen) {
        const nodes = Array.from(document.querySelectorAll<HTMLElement>('.pause :is(button:enabled, a[href], input:enabled, [tabindex="0"])')).filter((el) => el.getClientRects().length)
        if (nodes.length) {
          const i = nodes.indexOf(document.activeElement as HTMLElement)
          if (i < 0 || (e.shiftKey ? i === 0 : i === nodes.length - 1)) {
            e.preventDefault()
            nodes[e.shiftKey ? nodes.length - 1 : 0].focus()
          }
        }
        return
      }

      // H toggles Pure UI-Free Immersion Mode
      if (e.code === 'KeyH') {
        e.preventDefault()
        ui.togglePureMode()
        return
      }

      // M opens/closes fullscreen interactive Map tab
      if (e.code === 'KeyM' && !ui.spotlightOpen) {
        e.preventDefault()
        ui.toggleMenu('map')
        return
      }

      // Q / E cycle GTA VI menu tabs while menu is open
      if (ui.menuOpen && !ui.spotlightOpen) {
        if (e.code === 'KeyQ') {
          e.preventDefault()
          ui.cycleTab(-1)
        } else if (e.code === 'KeyE') {
          e.preventDefault()
          ui.cycleTab(1)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-0 z-20',
        mode,
        pureMode && 'pure-mode',
      )}
    >
      {/* Pure UI-Free Immersion Overlay */}
      {pureMode && <PureModeOverlay />}

      {/* Roaming HUD (hidden when Pure Mode or GTA VI Menu is open) */}
      <AnimatePresence>
        {!pureMode && !menuOpen && (
          <div key="roaming-hud" className="roaming">
            <DynamicIsland />
            <MiniRadar />
            <KeyHints />
          </div>
        )}
      </AnimatePresence>

      {/* Precision Measurement Panel (visible when toggled during roaming) */}
      {showInspector && !pureMode && !menuOpen && (
        <Suspense fallback={null}>
          <SurveyPanel />
        </Suspense>
      )}

      {/* GTA VI × Apple Liquid Glass Pause Menu */}
      <AnimatePresence>{menuOpen && <PauseMenu key="pause-menu" />}</AnimatePresence>

      {/* Apple Spotlight Quick Search (Cmd/Ctrl+K) */}
      <SpotlightSearch />

      {/* Minimal game-style center reticle while pointer-locked */}
      {isPointerLocked && !menuOpen && !spotlightOpen && !pureMode && (
        <div className="crosshair" />
      )}
    </div>
  )
}
