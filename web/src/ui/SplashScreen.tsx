import './arrival.css'
import { MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { useShaderPackStore } from '../engine/shaderPack/shaderPackStore'

export function SplashScreen() {
  const [active, setActive] = useState(() => useProgress.getState().active)
  const prewarmReady = useShaderPackStore((s) => s.prewarmReady)
  const contextLost = useShaderPackStore((s) => s.contextLost)
  const prewarmLabel = useShaderPackStore(s => s.prewarmLabel)
  const done = useShaderPackStore(s => s.prewarmDone)
  const total = useShaderPackStore(s => s.prewarmTotal)
  const [progress, setProgress] = useState(0)
  const [minTime, setMinTime] = useState(false)
  const [stalled, setStalled] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    setMinTime(false)
    if (contextLost) {
      setProgress(0)
      setGone(false)
      setLeaving(false)
    }
    const minimum = window.setTimeout(() => setMinTime(true), 1100)
    return () => window.clearTimeout(minimum)
  }, [contextLost])

  useEffect(() => {
    setStalled(false)
    if (contextLost || leaving || gone) return
    const timer = window.setTimeout(() => setStalled(true), 30000)
    return () => window.clearTimeout(timer)
  }, [progress, contextLost, leaving, gone])

  useEffect(() => {
    if (contextLost || leaving || gone) return
    // Coalesce asset batches. Loaders may report many files in the same frame.
    function sample() {
      const assets = useProgress.getState()
      const { prewarmProgress } = useShaderPackStore.getState()
      const next = prewarmProgress > 0 ? 30 + prewarmProgress * .67 : assets.active ? assets.progress * .28 : 2
      setActive(assets.active)
      setProgress(previous => Math.max(previous, next))
    }
    sample()
    const timer = window.setInterval(sample, 125)
    return () => window.clearInterval(timer)
  }, [contextLost, leaving, gone])

  useEffect(() => {
    if (leaving || contextLost) return
    if (minTime && (!active || stalled) && prewarmReady) {
      setProgress(100)
      setLeaving(true)
    }
  }, [minTime, active, prewarmReady, stalled, leaving, contextLost])

  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => setGone(true), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 950)
    return () => window.clearTimeout(t)
  }, [leaving])

  if (gone && prewarmReady) return null

  return (
    <div className="arrival" data-ready={leaving && prewarmReady}>
      <div className="arrival-view" aria-hidden="true" />
      <div className="arrival-caption">
        <h1>湖北恩施学院</h1>
        <span><MapPin size={15} strokeWidth={1.65} />时光图书馆</span>
      </div>
      <div className="arrival-progress" role="progressbar" data-warmup={total ? `${done}/${total}` : undefined}
        aria-label={prewarmLabel} aria-valuenow={Math.round(progress)}>
        {total > 0 && <small className="arrival-task">{prewarmLabel} · {done}/{total}</small>}
        <span>{Math.round(progress)}%</span>
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15" />
          <circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray="100" strokeDashoffset={100-progress} />
        </svg>
      </div>
      {(contextLost || (stalled && !prewarmReady)) && (
        <button onClick={() => location.reload()}>
          {contextLost ? '正在恢复画面' : '加载暂时停滞'} · 重新载入
        </button>
      )}
    </div>
  )
}
