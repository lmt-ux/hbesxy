import { create } from 'zustand'

const STORAGE_KEY = 'hbesxy-camera-settings-v1'

export const BASE_LOOK_SENSITIVITY = 0.0022
export const BASE_DRAG_SENSITIVITY = 0.0036
export const MIN_SENSITIVITY = 0.2
export const MAX_SENSITIVITY = 3.0
export const DEFAULT_SENSITIVITY = 1.0

function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SENSITIVITY
  return Math.round(Math.min(MAX_SENSITIVITY, Math.max(MIN_SENSITIVITY, value)) * 100) / 100
}

function loadSavedSensitivity(): number {
  if (typeof window === 'undefined') return DEFAULT_SENSITIVITY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SENSITIVITY
    const parsed = JSON.parse(raw) as { mouseSensitivity?: unknown }
    if (typeof parsed.mouseSensitivity === 'number') {
      return clampSensitivity(parsed.mouseSensitivity)
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_SENSITIVITY
}

function saveSensitivity(mouseSensitivity: number): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ mouseSensitivity }))
  } catch {
    // Ignore storage write errors
  }
}

interface CameraSettingsState {
  mouseSensitivity: number
  setMouseSensitivity: (value: number) => void
  resetCameraSettings: () => void
}

export const useCameraSettingsStore = create<CameraSettingsState>((set) => ({
  mouseSensitivity: loadSavedSensitivity(),
  setMouseSensitivity: (value) => {
    const next = clampSensitivity(value)
    saveSensitivity(next)
    set({ mouseSensitivity: next })
  },
  resetCameraSettings: () => {
    saveSensitivity(DEFAULT_SENSITIVITY)
    set({ mouseSensitivity: DEFAULT_SENSITIVITY })
  },
}))
