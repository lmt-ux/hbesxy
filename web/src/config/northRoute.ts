import { stairSections } from './courtProfile'
import { rearRoadZ } from './courtyard'
import { eastWalk } from './marketPlan'
import type { Point, Footprint } from './sitePlan'

// X/Z are orthophoto units. Elevations and vertical offsets are in metres.
export const northSteps = { foot: 125.5, length: 8.4, width: 4.5, z: -167.5 }
export const northFlights = stairSections(northSteps.length, 0.12, 2.1, 19)

function bend(x: number, z: number, r: number, start: number): Point[] {
  return Array.from({ length: 19 }, (_, i) => {
    const a = start + (Math.PI * i) / 36
    return [x + r * Math.cos(a), z + r * Math.sin(a)]
  })
}
export const lowerLoop: Point[] = [
  [91, -139],
  [91, -150],
  ...bend(98, -155, 7, Math.PI),
  [99, -162],
  [114.8, -162],
  ...bend(115.8, -155, 7, -Math.PI / 2),
  [122.8, -152],
]
export function backLaneZ(x: number) {
  const u = Math.min(1, Math.max(0, (x - 194) / 20))
  return rearRoadZ + (eastWalk.z - rearRoadZ) * u * u * (3 - 2 * u)
}
export const concreteStart = 227
export const graniteLane: Point[] = [
  [137, -159.75],
  [137, -168],
  ...bend(144, -169, 7, Math.PI),
  ...Array.from({ length: 71 }, (_, i): Point => [145 + i, backLaneZ(145 + i)]),
  [concreteStart, eastWalk.z],
]
export const wallLine: Point[] = [
  [82, -160.8],
  [98, -166.78],
  [144, -182],
  [204, -188],
  [255, -188],
]
export const perimeter: Footprint[] = wallLine.slice(1).flatMap(([x, z], i) => {
  const [a, b] = wallLine[i]
  const len = Math.hypot(x - a, z - b),
    n = Math.round(len / 4.4)
  return Array.from({ length: n }, (_, j): Footprint => {
    const u = (j + 0.5) / n
    return [a + (x - a) * u, b + (z - b) * u, len / n, 0.32, Math.atan2(b - z, x - a)]
  })
})
export const divider: Footprint = [216.5, -175.32, 13, 0.32]
export const planeTrees: Point[] = [
  [95, -158],
  [100, -158.3],
  [107, -158.3],
  [114, -158],
  [118.6, -152],
  [89.8, -163.42],
  [99, -165.48],
  [105, -167],
  [112, -167.1],
  [119, -167],
  [116, -170],
  [134, -173.5],
  ...[150, 157, 164, 171, 178, 185, 192, 199, 205].map((x): Point => [x, backLaneZ(x) - 4.25]),
  [229, -175.9],
  [237.1, -175.9],
  [242, -175.9],
  [248, -175.9],
]
export const northObstacles: Footprint[] = [
  ...perimeter,
  [129.7, -161.05, 8.4, 7.9],
  divider,
  [209.92, -166, 1.72, 4.4],
  [255.23, -149.36, 1.52, 12.4],
  [246.48, -151.6, 2.54, 0.88],
  [220, -184, 10, 2.3],
  [221.1, -177.25, 3.5, 1.5],
  [129.7, northSteps.z - 2.48, 8.4, 0.32],
  [129.7, northSteps.z + 2.48, 8.4, 0.32],
  [142, -179, 14, 0.32],
  ...planeTrees.map(([x, z]): Footprint => [x, z, 0.26, 0.26]),
]
