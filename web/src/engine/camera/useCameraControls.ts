import { useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { CAMERA_CONFIG } from '../../config/campusConfig'
import type { CameraMode } from '../../domain/camera'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import {
  BASE_DRAG_SENSITIVITY,
  BASE_LOOK_SENSITIVITY,
  useCameraSettingsStore,
} from '../../store/cameraSettingsStore'
import { useUiStore } from '../../store/uiStore'
import { FreeLookController } from './freeLookController'

interface ControlHookParams {
  gl: THREE.WebGLRenderer
  camera: THREE.Camera
  mode: CameraMode
  euler: MutableRefObject<THREE.Euler>
  velocityY: MutableRefObject<number>
  isGrounded: MutableRefObject<boolean>
  isTransitionActive: () => boolean
  setPointerLocked: (locked: boolean) => void
  onPointerUnlock?: () => void
}

/**
 * Thin React adapter wiring keyboard input and the decoupled FreeLookController
 * to the campus camera rig.
 */
export function useCameraControls({
  gl,
  camera,
  mode,
  euler,
  velocityY,
  isGrounded,
  isTransitionActive,
  setPointerLocked,
  onPointerUnlock,
}: ControlHookParams) {
  const keys = useRef<Record<string, boolean>>({})
  const freeLookRef = useRef<FreeLookController | null>(null)
  const modeRef = useRef(mode)
  modeRef.current = mode
  const unlockCbRef = useRef(onPointerUnlock)
  unlockCbRef.current = onPointerUnlock

  useEffect(() => {
    const isUiBlocking = () => {
      const ui = useUiStore.getState()
      return ui.menuOpen || ui.spotlightOpen
    }

    const initialScale = useCameraSettingsStore.getState().mouseSensitivity
    const controller = new FreeLookController(gl.domElement, {
      sensitivity: BASE_LOOK_SENSITIVITY * initialScale,
      dragSensitivity: BASE_DRAG_SENSITIVITY * initialScale,
      canControl: () =>
        !isUiBlocking() && !isTransitionActive() && !useCampusEditorStore.getState().dragging,
      onLockChange: (locked) => {
        if (locked) {
          if (modeRef.current === 'first-person') controller.syncFromEuler(euler.current)
          else controller.syncFromCamera(camera)
        } else {
          unlockCbRef.current?.()
        }
        setPointerLocked(locked)
      },
    })
    freeLookRef.current = controller

    const unsubCameraSettings = useCameraSettingsStore.subscribe((state) => {
      controller.setSensitivity(
        BASE_LOOK_SENSITIVITY * state.mouseSensitivity,
        BASE_DRAG_SENSITIVITY * state.mouseSensitivity,
      )
    })

    const unsubUi = useUiStore.subscribe((state) => {
      if (state.menuOpen || state.spotlightOpen) {
        keys.current = {}
        controller.unlock()
      }
    })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (isUiBlocking()) return
      keys.current[e.code] = true
      if (e.code === 'Space' && modeRef.current === 'first-person' && isGrounded.current && !isTransitionActive()) {
        velocityY.current = CAMERA_CONFIG.jumpVelocity
        isGrounded.current = false
      }
    }

    const onBlur = () => {
      keys.current = {}
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }

    window.addEventListener('blur', onBlur)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    return () => {
      unsubCameraSettings()
      unsubUi()
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      controller.dispose()
      freeLookRef.current = null
    }
  }, [gl, camera, euler, velocityY, isGrounded, isTransitionActive, setPointerLocked])

  return { keys, freeLookRef }
}
