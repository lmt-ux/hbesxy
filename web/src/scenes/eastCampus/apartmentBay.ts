import { terrainService } from '../../service/terrainService'

// Model footprint for the narrow parking bay between the retaining face and the lane.
export const apartmentBay = { wallX: 444.72, laneX: 446.15, from: -124, to: -91.4 }
export const bayLevel = (z: number) => terrainService.getHeight(apartmentBay.laneX, z) + 0.12
export function apartmentBayCut(x: number, z: number, y: number) {
  const { wallX, laneX, from, to } = apartmentBay
  // The terrain vertex buffer stores Float32 coordinates at these breakpoints.
  const tolerance = 0.001
  if (x < wallX - tolerance || x > laneX + tolerance || z < from - tolerance || z > to + tolerance) return y
  return Math.min(y, bayLevel(z) - 0.09)
}
