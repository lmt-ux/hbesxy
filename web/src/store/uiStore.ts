import { create } from 'zustand'

export const MENU_TABS = [
  { id: 'map', label: '地图', en: 'MAP' },
  { id: 'explore', label: '探索', en: 'EXPLORE' },
  { id: 'graphics', label: '画质', en: 'GRAPHICS' },
  { id: 'controls', label: '控制', en: 'CONTROLS' },
  { id: 'tools', label: '工具', en: 'TOOLS' },
] as const
export type MenuTab = (typeof MENU_TABS)[number]['id']
export const searchShortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

export interface ToastNotice {
  id: number
  title: string
  subtitle?: string
}

interface UiState {
  menuOpen: boolean
  activeTab: MenuTab
  spotlightOpen: boolean
  pureMode: boolean
  livePreviewGraphics: boolean
  toast: ToastNotice | null

  openMenu: (tab?: MenuTab) => void
  closeMenu: () => void
  toggleMenu: (tab?: MenuTab) => void
  setActiveTab: (tab: MenuTab) => void
  cycleTab: (dir: 1 | -1) => void

  setSpotlightOpen: (open: boolean) => void
  toggleSpotlight: () => void

  setPureMode: (pure: boolean) => void
  togglePureMode: () => void

  setLivePreviewGraphics: (active: boolean) => void
  showToast: (title: string, subtitle?: string) => void
  clearToast: () => void
}

let toastTimer: number | null = null
let toastSeq = 0

export const useUiStore = create<UiState>((set, get) => ({
  menuOpen: false,
  activeTab: 'map',
  spotlightOpen: false,
  pureMode: false,
  livePreviewGraphics: false,
  toast: null,

  openMenu: (tab) => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.()
    }
    set((s) => ({
      menuOpen: true,
      toast: null,
      livePreviewGraphics: false,
      spotlightOpen: false,
      pureMode: false,
      activeTab: tab ?? s.activeTab,
    }))
  },

  closeMenu: () => set({ menuOpen: false, livePreviewGraphics: false }),

  toggleMenu: (tab) => {
    const s = get()
    if (s.menuOpen && (!tab || s.activeTab === tab)) s.closeMenu()
    else s.openMenu(tab)
  },

  setActiveTab: (activeTab) => set({ activeTab, livePreviewGraphics: false }),

  cycleTab: (dir) => {
    const idx = MENU_TABS.findIndex((t) => t.id === get().activeTab)
    const next = (idx + dir + MENU_TABS.length) % MENU_TABS.length
    set({ activeTab: MENU_TABS[next].id, livePreviewGraphics: false })
  },

  setSpotlightOpen: (spotlightOpen) => {
    if (spotlightOpen && document.pointerLockElement) {
      document.exitPointerLock?.()
    }
    set((s) => ({
      spotlightOpen,
      pureMode: spotlightOpen ? false : s.pureMode,
    }))
  },

  toggleSpotlight: () => {
    const next = !get().spotlightOpen
    get().setSpotlightOpen(next)
  },

  setPureMode: (pureMode) => {
    set({
      pureMode,
      menuOpen: pureMode ? false : get().menuOpen,
      spotlightOpen: pureMode ? false : get().spotlightOpen,
      livePreviewGraphics: false,
    })
    if (pureMode) {
      get().showToast('无 UI 纯净模式', '按 H 键或轻触屏幕顶部恢复界面')
    } else {
      get().showToast('已恢复校园界面', '按 H 可再次进入纯净模式')
    }
  },

  togglePureMode: () => get().setPureMode(!get().pureMode),

  setLivePreviewGraphics: (livePreviewGraphics) => set({ livePreviewGraphics }),

  showToast: (title, subtitle) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer)
    const id = ++toastSeq
    set({ toast: { id, title, subtitle } })
    toastTimer = window.setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null })
    }, 2400)
  },

  clearToast: () => {
    if (toastTimer !== null) window.clearTimeout(toastTimer)
    set({ toast: null })
  },
}))
