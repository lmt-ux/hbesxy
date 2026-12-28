import {
  Download,
  ExternalLink,
  Eye,
  Footprints,
  Gauge,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Tag,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { VR_TOUR_URL } from '../config/campusConfig'
import { useSceneContext } from '../context/SceneContext'
import { useCampusEditorStore } from '../store/campusEditorStore'
import { useShaderPackStore } from '../engine/shaderPack/shaderPackStore'

export function TopToolbar() {
  const [exporting, setExporting] = useState(false)
  useEffect(() => {
    function done(event: Event) {
      setExporting(false)
      const error = (event as CustomEvent).detail?.error
      if (error) window.alert('校园导出失败，请稍后重试。' + error)
    }
    window.addEventListener('campus-export-done', done)
    return () => window.removeEventListener('campus-export-done', done)
  }, [])
  const { mode, showLabels, enableLighting, setMode, toggleLabels, toggleLighting } =
    useSceneContext()
  const showPerf = useCampusEditorStore((s) => s.showPerf)
  const showInspector = useCampusEditorStore((s) => s.showInspector)
  const togglePerf = useCampusEditorStore((s) => s.togglePerf)
  const toggleInspector = useCampusEditorStore((s) => s.toggleInspector)
  const shaderPanelOpen = useShaderPackStore((s) => s.panelOpen)
  const toggleShaderPanel = useShaderPackStore((s) => s.togglePanel)

  return (
    <div className="hud-top-right">
      <div className="glass-card pill-group">
        <button
          className={`pill-btn ${mode === 'god' ? 'active' : ''}`}
          onClick={() => setMode('god')}
          title="上帝鸟瞰视角 (快捷键 V)"
        >
          <Eye size={15} />
          <span>上帝视角</span>
        </button>
        <button
          className={`pill-btn ${mode === 'first-person' ? 'active' : ''}`}
          onClick={() => setMode('first-person')}
          title="第一人称漫游 (快捷键 V)"
        >
          <Footprints size={15} />
          <span>第一人称</span>
        </button>
      </div>

      <div className="glass-card pill-group">
        <button
          className={`icon-pill ${showLabels ? 'active' : ''}`}
          onClick={toggleLabels}
          title="显示/隐藏 3D 建筑标签"
        >
          <Tag size={15} />
        </button>
        <button
          className={`icon-pill ${enableLighting ? 'active' : ''}`}
          onClick={toggleLighting}
          title={enableLighting ? '关闭高画质光影（切换轻量模式）' : '开启高画质光影与后处理'}
        >
          <Sparkles size={15} />
        </button>
        <button
          className={`icon-pill ${shaderPanelOpen ? 'active' : ''}`}
          onClick={toggleShaderPanel}
          title="打开极致光影包与电影级滤镜调校面板"
        >
          <SlidersHorizontal size={15} />
        </button>
        <div className="divider" />
        <button
          className={`icon-pill ${showInspector ? 'active' : ''}`}
          onClick={toggleInspector}
          title="测量两点距离和高差（Shift + 点击）"
        >
          <Ruler size={15} />
        </button>
        <button
          className={`icon-pill ${showPerf ? 'active' : ''}`}
          onClick={togglePerf}
          title="开启/关闭实时性能监控 (r3f-perf)"
        >
          <Gauge size={15} />
        </button>
        <button
          className={`icon-pill ${exporting ? 'active' : ''}`}
          disabled={exporting}
          title={exporting ? '正在导出校园模型' : '导出校园 GLB，可在 Blender 中导入'}
          onClick={() => {
            setExporting(true)
            window.dispatchEvent(new Event('campus-export'))
          }}
        >
          <Download size={15} />
        </button>
      </div>

      <a href={VR_TOUR_URL} target="_blank" rel="noreferrer" className="glass-card vr-link-btn">
        <ExternalLink size={14} />
        <span>720° 实景参考</span>
      </a>
    </div>
  )
}
