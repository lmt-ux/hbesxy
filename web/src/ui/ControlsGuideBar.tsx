import { useSceneContext } from '../context/SceneContext'

export function ControlsGuideBar() {
  const { mode, isPointerLocked } = useSceneContext()

  return (
    <div className="glass-card controls-bar">
      {mode === 'god' ? (
        <span>
          <b>上帝视角</b>：左键旋转 · 右键平移 · 滚轮缩放 · <b>WASD</b> 飞行平移 · 按 <b>V</b> 切第一人称
        </span>
      ) : (
        <span>
          <b>第一人称</b>：<b>WASD</b> 行走 · <b>Shift</b> 奔跑 · <b>Space</b> 跳跃 ·{' '}
          {isPointerLocked ? '按 ESC 释放鼠标' : '左键拖拽或双击锁定鼠标转视角'} · 按 <b>V</b> 切上帝视角
        </span>
      )}
    </div>
  )
}
