import { CatmullRomCurve3, Vector3 } from 'three'
import type { Footprint, Point } from '../../config/sitePlan'

// Units in the campus plan. The gate axis, lawn, north bend and parking
// are tie points on 00/01 and 00/16. Heights are estimates from 01_west_gate.
export const gate = {
  cx: -39,
  inner: 25,
  outer: 34.5,
  wallWidth: 1.55,
  wallAngle: 0.39,
  pavilionZ: 14.5,
  depth: 6.2,
  width: 5.6,
  passage: 8.2,
  galleryRadius: 41,
  galleryStart: 0.433,
  galleryEnd: 0.91,
  approachX: 10,
  streetX: -57,
  serviceX: -43,
}
export const treeRow = [26, 38, 50, 62, 74, 84]
export const sides = [-1, 1] as const
export const quarterTurn = Math.PI / 2
export const polar = (r: number, a: number): Point => [gate.cx + r * Math.cos(a), r * Math.sin(a)]
export function arc(r: number, from = -quarterTurn, to = quarterTurn, n = 96): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n))
}
export function surveyCurve(points: Point[], count: number): Point[] {
  return new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
    .getSpacedPoints(count)
    .map((p) => [p.x, p.z])
}
// Left offset in XZ. The same vertices define adjacent ribbons.
export function offset(line: Point[], amount: number): Point[] {
  return line.map(([x, z], i) => {
    const [u, v] = line[Math.max(0, i - 1)],
      [a, b] = line[Math.min(line.length - 1, i + 1)]
    const s = amount / Math.hypot(a - u, b - v)
    return [x - (b - v) * s, z + (a - u) * s]
  })
}
export function segments(line: Point[], width: number): Footprint[] {
  return line.slice(1).map(([a, b], i) => {
    const [x, z] = line[i]
    return [(x + a) / 2, (z + b) / 2, Math.hypot(a - x, b - z), width, Math.atan2(z - b, a - x)]
  })
}
// The exterior junction is on Jinlong Avenue, west of the campus boundary.
export const riverside = surveyCurve(
  [
    [gate.streetX, -87],
    [-43, -90],
    [-29, -101],
    [12, -133],
    [68, -163],
    [141, -190],
    [218, -212],
    [260, -218],
    [281, -218],
  ],
  112,
)
import { wallLine as northBoundary } from '../../config/northRoute'
export const fenceLines = sides.map((side) => {
  const start = polar(gate.galleryRadius, side * gate.galleryEnd)
  if (side === 1) return surveyCurve([start, [-23, 39], [-20, 53], [-2, 79], [5, 96], [19, 101]], 23)
  // Tie into an inward offset of the public road, leaving a planted verge.
  const verge = offset(riverside, 10.5).filter(([x]) => x >= -20 && x < 80)
  return [
    ...surveyCurve([start, [-30, -43], [-34, -63], [-32, -82], verge[0]], 20).slice(0, -1),
    ...verge,
    northBoundary[0],
  ]
})
export const galleryLines = sides.map((s) =>
  arc(gate.galleryRadius, s * gate.galleryStart, s * gate.galleryEnd, 12),
)
// Shorten the collision chords where the masonry meets the service road.
export const wallLine = arc(gate.inner - gate.wallWidth / 2, -quarterTurn + 0.015, quarterTurn - 0.015, 64)
export const gateFootprints: Footprint[] = [
  ...sides.flatMap((s): Footprint[] => [
    [0, s * gate.pavilionZ, gate.depth, gate.width],
    [0, s * (gate.passage + 0.27), 4.3, 0.45],
  ]),
  [-1.65, 0, 3.5, 9.36],
  ...segments(wallLine, gate.wallWidth),
  ...fenceLines.flatMap((line) => segments(line, 0.34)),
  ...galleryLines.flatMap((line) =>
    line.filter((_, i) => i % 3 === 0).map(([x, z]): Footprint => [x, z, 0.64, 0.64]),
  ),
]
