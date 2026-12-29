import { clarityFloor, densityFor } from './quality'
import { useUiStore } from '../../store/uiStore'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import { useShaderPackStore } from '../shaderPack/shaderPackStore'

export function baseDensity(width: number, height: number, display: number) {
  return Math.min(display, 1, Math.sqrt((1920 * 1200) / Math.max(1, width * height)))
}

/**
 * Crisp HiDPI render density for high-resolution laptop displays (e.g. 3072x1920 @ 200% DPI):
 * avoids stretching 1536x960 across a 3K panel by allowing up to 1.5x DPR (~2304x1440 / 2400x1500),
 * while AdaptiveDensity smoothly scales down if frame times exceed budget.
 */
export function sharpDensity(width: number, height: number, display: number) {
  return densityFor('balanced', width, height, display)
}

// A slow window drops one step. A sustained surplus is required to climb back.
// Reject tab suspensions and the transient reallocation after a DPR change.
export class DensityWindow {
  scale = 1
  private readonly budget: number
  constructor(private readonly floor = 0.7, targetFps: 30 | 40 = 40) {
    this.budget = 1000 / targetFps
  }
  private sum = 0
  private frames = 0
  private headroom = 0
  private late = 0
  private slowWindows = 0
  private settle = 16
  private stalls = 0
  sample(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return
    // Long foreground stalls used to be discarded indefinitely. A single
    // pause is harmless, but repeated stalls cannot wait for 42 usable frames.
    if (this.budget > 30 && ms >= 80) {
      if (++this.stalls >= 4) {
        this.scale = Math.max(this.floor, this.scale > .8 ? .8 : this.scale > .7 ? .7 : this.floor)
        this.stalls = this.sum = this.frames = this.late = this.headroom = this.slowWindows = 0
        this.settle = 18
        return
      }
      ms = 80
    } else this.stalls = 0
    if (ms > 180) return
    if (this.settle > 0) {
      this.settle--
      return
    }
    this.sum += ms
    if (ms > this.budget + .5) this.late++
    if (++this.frames < 42) return
    const avg = this.sum / this.frames
    // A low average can hide expensive intermittent mirror and shadow
    // frames. Ignore a lone upload spike, react to repeated missed budgets.
    this.slowWindows = this.late >= 4 ? this.slowWindows + 1 : 0
    this.headroom = avg < this.budget * .68 && this.late <= 1 ? this.headroom + 1 : 0
    this.sum = this.frames = this.late = 0
    // Keep the regular 70% floor unless the frame budget is still missed.
    // A smaller last step is available only in the two laptop profiles.
    const overloaded = this.scale <= .7
      ? avg > this.budget
      : avg > this.budget * .92 || this.slowWindows >= 2
    const step = overloaded ? -1 : this.headroom >= 6 ? 1 : 0
    if (step) {
      const next = this.scale < .7 && step > 0
        ? .7
        : Math.max(this.floor, Math.min(1, Math.round((this.scale + step * 0.1) * 100) / 100))
      this.slowWindows = this.headroom = 0
      if (this.scale !== next) {
        this.settle = 18
        this.scale = next
      }
    }
  }
}


// Stop the continuous render loop behind the frosted menu, without resetting the
// animation clock. R3F can still invalidate frames on size and scene changes.
export function MenuFrameLoop() {
  const set = useThree((s) => s.set)
  const invalidate = useThree((s) => s.invalidate)
  const pause = useUiStore((s) => s.menuOpen && !s.livePreviewGraphics)
  const ready = useShaderPackStore((s) => s.prewarmReady)
  useLayoutEffect(() => {
    set({ frameloop: ready && pause ? 'demand' : 'always' })
    invalidate()
  }, [ready, pause, set, invalidate])
  return null
}

export function AdaptiveDensity({ adaptive = true }: { adaptive?: boolean }) {
  const setDpr = useThree((s) => s.setDpr)
  const size = useThree((s) => s.size)
  const tier = useShaderPackStore((s) => s.renderTier)
  const dynamic = useShaderPackStore(s => s.dynamicResolution) && adaptive
  const state = useMemo(() => {
    // Don't turn an already-small panel into a sub-720p render.
    const canReduce = (tier === 'performance' || tier === 'balanced') &&
      Math.min(size.width, size.height) * densityFor(tier, size.width, size.height, window.devicePixelRatio) >= 1152
    // Spend spare time on detail in the visual profiles. Keep the fast
    // profile's tighter target and leave fixed-resolution captures alone.
    return new DensityWindow(canReduce ? .625 : .7, tier === 'performance' ? 40 : 30)
  }, [tier, size.width, size.height, dynamic])
  useFrame(({ size, viewport, gl }, dt) => {
    if (!useShaderPackStore.getState().prewarmReady || document.hidden) return
    if (dynamic && !useUiStore.getState().menuOpen) state.sample(dt * 1000)
    const base = densityFor(tier, size.width, size.height, window.devicePixelRatio)
    const mainScale = Math.max(state.scale, clarityFloor(tier, base * Math.min(size.width, size.height)))
    const pack = useShaderPackStore.getState()
    // Hysteresis: settle the mirror and AO first, recover full quality only
    // after sustained spare time. This changes state only on a transition.
    const pressure = dynamic && (state.scale <= .8 || (pack.qualityPressure && state.scale < 1))
    if (pressure !== pack.qualityPressure) useShaderPackStore.setState({ qualityPressure: pressure })
    const target = base * mainScale
    if (Math.abs(viewport.dpr - target) > 0.005) {
      gl.domElement.dataset.renderScale = String(mainScale)
      setDpr(target)
    }
  }, -1)
  return null
}
