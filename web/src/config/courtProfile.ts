import { courtCenter } from './courtyard'
// Local survey model for the 16 dorm and the parcel loading court.
// Both stairways have an intermediate landing. Counts and rise are estimates
// from the reverse views 553f4ad6, 988b3721, 6321c44f and eece028f.
export const lowerCourt = -19 * 0.16
export const courtFloor = lowerCourt + 0.12
export const parcelStairZ = -130
export const terraceSteps = { z: courtCenter, width: 5.6, topX: 142.4, footX: 134, count: 19 }
export const courtSteps = { x: 129, width: 5.4, top: -109, foot: -116.6, count: 19 }
export interface Flight {
  start: number
  end: number
  low: number
  high: number
  steps: number
}
export function stairSections(length: number, upper: number, landing: number, count: number): Flight[] {
  const n = Math.floor(count / 2),
    pitch = (length - landing) / count,
    mid = courtFloor + ((upper - courtFloor) * n) / count
  return [
    { start: 0, end: n * pitch, low: courtFloor, high: mid, steps: n },
    { start: n * pitch, end: n * pitch + landing, low: mid, high: mid, steps: 0 },
    { start: n * pitch + landing, end: length, low: mid, high: upper, steps: count - n },
  ]
}
export const courtToLawn = stairSections(
  terraceSteps.topX - terraceSteps.footX,
  0.12,
  2.1,
  terraceSteps.count,
)
export function stepProfile(parts: Flight[], u: number, stepped = false) {
  const p = parts.find((s) => u <= s.end) ?? parts[parts.length - 1]
  if (!p.steps) return p.low
  const t = Math.min(1, Math.max(0, (u - p.start) / (p.end - p.start)))
  return p.low + (p.high - p.low) * (stepped ? Math.ceil(t * p.steps - 1e-8) / p.steps : t)
}
export const parcelBay = { face: 139.74, z: -119, opening: -116.7 }
export const serviceTruck = [128.35, -121.2, 6.35, 2.14] as const
