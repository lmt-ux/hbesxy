// Photo/video-derived one-storey inner faces. Outer envelopes and second
// storey plan stay where they were; only true ground-level store depth changes.
// The 18–32s path has a 7.3-plan (~8.76 m) wall-to-wall corridor rather than
// the old 13.9-plan gap. The central crossing/lightwell/stair are unchanged.
export type GroundBay = {
  a: number
  b: number
  kind: 'closed' | 'open' | 'display' | 'poster'
  title?: string
  sign?: string
  subtitle?: string
  openFrom?: number
}
export type GroundModule = {
  x0: number
  x1: number
  z0: number
  z1: number
  base: number
  floor: number
  h: number
  dir: -1 | 1
  paint: string
  exteriorGlass?: ('east' | 'south' | 'west' | 'north')[]
  roofDetail?: boolean
  bays: GroundBay[]
}
export const boxInnerFaces = { west: 222.1, east: 229.4 } as const
const { west, east } = boxInnerFaces
export const boxGroundModules: GroundModule[] = [
  // North corner and the two six-plan-long west food units, seen on the right
  // while walking south. The original exterior west wall remains x=209.2.
  { x0: 209.2, x1: west, z0: -147.65, z1: -145.45, base: .62, floor: .62, h: 3.48, dir: 1,
    paint: '#66554a', roofDetail: true, bays: [{ a: -147.50, b: -145.60, kind: 'closed' }] },
  { x0: 209.2, x1: west, z0: -145.5, z1: -139.5, base: .62, floor: .62, h: 3.48, dir: 1,
    paint: '#68594e', exteriorGlass: ['west'], bays: [
      { a: -145.32, b: -141.40, kind: 'poster', title: '香辣拌', sign: '#b82b24' },
      { a: -141.30, b: -139.67, kind: 'open' },
    ] },
  { x0: 209.2, x1: west, z0: -139.5, z1: -133.5, base: .62, floor: .62, h: 3.48, dir: 1,
    paint: '#5f5148', exteriorGlass: ['west'], bays: [
      { a: -139.34, b: -136.10, kind: 'open' },
      { a: -135.95, b: -133.67, kind: 'closed' },
    ] },
  // Three east units: the 17.2s rental door, Badong noodle house, Zhangliang
  // shop, and the unnamed last shop. Text only where the video is legible.
  { x0: east, x1: 240.3, z0: -145.5, z1: -141.5, base: .14, floor: .53, h: 3.8, dir: -1,
    paint: '#726257', exteriorGlass: ['east', 'north'], bays: [
      { a: -145.42, b: -143.82, kind: 'closed', title: '旺铺招租', sign: '#34353a' },
      { a: -143.65, b: -141.62, kind: 'open', title: '巴东羊肉面馆', sign: '#a62723' },
    ] },
  { x0: east, x1: 240.3, z0: -141.45, z1: -137.35, base: .14, floor: .53, h: 3.8, dir: -1,
    paint: '#5f5148', exteriorGlass: ['east'], bays: [
      { a: -141.32, b: -137.52, kind: 'display', openFrom: -138.62, title: '张亮麻辣烫', subtitle: 'ZHANG LIANG', sign: '#1b1d22' },
    ] },
  { x0: east, x1: 240.3, z0: -137.25, z1: -133.15, base: .14, floor: .53, h: 3.8, dir: -1,
    paint: '#63574d', exteriorGlass: ['south'], bays: [{ a: -137.10, b: -133.32, kind: 'closed' }] },
  // South of the genuinely open cross-street. The small western snack annex
  // retains its original outer x>=217.6; it does not erase the west-side ramp.
  { x0: 217.6, x1: west, z0: -124.4, z1: -121.7, base: .23, floor: .62, h: 3.67, dir: 1,
    paint: '#65574d', bays: [{ a: -124.20, b: -121.90, kind: 'closed' }] },
  { x0: 209.2, x1: west, z0: -121.7, z1: -114.7, base: .62, floor: .62, h: 3.48, dir: 1,
    paint: '#65574b', exteriorGlass: ['south', 'west'], bays: [
      { a: -121.55, b: -118.45, kind: 'closed' },
      { a: -118.27, b: -114.86, kind: 'closed' },
    ] },
  { x0: east, x1: 240.1, z0: -124.45, z1: -119.55, base: .14, floor: .53, h: 3.8, dir: -1,
    paint: '#625348', exteriorGlass: ['east'], bays: [
      { a: -124.30, b: -122.15, kind: 'closed' },
      { a: -122.00, b: -119.72, kind: 'closed' },
    ] },
]
// Real shop floors, used only on the actual footprint. Closed doors and walls
// are tested independently by model solids; the open doors are walkable.
export function boxGroundInteriorWalk(x: number, z: number): number | undefined {
  for (const m of boxGroundModules) {
    if (x >= m.x0 && x <= m.x1 && z >= m.z0 && z <= m.z1) return m.floor
  }
}
