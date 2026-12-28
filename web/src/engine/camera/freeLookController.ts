import * as THREE from 'three'

export interface FreeLookOptions {
  /** Radians per CSS pixel while pointer-locked (game mode). */
  sensitivity?: number
  /** Radians per CSS pixel during drag fallback when pointer lock is unavailable. */
  dragSensitivity?: number
  /** Maximum vertical pitch in radians (default ~82°). */
  maxPitch?: number
  /** Exponential smoothing speed (higher = snappier, 0 = raw immediate). */
  smoothing?: number
  /** Ignore single-event mouse spikes above this pixel delta (guards browser lock glitches). */
  maxDeltaPx?: number
  /** Return false to temporarily block locking / looking (e.g. menus or transitions). */
  canControl?: () => boolean
  /** Return false to prevent pointer lock acquisition on click (e.g. Shift+Click tool). */
  canLockOnEvent?: (e: MouseEvent) => boolean
  /** Fires whenever pointer lock state toggles. */
  onLockChange?: (locked: boolean) => void
}

const DEFAULT_MAX_PITCH = THREE.MathUtils.degToRad(82)

/**
 * Framework-agnostic FPS / Free-Fly mouse-look controller.
 *
 * Click once on the canvas to engage Pointer Lock so camera orientation directly follows
 * mouse movement without holding any button (like a 3D game). Press ESC (or call unlock())
 * to release the cursor back to UI interaction.
 */
export class FreeLookController {
  private readonly dom: HTMLElement
  private sensitivity: number
  private dragSensitivity: number
  private readonly maxPitch: number
  private readonly smoothing: number
  private readonly maxDeltaPx: number
  private readonly canControl: () => boolean
  private readonly canLockOnEvent: (e: MouseEvent) => boolean
  private readonly onLockChange?: (locked: boolean) => void

  private locked = false
  private dragging = false
  private targetYaw = 0
  private targetPitch = 0
  private currentYaw = 0
  private currentPitch = 0
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ')

  constructor(dom: HTMLElement, options: FreeLookOptions = {}) {
    this.dom = dom
    this.sensitivity = options.sensitivity ?? 0.0022
    this.dragSensitivity = options.dragSensitivity ?? 0.0036
    this.maxPitch = options.maxPitch ?? DEFAULT_MAX_PITCH
    this.smoothing = options.smoothing ?? 38
    this.maxDeltaPx = options.maxDeltaPx ?? 220
    this.canControl = options.canControl ?? (() => true)
    this.canLockOnEvent = options.canLockOnEvent ?? (() => true)
    this.onLockChange = options.onLockChange

    this.dom.addEventListener('mousedown', this.handleMouseDown)
    window.addEventListener('mouseup', this.handleMouseUp)
    window.addEventListener('mousemove', this.handleMouseMove)
    window.addEventListener('blur', this.handleBlur)
    document.addEventListener('pointerlockchange', this.handlePointerLockChange)
  }

  isLocked(): boolean {
    return this.locked
  }

  isActive(): boolean {
    return this.locked || this.dragging
  }

  /** Dynamically adjust pointer-lock (and optional drag-fallback) radians-per-pixel sensitivity. */
  setSensitivity(sensitivity: number, dragSensitivity?: number): void {
    this.sensitivity = Math.max(0.0001, sensitivity)
    if (dragSensitivity !== undefined) {
      this.dragSensitivity = Math.max(0.0001, dragSensitivity)
    }
  }

  /** Request game-style pointer lock on the canvas. */
  lock(): void {
    if (this.locked || !this.canControl()) return
    try {
      const result = this.dom.requestPointerLock?.() as Promise<void> | undefined
      if (result && typeof result.catch === 'function') {
        result.catch(() => {})
      }
    } catch {
      // Ignore environments where Pointer Lock API is disallowed
    }
  }

  /** Exit pointer lock and return the cursor to normal UI interaction. */
  unlock(): void {
    this.dragging = false
    if (document.pointerLockElement === this.dom) {
      document.exitPointerLock?.()
    }
  }

  /** Snap internal yaw/pitch to match an external Euler (YXZ). */
  syncFromEuler(euler: THREE.Euler): void {
    this.tmpEuler.copy(euler).reorder('YXZ')
    const pitch = THREE.MathUtils.clamp(this.tmpEuler.x, -this.maxPitch, this.maxPitch)
    this.targetYaw = this.currentYaw = this.tmpEuler.y
    this.targetPitch = this.currentPitch = pitch
  }

  /** Snap internal yaw/pitch to match a Three.js camera's current orientation. */
  syncFromCamera(camera: THREE.Camera): void {
    this.tmpEuler.setFromQuaternion(camera.quaternion, 'YXZ')
    this.syncFromEuler(this.tmpEuler)
  }

  /** Advance smooth yaw/pitch interpolation by frame delta (seconds). */
  step(delta: number): void {
    if (this.smoothing <= 0) {
      this.currentYaw = this.targetYaw
      this.currentPitch = this.targetPitch
      return
    }
    const alpha = 1 - Math.exp(-this.smoothing * Math.min(delta, 0.05))
    this.currentYaw += (this.targetYaw - this.currentYaw) * alpha
    this.currentPitch += (this.targetPitch - this.currentPitch) * alpha
  }

  /** Apply smoothed free-look orientation into a target YXZ Euler. */
  applyToEuler(out: THREE.Euler, delta: number): void {
    this.step(delta)
    out.set(this.currentPitch, this.currentYaw, 0, 'YXZ')
  }

  /** Apply smoothed free-look orientation directly to a camera quaternion. */
  applyToCamera(camera: THREE.Camera, delta: number): void {
    this.applyToEuler(this.tmpEuler, delta)
    camera.quaternion.setFromEuler(this.tmpEuler)
  }

  dispose(): void {
    this.unlock()
    this.dom.removeEventListener('mousedown', this.handleMouseDown)
    window.removeEventListener('mouseup', this.handleMouseUp)
    window.removeEventListener('mousemove', this.handleMouseMove)
    window.removeEventListener('blur', this.handleBlur)
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange)
  }

  private readonly handleMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 || !this.canControl()) return
    // Preserve modifier-key tools (e.g. Shift+Click distance ruler)
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return
    if (!this.canLockOnEvent(e)) return

    if (!this.locked) {
      this.dragging = true
      this.lock()
    }
  }

  private readonly handleMouseUp = () => {
    this.dragging = false
  }

  private readonly handleBlur = () => {
    this.dragging = false
  }

  private readonly handleMouseMove = (e: MouseEvent) => {
    if (!this.canControl()) return
    if (!this.locked && !this.dragging) return
    if (Math.abs(e.movementX) > this.maxDeltaPx || Math.abs(e.movementY) > this.maxDeltaPx) return

    const sens = this.locked ? this.sensitivity : this.dragSensitivity
    this.targetYaw -= e.movementX * sens
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - e.movementY * sens,
      -this.maxPitch,
      this.maxPitch,
    )
  }

  private readonly handlePointerLockChange = () => {
    const nowLocked = document.pointerLockElement === this.dom
    if (nowLocked === this.locked) return
    this.locked = nowLocked
    if (!nowLocked) this.dragging = false
    this.onLockChange?.(nowLocked)
  }
}
