import { RotateCcw, Sparkles, X } from 'lucide-react'
import { LIGHT_VIEWS } from '../engine/camera/cameraViews'
import { useSceneContext } from '../context/SceneContext'
import { FILM_FILTERS, useShaderPackStore } from '../engine/shaderPack/shaderPackStore'

/**
 * 可折叠「极致光影包」实时调校面板：
 * 支持一键切换 5 款电影级 3D 滤镜，并实时调节路面湿滑反光、丁达尔体积光、曝光与贴图云浓度。
 */
export function ShaderPackPanel() {
  const panelOpen = useShaderPackStore((s) => s.panelOpen)
  const togglePanel = useShaderPackStore((s) => s.togglePanel)
  const renderTier = useShaderPackStore((s) => s.renderTier)
  const setRenderTier = useShaderPackStore((s) => s.setRenderTier)
  const filmFilter = useShaderPackStore((s) => s.filmFilter)
  const setFilmFilter = useShaderPackStore((s) => s.setFilmFilter)
  const godRayIntensity = useShaderPackStore((s) => s.godRayIntensity)
  const setGodRayIntensity = useShaderPackStore((s) => s.setGodRayIntensity)
  const roadWetness = useShaderPackStore((s) => s.lighting.wetness/100)
  const setRoadWetness = useShaderPackStore((s) => s.setLight)
  const exposureBoost = useShaderPackStore((s) => s.exposureBoost)
  const setExposureBoost = useShaderPackStore((s) => s.setExposureBoost)
  const cloudOpacity = useShaderPackStore((s) => s.lighting.clouds/100)
  const setCloudOpacity = useShaderPackStore((s) => s.setLight)
  const resetPack = useShaderPackStore((s) => s.resetPack)

  const { setMode, flyTo, clearSelected, toggleLighting, enableLighting } = useSceneContext()
  function preview(view: keyof typeof LIGHT_VIEWS) {
    const [eye, target] = LIGHT_VIEWS[view]
    if (!enableLighting) toggleLighting()
    setMode('god')
    clearSelected()
    flyTo([...eye], [...target], [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]])
    togglePanel()
  }

  if (!panelOpen) return null

  return (
    <div
      className="glass-card"
      style={{
        position: 'fixed',
        top: 66,
        right: 18,
        maxHeight: 'calc(100dvh - 100px)',
        overflowY: 'auto',
        width: 286,
        padding: '14px 16px',
        zIndex: 28,
        color: '#f2f5f2',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600 }}>
          <Sparkles size={14} color="#f3d89c" />
          <span>极致光影包 · 电影滤镜</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={resetPack}
            title="恢复默认光影参数"
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              borderRadius: 6,
              color: '#cbd5e1',
              padding: '4px 6px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            onClick={togglePanel}
            title="关闭光影面板"
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              borderRadius: 6,
              color: '#cbd5e1',
              padding: '4px 6px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
        {(['grove', 'amber'] as const).map((view) => (
          <button
            type="button"
            key={view}
            onClick={() => preview(view)}
            style={{
              padding: '10px 4px',
              borderRadius: 8,
              cursor: 'pointer',
              border: '1px solid #ffffff29',
              background: view === 'grove' ? '#1a514a' : '#70452e',
              color: '#fff6e0',
              fontSize: 12,
            }}
          >
            {view === 'grove' ? '林荫路' : '双至大道'}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 11, color: 'rgba(226,232,240,0.68)', marginBottom: 6 }}>渲染性能档位</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
        {(
          [
            ['balanced', '均衡高清', 'AO + 光影全开'],
            ['performance', '极速高帧', '轻薄本帧率优先'],
          ] as const
        ).map(([id, label, sub]) => {
          const active = renderTier === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setRenderTier(id)}
              style={{
                textAlign: 'left',
                padding: '6px 9px',
                borderRadius: 8,
                border: active ? '1px solid rgba(86, 181, 153, 0.8)' : '1px solid rgba(255,255,255,0.09)',
                background: active ? 'rgba(86, 181, 153, 0.18)' : 'rgba(255,255,255,0.04)',
                color: active ? '#e2fff6' : '#d8e0e6',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: 10, opacity: 0.65, marginTop: 1 }}>{sub}</div>
            </button>
          )
        })}
      </div>

      <div style={{ fontSize: 11, color: 'rgba(226,232,240,0.68)', marginBottom: 6 }}>电影级 3D 滤镜</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          marginBottom: 14,
        }}
      >
        {FILM_FILTERS.map((f) => {
          const active = filmFilter === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilmFilter(f.id)}
              style={{
                textAlign: 'left',
                padding: '7px 9px',
                borderRadius: 8,
                border: active ? '1px solid rgba(243, 216, 156, 0.72)' : '1px solid rgba(255,255,255,0.09)',
                background: active ? 'rgba(243, 216, 156, 0.16)' : 'rgba(255,255,255,0.04)',
                color: active ? '#fff4d4' : '#d8e0e6',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600 }}>{f.label}</div>
              <div style={{ fontSize: 10, opacity: 0.65, marginTop: 1 }}>{f.subtitle}</div>
            </button>
          )
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', color: '#dbe4ea' }}>
            <span>湿滑路面与广场反光</span>
            <span style={{ color: '#f3d89c' }}>{Math.round(roadWetness * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={roadWetness}
            onChange={(e) => setRoadWetness('wetness',Number(e.target.value)*100)}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', color: '#dbe4ea' }}>
            <span>丁达尔体积光束</span>
            <span style={{ color: '#f3d89c' }}>{Math.round(godRayIntensity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1.8}
            step={0.05}
            value={godRayIntensity}
            onChange={(e) => setGodRayIntensity(Number(e.target.value))}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', color: '#dbe4ea' }}>
            <span>高清贴图云浓度</span>
            <span style={{ color: '#f3d89c' }}>{Math.round(cloudOpacity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={cloudOpacity}
            onChange={(e) => setCloudOpacity('clouds',Number(e.target.value)*100)}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', color: '#dbe4ea' }}>
            <span>曝光补偿 EV</span>
            <span style={{ color: '#f3d89c' }}>
              {exposureBoost >= 0 ? `+${exposureBoost.toFixed(2)}` : exposureBoost.toFixed(2)}
            </span>
          </span>
          <input
            type="range"
            min={-0.25}
            max={0.25}
            step={0.01}
            value={exposureBoost}
            onChange={(e) => setExposureBoost(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  )
}
