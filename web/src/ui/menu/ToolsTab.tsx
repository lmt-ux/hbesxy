import { Activity, ArrowUpRight, ChevronRight, Download, Globe2, Ruler, ScanEye } from 'lucide-react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import { useUiStore } from '../../store/uiStore'

export function ToolsTab() {
  const { showInspector, toggleInspector, showPerf, togglePerf, exporting } = useCampusEditorStore()
  const { closeMenu, setPureMode } = useUiStore()
  return (
    <div className="settings apple-scroll">
      <section>
        <h1>校园工具</h1>
        <h3>场景与数据</h3>
        <button className="setting" onClick={() => { toggleInspector(); closeMenu() }}>
          <Ruler />模型测距 <span>{showInspector ? '关闭' : '开始测量'} <ChevronRight /></span>
        </button>
        <button className="setting" role="switch" aria-checked={showPerf} onClick={togglePerf}>
          <Activity />性能监控 <i className="switch" />
        </button>
        <button className="setting" disabled={exporting} onClick={() => window.dispatchEvent(new Event('campus-export'))}>
          <Download />导出校园模型 <span>{exporting ? '正在打包…' : 'GLB'} <ChevronRight /></span>
        </button>
        <h3>沉浸体验</h3>
        <button className="setting" onClick={() => setPureMode(true)}><ScanEye />纯净模式 <span>隐藏界面 <ChevronRight /></span></button>
        <a className="setting" href={VR_TOUR_URL} target="_blank" rel="noreferrer">
          <Globe2 />720° 实景校园 <span>在新窗口打开 <ArrowUpRight /></span>
        </a>
      </section>
      <aside>
        <h2>测量与导出</h2>
        <p>开启测距后，按住 Shift 依次点击场景中的两个位置，查看直线距离、高差和坡度。</p>
        <p>导出的 GLB 文件可在 Blender 中打开。打包完整校园需要一些时间，期间可以继续浏览。</p>
      </aside>
    </div>
  )
}
