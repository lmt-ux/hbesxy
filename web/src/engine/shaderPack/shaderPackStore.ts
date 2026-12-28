import type { TimeOfDay } from '../../domain/scene'
import { create } from 'zustand'

export type FilmFilterId = 'cinema' | 'kodak' | 'amber' | 'tealOrange' | 'pastel' | 'neutral'
import { initialTier, saveTier, type RenderTier } from '../performance/quality'
export type { RenderTier } from '../performance/quality'

export interface FilmFilterMeta {
  id: FilmFilterId
  label: string
  subtitle: string
}

export const FILM_FILTERS: FilmFilterMeta[] = [
  { id: 'cinema', label: '原片', subtitle: '自然高动态 AgX' },
  { id: 'kodak', label: '林间', subtitle: '通透绿意 · 暖光微粒' },
  { id: 'amber', label: '暖阳', subtitle: '暖色高光，压暗阴影' },
  { id: 'tealOrange', label: '冷暖', subtitle: '冷青暗部 · 暖金高光' },
  { id: 'pastel', label: '柔光', subtitle: '低对比度，柔化高光' },
  { id: 'neutral', label: '基础光照', subtitle: '关闭调色与泛光' },
]

interface ShaderPackState {
  // Progressive shader pre-warming status
  prewarmReady: boolean
  contextLost: boolean
  drawAllowed: boolean
  prewarmProgress: number
  prewarmLabel: string
  prewarmDone: number
  prewarmTotal: number

  // Live shader pack controls
  timeOfDay: TimeOfDay
  setTimeOfDay: (time: TimeOfDay) => void
  panelOpen: boolean
  renderTier: RenderTier
  filmFilter: FilmFilterId
  godRayIntensity: number
  roadWetness: number
  exposureBoost: number
  cloudOpacity: number

  setPrewarmStatus: (progress: number, label: string, done: number, total: number) => void
  markPrewarmReady: () => void
  togglePanel: () => void
  setRenderTier: (tier: RenderTier) => void
  setFilmFilter: (filter: FilmFilterId) => void
  setGodRayIntensity: (v: number) => void
  setRoadWetness: (v: number) => void
  setExposureBoost: (v: number) => void
  setCloudOpacity: (v: number) => void
  resetPack: () => void
}

export const useShaderPackStore = create<ShaderPackState>((set) => ({
  prewarmReady: false,
  contextLost: false,
  drawAllowed: false,
  prewarmProgress: 0,
  prewarmLabel: '正在初始化三维光影管线...',
  prewarmDone: 0,
  prewarmTotal: 0,

  timeOfDay: typeof location !== 'undefined' && new URLSearchParams(location.search).get('time') === 'sunset'
    ? 'sunset' : 'day',
  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  panelOpen: false,
  renderTier: initialTier(),
  filmFilter:
    typeof location !== 'undefined' && new URLSearchParams(location.search).get('grade') === 'off'
      ? 'neutral'
      : 'cinema',
  godRayIntensity: 1.0,
  roadWetness: 1.0,
  exposureBoost: 0.0,
  cloudOpacity: 0.88,

  setPrewarmStatus: (prewarmProgress, prewarmLabel, prewarmDone, prewarmTotal) =>
    set({ prewarmProgress, prewarmLabel, prewarmDone, prewarmTotal }),
  markPrewarmReady: () =>
    set({
      prewarmReady: true,
      drawAllowed: true,
      prewarmProgress: 100,
      prewarmLabel: '光影着色器预热完成',
    }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  setRenderTier: (renderTier) => {
    saveTier(renderTier)
    set({ renderTier })
  },
  setFilmFilter: (filmFilter) => set({ filmFilter }),
  setGodRayIntensity: (godRayIntensity) => set({ godRayIntensity }),
  setRoadWetness: (roadWetness) => set({ roadWetness }),
  setExposureBoost: (exposureBoost) => set({ exposureBoost }),
  setCloudOpacity: (cloudOpacity) => set({ cloudOpacity }),
  resetPack: () =>
    set({
      timeOfDay: 'day',
      filmFilter: 'cinema',
      godRayIntensity: 1.0,
      roadWetness: 1.0,
      exposureBoost: 0.0,
      cloudOpacity: 0.88,
    }),
}))
