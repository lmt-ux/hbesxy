import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { SelectedLandmark } from '../domain/campus'
import { CameraMode, TeleportTarget } from '../domain/camera'
import { useUiStore } from '../store/uiStore'

interface SceneContextValue {
  mode: CameraMode
  showLabels: boolean
  enableLighting: boolean
  isPointerLocked: boolean
  selectedItem: SelectedLandmark | null
  teleportTarget: TeleportTarget | null
  overview: () => void

  setMode: (m: CameraMode) => void
  toggleLabels: () => void
  toggleLighting: () => void
  setPointerLocked: (locked: boolean) => void

  selectLandmark: (landmark: SelectedLandmark, autoFly?: boolean) => void
  clearSelected: () => void
  flyTo: (
    position: [number, number, number],
    lookAt: [number, number, number],
    aerialOffset?: [number, number, number],
  ) => void
}

const SceneContext = createContext<SceneContextValue | null>(null)

export function SceneProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<CameraMode>('god')
  const [showLabels, setShowLabels] = useState(false)
  const [enableLighting, setEnableLighting] = useState(
    () => new URLSearchParams(location.search).get('quality') !== 'low',
  )
  const [isPointerLocked, setPointerLocked] = useState(false)
  const [selectedItem, setSelectedItem] = useState<SelectedLandmark | null>(null)
  const [teleportTarget, setTeleportTarget] = useState<TeleportTarget | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const ui = useUiStore.getState()
      if (ui.menuOpen || ui.spotlightOpen) return
      if (e.code === 'KeyV') {
        setMode((prev) => (prev === 'god' ? 'first-person' : 'god'))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const flyTo = useCallback(
    (
      position: [number, number, number],
      lookAt: [number, number, number],
      aerialOffset?: [number, number, number],
    ) => {
      setTeleportTarget((prev) => ({
        position,
        lookAt,
        aerialOffset,
        seq: (prev?.seq ?? 0) + 1,
      }))
    },
    [],
  )

  const selectLandmark = useCallback(
    (landmark: SelectedLandmark, autoFly = false) => {
      setSelectedItem(landmark)
      if (autoFly) {
        flyTo(landmark.viewPoint, landmark.position, landmark.aerialOffset)
      }
    },
    [flyTo],
  )

  const clearSelected = useCallback(() => setSelectedItem(null), [])
  const toggleLabels = useCallback(() => setShowLabels((v) => !v), [])
  const toggleLighting = useCallback(() => setEnableLighting((v) => !v), [])

  const overview = useCallback(() => {
    setMode('god')
    setSelectedItem(null)
    setTeleportTarget((prev) => ({
      position: [0, 0, 0],
      lookAt: [0, 0, 0],
      seq: (prev?.seq ?? 0) + 1,
      overview: true,
    }))
  }, [])
  const value = useMemo<SceneContextValue>(
    () => ({
      mode,
      showLabels,
      enableLighting,
      isPointerLocked,
      selectedItem,
      teleportTarget,
      overview,
      setMode,
      toggleLabels,
      toggleLighting,
      setPointerLocked,
      selectLandmark,
      clearSelected,
      flyTo,
    }),
    [
      mode,
      showLabels,
      enableLighting,
      isPointerLocked,
      selectedItem,
      teleportTarget,
      overview,
      toggleLabels,
      toggleLighting,
      selectLandmark,
      clearSelected,
      flyTo,
    ],
  )

  return <SceneContext.Provider value={value}>{children}</SceneContext.Provider>
}

export function useSceneContext() {
  const ctx = useContext(SceneContext)
  if (!ctx) throw new Error('useSceneContext must be used inside SceneProvider')
  return ctx
}
