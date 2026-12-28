import { useEffect } from 'react'
import './survey.css'
import { LevaPanel, useControls, useCreateStore } from 'leva'
import { RotateCcw, X } from 'lucide-react'
import { measureSpan } from '../service/measurement'
import { useCampusEditorStore } from '../store/campusEditorStore'
import type { XYZ } from '../config/planScale'
import { useSceneContext } from '../context/SceneContext'

function Coordinates({ point }: { point: XYZ }) {
  const store = useCreateStore()
  const { active, setPin } = useCampusEditorStore()
  function axis(i: number, label: string) {
    return {
      value: point[i],
      label,
      step: 0.01,
      onChange: (n: number, _: string, context: { initial: boolean }) => {
        if (context.initial || !Number.isFinite(n)) return
        const current = useCampusEditorStore.getState().pins[active]
        if (current && current[i] !== n) {
          const next: XYZ = [...current]
          next[i] = n
          setPin(active, next)
        }
      },
    }
  }
  const [, update] = useControls(
    () => ({ x: axis(0, '东西 X'), y: axis(1, '高度 Y'), z: axis(2, '南北 Z') }),
    { store },
    [active],
  )
  useEffect(() => update({ x: point[0], y: point[1], z: point[2] }), [point, update])
  return <LevaPanel store={store} fill flat hideCopyButton titleBar={false} />
}
export default function SurveyPanel() {
  const { pins, active, setActive, resetPins, toggleInspector } = useCampusEditorStore()
  const { mode, isPointerLocked } = useSceneContext()
  const { A, B } = pins,
    p = pins[active]
  const stats = A && B ? measureSpan(A, B) : null
  return (
    <section className="glass-card survey-panel" aria-label="模型测距">
      <header>
        <strong>模型测距</strong>
        <button className="icon-btn" onClick={resetPins} title="清空测量">
          <RotateCcw size={15} />
        </button>
        <button className="icon-btn" title="关闭测距" onClick={toggleInspector}>
          <X size={16} />
        </button>
      </header>
      <p>
        {mode === 'first-person' && isPointerLocked
          ? '按 Esc 释放鼠标，再选择测点。'
          : '按住 Shift 点击地面、墙面或屋顶，选取 ' + active + ' 点。'}
      </p>
      <div className="end-points">
        {(['A', 'B'] as const).map((end) => (
          <button key={end} aria-pressed={active === end} onClick={() => setActive(end)}>
            {end} · {pins[end] ? '已选' : '待取点'}
          </button>
        ))}
      </div>
      {p && <Coordinates key={active} point={p} />}
      {stats && (
        <dl aria-live="polite">
          {[
            ['水平距离', stats.horizontal],
            ['高差 B − A', stats.rise],
            ['直线距离', stats.length],
            ['坡度', stats.grade],
          ].map(([key, n]) => (
            <div key={key as string}>
              <dt>{key}</dt>
              <dd>{n === null ? '垂直' : Number(n).toFixed(2) + (key === '坡度' ? ' %' : ' m')}</dd>
            </div>
          ))}
        </dl>
      )}
      <small>数值来自模型坐标，可拖动彩色轴微调测点。</small>
    </section>
  )
}
