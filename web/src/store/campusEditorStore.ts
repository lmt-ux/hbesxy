import { create } from 'zustand'
import type { XYZ } from '../config/planScale'
import { roundedPoint } from '../service/measurement'

export type End = 'A' | 'B'
type Pins = Record<End, XYZ | null>
interface CampusEditorState {
  exporting: boolean
  showPerf: boolean
  showInspector: boolean
  enablePhysics: boolean
  pins: Pins
  active: End
  dragging: boolean
  togglePerf: () => void
  toggleInspector: () => void
  togglePhysics: () => void
  setActive: (end: End) => void
  setPin: (end: End, at: XYZ) => void
  pickPoint: (at: XYZ) => void
  resetPins: () => void
  setDragging: (value: boolean) => void
}
const cleared = { pins: { A: null, B: null }, active: 'A' as End, dragging: false }
export const useCampusEditorStore = create<CampusEditorState>((set) => ({
  ...cleared,
  exporting: false,
  showPerf: false,
  showInspector: false,
  enablePhysics: false,
  togglePerf: () => set((s) => ({ showPerf: !s.showPerf })),
  toggleInspector: () => set((s) => ({ showInspector: !s.showInspector, dragging: false })),
  togglePhysics: () => set((s) => ({ enablePhysics: !s.enablePhysics })),
  setActive: (active) => set({ active }),
  setDragging: (dragging) => set({ dragging }),
  setPin: (end, at) => set((s) => ({ pins: { ...s.pins, [end]: roundedPoint(at) } })),
  pickPoint: (at) =>
    set((s) => ({ pins: { ...s.pins, [s.active]: roundedPoint(at) }, active: s.active === 'A' ? 'B' : 'A' })),
  resetPins: () => set(cleared),
}))
