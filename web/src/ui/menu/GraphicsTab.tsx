import { Camera, ChevronLeft, ChevronRight, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useSceneContext } from '../../context/SceneContext'
import { LIGHT_VIEWS } from '../../engine/camera/cameraViews'
import { captureUltra, profiles, tiers, type RenderTier } from '../../engine/performance/quality'
import { FILM_FILTERS, useShaderPackStore } from '../../engine/shaderPack/shaderPackStore'
import { useUiStore } from '../../store/uiStore'

const advice: Record<RenderTier, string> = {
  performance: '适合轻薄本和集成显卡。关闭屏幕空间环境遮蔽，优先保证移动流畅。',
  balanced: '日常漫游推荐。保留柔和的接触阴影和路面反射，按帧耗时动态调整清晰度。',
  high: '推荐独立显卡。提高近景阴影精度，细化石材表面与树荫边缘。',
  ultra: '推荐高性能独显。全分辨率环境遮蔽增强建筑转角和植被层次，显存和算力开销较高。',
}

const tuning = [
  { key: 'exposureBoost', label: '曝光补偿', min: -0.5, max: 0.5, step: 0.01, hint: '以曝光值 EV 为单位调整整体明暗。逆光时可略微提高，保留阴影中的细节。' },
  { key: 'godRayIntensity', label: '阳光光束', min: 0, max: 1.8, step: 0.05, hint: '在林荫路迎光观察穿过树冠的光束。高空和背光视角会自动停用光束计算。' },
  { key: 'cloudOpacity', label: '云层浓度', min: 0, max: 1.1, step: 0.01, hint: '同时调整天空云层和投射在地面的云影。' },
  { key: 'roadWetness', label: '路面湿度', min: 0, max: 1.4, step: 0.05, hint: '从干燥的沥青到雨后的积水，湿度越高，路面与广场的反光越明显。' },
] as const

export function GraphicsTab() {
  const { enableLighting, toggleLighting, setMode, flyTo, clearSelected } = useSceneContext()
  const { closeMenu, livePreviewGraphics, setLivePreviewGraphics } = useUiStore()
  const pack = useShaderPackStore()
  const { renderTier, filmFilter, setFilmFilter, setRenderTier } = pack
  const [focus, setFocus] = useState('画质预设')
  const [pinned, setPinned] = useState(livePreviewGraphics)
  const profile = profiles[renderTier]
  const capture = captureUltra && renderTier === 'ultra'
  const filterIndex = FILM_FILTERS.findIndex(f => f.id === filmFilter)
  const filter = FILM_FILTERS[filterIndex]
  function cycleFilter(direction: number) {
    setFilmFilter(FILM_FILTERS[(filterIndex + direction + FILM_FILTERS.length) % FILM_FILTERS.length].id)
  }
  const change = {
    exposureBoost: pack.setExposureBoost, godRayIntensity: pack.setGodRayIntensity,
    cloudOpacity: pack.setCloudOpacity, roadWetness: pack.setRoadWetness,
  }

  function viewSpot(view: keyof typeof LIGHT_VIEWS) {
    const [eye, target] = LIGHT_VIEWS[view]
    if (!enableLighting) toggleLighting()
    pack.setTimeOfDay(view === 'amber' ? 'sunset' : 'day')
    setMode('god')
    clearSelected()
    flyTo([...eye], [...target], [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]])
    closeMenu()
  }

  const info = !enableLighting ? '轻量模式保留基础照明，关闭级联阴影与后期处理。选择画质预设即可重新开启。'
    : focus === '高级光影' ? '使用级联阴影和电影后期处理。关闭后进入轻量模式，适合图形性能受限的设备。'
    : focus === '光照时段' ? '白天看林间透光与树荫，黄昏看雨后的路面倒影与低角度日照。'
    : focus === '电影滤镜' ? filter.subtitle
    : tuning.find(t => t.label === focus)?.hint ?? advice[renderTier]

  return (
    <div className="settings graphics apple-scroll">
      <section>
        <div className="section-title">
          <h1>画面与光影</h1>
          <button className="glass-action" aria-pressed={pinned} onClick={() => {
            setPinned(!pinned)
            setLivePreviewGraphics(!pinned)
          }}>
            {pinned ? <EyeOff /> : <Eye />}{pinned ? '退出预览' : '实时预览'}
          </button>
        </div>
        <h3>画质预设</h3>
        <div className="tier-strip" onFocus={() => setFocus('画质预设')} onMouseEnter={() => setFocus('画质预设')}>
          {tiers.map(tier => (
            <button key={tier} aria-pressed={enableLighting && tier === renderTier}
              onClick={() => { if (!enableLighting) toggleLighting(); setRenderTier(tier) }}>
              {profiles[tier].label}
            </button>
          ))}
        </div>
        <p className="mobile-advice">{enableLighting ? advice[renderTier] : info}</p>
        <button className="setting" role="switch" aria-checked={enableLighting} onClick={toggleLighting}
          onFocus={() => setFocus('高级光影')} onMouseEnter={() => setFocus('高级光影')}>
          高级光影 <i className="switch" />
        </button>
        <fieldset disabled={!enableLighting}>
          <div className="setting" onFocus={() => setFocus('光照时段')} onMouseEnter={() => setFocus('光照时段')}>
            光照时段
            <div className="film-picker" role="group" aria-label="光照时段">
              {(['day', 'sunset'] as const).map(time => (
                <button key={time} className="time-option" aria-pressed={pack.timeOfDay === time}
                  onClick={() => pack.setTimeOfDay(time)}>{time === 'day' ? '白天' : '黄昏'}</button>
              ))}
            </div>
          </div>
          <div className="setting" onFocus={() => setFocus('电影滤镜')} onMouseEnter={() => setFocus('电影滤镜')}>
            电影滤镜
            <div role="group" aria-label="电影滤镜" className="film-picker" onKeyDown={event => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                cycleFilter(event.key === 'ArrowLeft' ? -1 : 1)
              }
            }}>
              <button aria-label="上一款滤镜" onClick={() => cycleFilter(-1)}><ChevronLeft /></button>
              <strong aria-live="polite" key={filmFilter}>{filter.label}</strong>
              <button aria-label="下一款滤镜" onClick={() => cycleFilter(1)}><ChevronRight /></button>
            </div>
          </div>
          <h3>光影微调</h3>
          {tuning.map(({key, label, min, max, step}) => {
            const value = pack[key]
            return (
              <label key={key} className="setting" onMouseEnter={() => setFocus(label)}>
                {label}
                <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
                  style={{ backgroundSize: ((value - min) / (max - min)) * 100 + '% 100%' }}
                  onFocus={() => setFocus(label)}
                  onPointerDown={e => {
                    e.currentTarget.focus({ preventScroll: true })
                    e.currentTarget.setPointerCapture(e.pointerId)
                    setLivePreviewGraphics(true)
                  }}
                  onLostPointerCapture={() => setLivePreviewGraphics(pinned)}
                  onChange={e => change[key](e.currentTarget.valueAsNumber)} />
                <output>{key === 'exposureBoost' ? (value > 0 ? '+' : '') + value.toFixed(2) : Math.round(value * 100) + '%'}</output>
              </label>
            )
          })}
        </fieldset>
        <div className="setting-actions">
          <button onClick={() => viewSpot('grove')}><Camera />林荫路</button>
          <button onClick={() => viewSpot('amber')}><Camera />双至大道</button>
          <button onClick={() => {
            pack.resetPack()
            setRenderTier('balanced')
            if (!enableLighting) toggleLighting()
            setFocus('画质预设')
          }}><RotateCcw />恢复默认</button>
        </div>
      </section>
      <aside>
        <h2>{enableLighting ? focus === '画质预设' ? profile.label : focus : '轻量模式'}</h2>
        <p>{info}</p>
        {enableLighting && <dl>
          <div><dt>阴影贴图</dt><dd>{capture ? '4 × 4096' : profile.shadow.join(' / ')}</dd></div>
          <div><dt>环境遮蔽</dt><dd>{capture ? '24 次采样' : profile.ao ? profile.ao + ' 次采样' : '关闭'}</dd></div>
          <div><dt>抗锯齿</dt><dd>{capture ? 'SMAA + MSAA 4×' : 'SMAA'}</dd></div>
        </dl>}
        {captureUltra && <p>当前网址启用了原始贴图。移除 preset=ultra 并重新载入即可释放额外显存。</p>}
      </aside>
    </div>
  )
}
