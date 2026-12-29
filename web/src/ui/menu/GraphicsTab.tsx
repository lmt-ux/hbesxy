import { rangeKeys, rangeOptions } from '../../engine/performance/viewRange'
import { EnvironmentPanel } from './EnvironmentPanel'
import { Sun, Camera, ChevronLeft, ChevronRight, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSceneContext } from '../../context/SceneContext'
import { LIGHT_VIEWS } from '../../engine/camera/cameraViews'
import { aoSamplesFor, captureUltra, mirrorWidth, profiles, tiers, type RenderTier } from '../../engine/performance/quality'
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
] as const

export function GraphicsTab() {
  const { enableLighting, toggleLighting, setMode, flyTo, clearSelected } = useSceneContext()
  const { closeMenu, livePreviewGraphics, setLivePreviewGraphics } = useUiStore()
  const pack = useShaderPackStore()
  const { renderTier, filmFilter, setFilmFilter, setRenderTier } = pack
  const [environmentOpen, setEnvironmentOpen] = useState(false)
  const [focus, setFocus] = useState('画质预设')
  const [pinned, setPinned] = useState(livePreviewGraphics)
  const profile = profiles[renderTier]
  const capture = captureUltra && renderTier === 'ultra'
  const actualAo = aoSamplesFor(renderTier, pack.qualityPressure, capture)
  const mirror = mirrorWidth(renderTier, pack.qualityPressure, captureUltra)
  const [buffer, setBuffer] = useState('…')
  useEffect(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-engine]')
    if (!canvas) return
    const read = () => setBuffer(canvas.width + ' × ' + canvas.height)
    read()
    const observer = new MutationObserver(read)
    observer.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] })
    return () => observer.disconnect()
  }, [])
  const filterIndex = FILM_FILTERS.findIndex(f => f.id === filmFilter)
  const filter = FILM_FILTERS[filterIndex]
  function cycleFilter(direction: number) {
    setFilmFilter(FILM_FILTERS[(filterIndex + direction + FILM_FILTERS.length) % FILM_FILTERS.length].id)
  }
  const change = {
    exposureBoost: pack.setExposureBoost, godRayIntensity: pack.setGodRayIntensity,
  }

  function viewSpot(view: keyof typeof LIGHT_VIEWS) {
    const [eye, target] = LIGHT_VIEWS[view]
    if (!enableLighting) toggleLighting()
    if (view !== 'lake') pack.setTimeOfDay(view === 'amber' ? 'sunset' : 'day')
    setMode('god')
    clearSelected()
    flyTo([...eye], [...target], [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]])
    closeMenu()
  }

  const info = focus === '渲染距离' ? '控制第一人称能看到的最远距离。调低可减少远景绘制，鸟瞰始终保留 2200 米。'
    : focus === '细节距离' ? '决定树木、花草、车辆和建筑细部在多远开始简化。100% 为原有距离。'
    : focus === '动态分辨率' ? '根据负载调整画面分辨率、倒影和环境遮蔽。关闭后使用当前画质的固定分辨率。'
    : !enableLighting ? '轻量模式保留基础照明，关闭级联阴影与后期处理。选择画质预设即可重新开启。'
    : focus === '高级光影' ? '使用级联阴影和电影后期处理。关闭后进入轻量模式，适合图形性能受限的设备。'
    : focus === '光照时段' ? '白天看林间透光与树荫，黄昏看雨后的路面倒影与低角度日照。'
    : focus === '自动曝光' ? '进出树荫时平滑调整明暗。对比不同光照的亮度时可关闭，曝光补偿仍可用。'
    : focus === '电影滤镜' ? filter.subtitle
    : tuning.find(t => t.label === focus)?.hint ?? advice[renderTier]

  if (environmentOpen) return <EnvironmentPanel onBack={()=>{
    setEnvironmentOpen(false)
    setLivePreviewGraphics(pinned)
  }}/>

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
        <button className="open-light" onClick={()=>{
          setEnvironmentOpen(true)
          setLivePreviewGraphics(true)
        }}>
          <Sun/>环境与光照
          <span>方位 {pack.lighting.azimuth}° · 高度 {pack.lighting.elevation}°</span>
          <ChevronRight/>
        </button>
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
        <button className="setting" role="switch" aria-checked={pack.dynamicResolution} disabled={!enableLighting || captureUltra}
          onClick={()=>pack.setDynamicResolution(!pack.dynamicResolution)}
          onFocus={()=>setFocus('动态分辨率')} onMouseEnter={()=>setFocus('动态分辨率')}>
          动态分辨率 <i className="switch" />
        </button>
        <h3>第一人称视距</h3>
        {rangeKeys.map(key=>{
          const { label, min, max, step, unit } = rangeOptions[key]
          const value = pack[key]
          return <label key={key} className="setting" onMouseEnter={()=>setFocus(label)}>
            {label}
            <input type="range" aria-label={label} min={min} max={max} step={step}
              value={value} aria-valuetext={value+unit}
              style={{backgroundSize: ((value-min)/(max-min))*100+'% 100%'}}
              onFocus={()=>setFocus(label)}
              onPointerDown={event=>{
                event.currentTarget.setPointerCapture(event.pointerId)
                setLivePreviewGraphics(true)
              }}
              onLostPointerCapture={()=>setLivePreviewGraphics(pinned)}
              onChange={event=>pack.setViewRange(key,event.currentTarget.valueAsNumber)}/>
            <output>{value}{unit}</output>
          </label>
        })}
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
          <button type="button" className="setting" role="switch" aria-checked={pack.autoExposure}
            onClick={()=>pack.setAutoExposure(!pack.autoExposure)}
            onFocus={()=>setFocus('自动曝光')} onMouseEnter={()=>setFocus('自动曝光')}>
            自动曝光 <i className="switch" />
          </button>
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
          <button onClick={() => viewSpot('lake')}><Camera />湖畔</button>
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
          <div><dt>主画面像素</dt><dd>{buffer}</dd></div>
          <div><dt>湖面倒影</dt><dd>{mirror} × {Math.round(mirror * .625)}</dd></div>
          <div><dt>环境遮蔽</dt><dd>{actualAo ? actualAo + ' 次采样' : '关闭'}</dd></div>
          <div><dt>抗锯齿</dt><dd>{capture ? 'SMAA + MSAA 4×' : 'SMAA'}</dd></div>
        </dl>}
        {captureUltra && <p>当前网址启用了原始贴图。移除 preset=ultra 并重新载入即可释放额外显存。</p>}
      </aside>
    </div>
  )
}
