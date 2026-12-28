import { reviewView } from './engine/LandscapeReview'
import { Component, type ReactNode, useEffect, useState } from 'react'
import {
  avenueStartIndex,
  gradePhotos,
  gradeStart,
  northPhotos,
  southStart,
  westStart,
  postStart,
  readNorthPhoto,
} from './config/northPhotos'
import { SceneProvider } from './context/SceneContext'
import { CampusCanvas } from './engine/CampusCanvas'
import { HudOverlay } from './ui/HudOverlay'
import { SplashScreen } from './ui/SplashScreen'

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            width: '100%',
            height: '100%',
            background: '#0c1526',
            color: '#f8fafc',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: 460 }}>
            <h2 style={{ fontSize: 18, marginBottom: 10 }}>3D 场景渲染遇到异常</h2>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>
              {this.state.error.message || '可能是热更新或 WebGL 上下文重置导致，刷新页面即可恢复。'}
            </p>
            <button
              type="button"
              onClick={() => location.reload()}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                border: 'none',
                background: '#2b8a78',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              重新加载场景
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * Application Composition Root: wires SceneProvider with engine CampusCanvas and 2D HudOverlay.
 */
export function App() {
  const [photo, setPhoto] = useState(readNorthPhoto)
  // 先显示校名，再挂载主场景。
  const [sceneMounted, setSceneMounted] = useState(() => photo !== 0 || reviewView)
  useEffect(() => {
    if (sceneMounted) return
    const t = window.setTimeout(() => setSceneMounted(true), 420)
    return () => window.clearTimeout(t)
  }, [sceneMounted])
  useEffect(() => {
    if (!photo) return
    function move(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        location.assign(location.pathname)
        return
      }
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
      if (photo > postStart) {
        const grade = photo > gradeStart
        const avenue = !grade && photo > avenueStartIndex
        const isWest = !grade && !avenue && photo > westStart
        const south = !grade && !avenue && !isWest && photo > southStart
        const start = grade
          ? gradeStart
          : avenue
            ? avenueStartIndex
            : isWest
              ? westStart
              : south
                ? southStart
                : postStart
        const max = grade
          ? gradeStart + gradePhotos.length
          : avenue
            ? gradeStart
            : isWest
              ? avenueStartIndex
              : south
                ? westStart
                : southStart
        const param = grade
          ? '?gradePhoto='
          : avenue
            ? '?avenuePhoto='
            : isWest
              ? '?westPhoto='
              : south
                ? '?southPhoto='
                : '?postPhoto='
        const n = Math.min(max, Math.max(start + 1, photo + (e.key === 'ArrowRight' ? 1 : -1)))
        history.replaceState(null, '', param + (n - start))
        setPhoto(n)
        return
      }
      const terrace = photo > northPhotos.length
      const n = Math.min(
        terrace ? postStart : northPhotos.length,
        Math.max(terrace ? northPhotos.length + 1 : 1, photo + (e.key === 'ArrowRight' ? -1 : 1)),
      )
      history.replaceState(
        null,
        '',
        terrace ? '?terraceView=' + (n - northPhotos.length) : '?northPhoto=' + n,
      )
      setPhoto(n)
    }
    const restore = () => setPhoto(readNorthPhoto())
    window.addEventListener('popstate', restore)
    window.addEventListener('keydown', move)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('keydown', move)
    }
  }, [photo])
  return (
    <SceneErrorBoundary>
      <SceneProvider>
        <div className="app-shell">
          {sceneMounted && <CampusCanvas northPhoto={photo} />}
          {!photo && !reviewView && <HudOverlay />}
        </div>
        {!photo && !reviewView && <SplashScreen />}
      </SceneProvider>
    </SceneErrorBoundary>
  )
}

export default App
