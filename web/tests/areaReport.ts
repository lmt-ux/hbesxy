// Coarse area diagnostics, deliberately separate from geometry generation.
// Interiors, basements, gallery voids and cadastral parcels are not surveyed.
import clipping from 'polygon-clipping'
import { annexes, mainLibrary } from '../src/config/axisLevels'
import { metresPerUnit as scale, survey } from '../src/config/planScale'
import {
  Footprint,
  Point,
  block18,
  classroomWings,
  commercialPods,
  dining,
  dorms,
  dormLink,
  gym,
  labBlocks,
  training,
} from '../src/config/sitePlan'

const groups: [number, Footprint[]][] = [
  [13, block18],
  [6, [...Object.values(dorms), ...training.slice(0, 3), ...mainLibrary]],
  [5, [...labBlocks, ...classroomWings(-1), ...classroomWings(1)]],
  [3, [...annexes, ...dining]],
  [2, [dormLink, ...training.slice(4)]],
  [1, [training[3], ...commercialPods, gym]],
]
function polygon([x, z, w, d, a = 0]: Footprint): Point[][] {
  const c = Math.cos(a),
    s = Math.sin(a)
  return [
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ].map(([i, j]): Point => [x + (w * i * c + d * j * s) / 2, z + (d * j * c - w * i * s) / 2]),
  ]
}
function area(ring: Point[]) {
  return (
    Math.abs(
      ring.reduce((sum, [x, z], i) => {
        const [a, b] = ring[(i + 1) % ring.length]
        return sum + x * b - z * a
      }, 0),
    ) *
    0.5 *
    scale ** 2
  )
}
function floorPlate(level: number) {
  const parts = groups.filter(([n]) => n >= level).flatMap(([, blocks]) => blocks.map(polygon))
  const merged = clipping.union(parts[0], ...parts.slice(1))
  return merged.reduce(
    (sum, [outer, ...holes]) => sum + area(outer) - holes.reduce((n, h) => n + area(h), 0),
    0,
  )
}
const estimated = Array.from({ length: Math.max(...groups.map(([levels]) => levels)) }, (_, i) =>
  floorPlate(i + 1),
).reduce((a, b) => a + b)
console.log('Approximate model only, m²:', {
  footprint: Math.round(floorPlate(1)),
  aboveGroundPlates: Math.round(estimated),
  referenceFloorArea: survey.floorArea,
  referenceLand: survey.land,
  siteCoverageIfSameBoundary: ((floorPlate(1) / survey.land) * 100).toFixed(1) + '%',
})
