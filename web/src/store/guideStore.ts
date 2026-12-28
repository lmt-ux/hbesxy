import { create } from 'zustand'
interface Guide {
  tour: number | null
  openMap: boolean
  setTour: (tour: number | null) => void
  toggleMap: () => void
}
export const useGuide = create<Guide>((set) => ({
  tour: null,
  openMap: false,
  setTour: (tour) => set({ tour }),
  toggleMap: () => set((s) => ({ openMap: !s.openMap })),
}))
