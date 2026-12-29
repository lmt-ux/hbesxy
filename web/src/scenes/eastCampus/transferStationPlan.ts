import { terrainService } from '../../service/terrainService'

// The arrow marks the verge north of the 10/11 entrance, inside the bend
// where the apartment return lane meets the campus north perimeter road.
export const station = { x: 623.4, z: -203.0, width: 18.0, depth: 9.45, floor: 0.36 }
export const stationApron = { left: 600.5, right: 634.98, north: -209.9, south: -190.4 }

// Like the dormitory façades, the loading doors face south (+Z).
// The back-left corner stays planted while the forecourt opens out west
// of the two bays for sorting and vehicle manoeuvres.
export const stationYard = [
  [stationApron.left, -201.6],
  [603.1, -205.8],
  [611.4, stationApron.north],
  [stationApron.right, stationApron.north],
  [stationApron.right, stationApron.south],
  [602.2, stationApron.south],
  [stationApron.left, -192.1],
] as [number, number][]

export const stationRampStart = station.z + station.depth / 2 + 0.52

export function stationPavingHeight(x: number, z: number) {
  const ramp = Math.max(0, Math.min(1, (z - stationRampStart) / (stationApron.south - stationRampStart)))
  const edge = terrainService.getHeight(x, stationApron.south) + 0.111
  return station.floor * (1 - ramp) + edge * ramp
}

export function transferStationTerrain(x: number, z: number, original: number) {
  const { left, right, north, south } = stationApron
  const precision = 0.001
  if (x < left - precision || x > right + precision || z < north - precision || z > south + precision)
    return original
  return Math.min(original, stationPavingHeight(x, z) - 0.031)
}
