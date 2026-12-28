import { Check, Eye, Footprints, MapPinned, MousePointer2, RotateCcw, Tags } from 'lucide-react'
import { useSceneContext } from '../../context/SceneContext'
import {
  DEFAULT_SENSITIVITY,
  MAX_SENSITIVITY,
  MIN_SENSITIVITY,
  useCameraSettingsStore,
} from '../../store/cameraSettingsStore'
import { searchShortcut, useUiStore } from '../../store/uiStore'

const commands = [
  ['锁定游戏视角', '左键单击画面'], ['释放鼠标光标', 'Esc'],
  ['移动 / 飞行', 'W A S D'], ['自由飞行升降', 'E / Q'],
  ['加速', 'Shift'], ['步行时跳跃', 'Space'],
  ['切换视角', 'V'], ['校园地图', 'M'], ['地标搜索', searchShortcut],
  ['纯净模式', 'H'], ['切换菜单栏目', 'Q / E'],
]

export function ControlsTab() {
  const { mode, setMode, showLabels, toggleLabels, overview } = useSceneContext()
  const closeMenu = useUiStore((s) => s.closeMenu)
  const mouseSensitivity = useCameraSettingsStore((s) => s.mouseSensitivity)
  const setMouseSensitivity = useCameraSettingsStore((s) => s.setMouseSensitivity)
  const resetCameraSettings = useCameraSettingsStore((s) => s.resetCameraSettings)

  const sliderFill =
    ((mouseSensitivity - MIN_SENSITIVITY) / (MAX_SENSITIVITY - MIN_SENSITIVITY)) * 100 + '% 100%'

  return (
    <div className="settings apple-scroll">
      <section>
        <h1>视角与控制</h1>
        <h3>漫游方式</h3>
        <button className="setting" onClick={() => setMode('god')} aria-pressed={mode === 'god'}>
          <Eye /> 鸟瞰视角 {mode === 'god' && <span><Check /></span>}
        </button>
        <button className="setting" onClick={() => setMode('first-person')} aria-pressed={mode === 'first-person'}>
          <Footprints /> 第一人称 {mode === 'first-person' && <span><Check /></span>}
        </button>
        <p>
          {mode === 'god'
            ? '单击画面锁定鼠标即可直接转动视角并 WASD / E / Q 自由飞行；按 Esc 释放光标后支持缩放与点击。'
            : '单击画面锁定鼠标即可直接转动视角，WASD 行走、Shift 奔跑、Space 跳跃，按 Esc 释放光标。'}
        </p>

        <h3>鼠标灵敏度</h3>
        <label className="setting">
          <MousePointer2 /> 视角灵敏度
          <input
            type="range"
            aria-label="视角灵敏度"
            min={MIN_SENSITIVITY}
            max={MAX_SENSITIVITY}
            step={0.05}
            value={mouseSensitivity}
            style={{ backgroundSize: sliderFill }}
            onChange={(e) => setMouseSensitivity(e.currentTarget.valueAsNumber)}
          />
          <output>{Math.round(mouseSensitivity * 100)}%</output>
        </label>
        {mouseSensitivity !== DEFAULT_SENSITIVITY && (
          <div className="setting-actions" style={{ marginTop: 10 }}>
            <button type="button" onClick={resetCameraSettings}>
              <RotateCcw /> 恢复默认灵敏度
            </button>
          </div>
        )}

        <h3>校园视图</h3>
        <button className="setting" role="switch" aria-checked={showLabels} onClick={toggleLabels}>
          <Tags /> 地标名称 <i className="switch" />
        </button>
        <button className="setting" onClick={() => { overview(); closeMenu() }}>
          <MapPinned /> 返回全校鸟瞰
        </button>
      </section>
      <aside>
        <h2>键位说明</h2>
        {commands.map(([label, key]) => (
          <div className="binding" key={label}>
            {label}
            <kbd>{key}</kbd>
          </div>
        ))}
      </aside>
    </div>
  )
}
