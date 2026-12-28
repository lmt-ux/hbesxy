import * as Switch from '@radix-ui/react-switch'
import {
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Footprints,
  Gauge,
  Keyboard,
  Ruler,
  Tag,
  Wrench,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { VR_TOUR_URL } from '../../config/campusConfig'
import { useSceneContext } from '../../context/SceneContext'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import { useUiStore } from '../../store/uiStore'
import { cn } from '../cn'

const SHORTCUT_LIST = [
  { keys: ['TAB', 'ESC'], desc: '打开 / 关闭 GTA 6 沉浸主菜单' },
  { keys: ['H'], desc: '切换无 UI 纯净摄影模式' },
  { keys: ['M'], desc: '直达 2.5D 交互式校园全景地图' },
  { keys: ['V'], desc: '上帝鸟瞰 / 第一人称漫游无缝切换' },
  { keys: ['⌘K', 'Ctrl+K'], desc: '唤出苹果风 Spotlight 地标速搜' },
  { keys: ['W A S D'], desc: '步行漫游 / 上帝视角自由飞行平移' },
  { keys: ['Shift'], desc: '第一人称奔跑 / 鸟瞰加速飞行 / 配合点击测距' },
  { keys: ['Space'], desc: '第一人称跳跃' },
]

/**
 * GTA VI System, Controls & Engineering Tools Tab.
 */
export function SystemTab() {
  const [exporting, setExporting] = useState(false)
  const { mode, setMode, showLabels, toggleLabels } = useSceneContext()
  const showPerf = useCampusEditorStore((s) => s.showPerf)
  const showInspector = useCampusEditorStore((s) => s.showInspector)
  const togglePerf = useCampusEditorStore((s) => s.togglePerf)
  const toggleInspector = useCampusEditorStore((s) => s.toggleInspector)
  const closeMenu = useUiStore((s) => s.closeMenu)
  const setPureMode = useUiStore((s) => s.setPureMode)
  const showToast = useUiStore((s) => s.showToast)

  useEffect(() => {
    function done(event: Event) {
      setExporting(false)
      const error = (event as CustomEvent).detail?.error
      if (error) {
        showToast('校园 GLB 导出失败', String(error))
      } else {
        showToast('校园 GLB 导出完成', '可直接导入 Blender 查看')
      }
    }
    window.addEventListener('campus-export-done', done)
    return () => window.removeEventListener('campus-export-done', done)
  }, [showToast])

  return (
    <div className="apple-scroll grid h-full grid-cols-1 gap-4 overflow-y-auto pb-4 lg:grid-cols-12">
      {/* Left Column: Camera Mode + Visual Preferences + Tools */}
      <section className="space-y-4 lg:col-span-7">
        {/* Camera Mode Cards */}
        <div className="liquid-glass rounded-[28px] p-5">
          <div className="mb-3 text-[11px] font-semibold tracking-widest text-[#5ce1e6] uppercase">
            CAMERA PERSPECTIVE
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('god')}
              className={cn(
                'flex flex-col items-start rounded-2xl p-4 text-left transition',
                mode === 'god'
                  ? 'vice-accent-ring bg-white/14'
                  : 'bg-white/[0.04] hover:bg-white/[0.09]',
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5ce1e6]/20 text-[#5ce1e6]">
                <Eye size={20} />
              </div>
              <div className="mt-3 text-[15px] font-bold text-white">上帝鸟瞰视角</div>
              <p className="mt-1 text-[12px] text-white/55">
                自由旋转缩放俯瞰全校格局，支持 WASD 高空飞行平移。
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('first-person')}
              className={cn(
                'flex flex-col items-start rounded-2xl p-4 text-left transition',
                mode === 'first-person'
                  ? 'vice-accent-ring bg-white/14'
                  : 'bg-white/[0.04] hover:bg-white/[0.09]',
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f8c67e]/20 text-[#f8c67e]">
                <Footprints size={20} />
              </div>
              <div className="mt-3 text-[15px] font-bold text-white">第一人称漫游</div>
              <p className="mt-1 text-[12px] text-white/55">
                真实地形碰撞步行体验，支持奔跑、跳跃与双击锁定鼠标视角。
              </p>
            </button>
          </div>
        </div>

        {/* Switches & Engineering Tools */}
        <div className="liquid-glass rounded-[28px] p-5">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-widest text-[#f8c67e] uppercase">
            <Wrench size={13} />
            <span>INTERFACE & ENGINEERING TOOLS</span>
          </div>

          <div className="space-y-2.5">
            {/* 3D Building Labels */}
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/8">
              <div className="flex items-center gap-3">
                <Tag size={16} className="text-[#5ce1e6]" />
                <div>
                  <div className="text-[13px] font-semibold text-white">3D 建筑悬浮标签</div>
                  <div className="text-[11px] text-white/50">在 3D 校园建筑上方显示半透明名称胶囊</div>
                </div>
              </div>
              <Switch.Root
                checked={showLabels}
                onCheckedChange={toggleLabels}
                className={cn(
                  'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors',
                  showLabels ? 'vice-gradient-bg' : 'bg-white/20',
                )}
              >
                <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
              </Switch.Root>
            </div>

            {/* r3f-perf Monitor */}
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/8">
              <div className="flex items-center gap-3">
                <Gauge size={16} className="text-[#f8c67e]" />
                <div>
                  <div className="text-[13px] font-semibold text-white">实时性能监控 (r3f-perf)</div>
                  <div className="text-[11px] text-white/50">显示帧率 FPS、Draw Calls 与显存占用</div>
                </div>
              </div>
              <Switch.Root
                checked={showPerf}
                onCheckedChange={togglePerf}
                className={cn(
                  'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors',
                  showPerf ? 'vice-gradient-bg' : 'bg-white/20',
                )}
              >
                <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
              </Switch.Root>
            </div>

            {/* Action buttons grid */}
            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPureMode(true)}
                className="liquid-card-interactive flex items-center gap-3 rounded-2xl px-4 py-3 text-left"
              >
                <EyeOff size={17} className="shrink-0 text-[#5ce1e6]" />
                <div>
                  <div className="text-[13px] font-semibold text-white">无 UI 纯净模式</div>
                  <div className="text-[11px] text-white/50">隐藏全部界面，沉浸拍照观赏</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleInspector()
                  if (!showInspector) closeMenu()
                }}
                className={cn(
                  'liquid-card-interactive flex items-center gap-3 rounded-2xl px-4 py-3 text-left',
                  showInspector && 'ring-1 ring-[#ff7e67]/65',
                )}
              >
                <Ruler size={17} className="shrink-0 text-[#ff7e67]" />
                <div>
                  <div className="text-[13px] font-semibold text-white">
                    {showInspector ? '关闭模型测距' : '启动精密模型测距'}
                  </div>
                  <div className="text-[11px] text-white/50">Shift + 点击测量两点距离与高差</div>
                </div>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={() => {
                  setExporting(true)
                  showToast('正在打包导出校园 GLB', '请稍候片刻...')
                  window.dispatchEvent(new Event('campus-export'))
                }}
                className="liquid-card-interactive flex items-center gap-3 rounded-2xl px-4 py-3 text-left disabled:opacity-55"
              >
                <Download size={17} className="shrink-0 text-[#f8c67e]" />
                <div>
                  <div className="text-[13px] font-semibold text-white">
                    {exporting ? '正在导出校园模型...' : '导出校园 GLB 模型'}
                  </div>
                  <div className="text-[11px] text-white/50">导出完整 3D 场景用于 Blender 导入</div>
                </div>
              </button>

              <a
                href={VR_TOUR_URL}
                target="_blank"
                rel="noreferrer"
                className="liquid-card-interactive flex items-center gap-3 rounded-2xl px-4 py-3 text-left"
              >
                <ExternalLink size={17} className="shrink-0 text-white/75" />
                <div>
                  <div className="text-[13px] font-semibold text-white">720° 实景全景参考</div>
                  <div className="text-[11px] text-white/50">打开学校官方高清航拍实景</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Right Column: Keyboard Shortcuts Reference */}
      <section className="liquid-glass flex flex-col rounded-[28px] p-5 lg:col-span-5">
        <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold tracking-widest text-[#ff7e67] uppercase">
          <Keyboard size={14} />
          <span>CONTROLS & KEYBINDINGS</span>
        </div>

        <div className="space-y-2.5">
          {SHORTCUT_LIST.map((item) => (
            <div
              key={item.desc}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-white/8"
            >
              <span className="text-[12.5px] text-white/80">{item.desc}</span>
              <div className="flex shrink-0 items-center gap-1">
                {item.keys.map((k) => (
                  <span key={k} className="keycap">
                    {k}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-[11.5px] leading-relaxed text-white/55">
            提示：在第一人称鼠标锁定模式下，首次按 <span className="keycap mx-0.5">ESC</span> 会先释放鼠标光标；随时按{' '}
            <span className="keycap mx-0.5">TAB</span> 可直接呼出主菜单，按{' '}
            <span className="keycap mx-0.5">H</span> 可瞬间进入无 UI 纯净摄影模式。
          </div>
        </div>
      </section>
    </div>
  )
}
