import type { Polygon, MultiPolygon } from 'polygon-clipping'
import type { Point } from '../../config/sitePlan'
import { clipPolygons2D } from '../../service/planarGeometry'
import { arc, gate, quarterTurn, offset, riverside, sides, surveyCurve } from './gatePlan'

const { cx, outer, inner, streetX, serviceX, passage, approachX } = gate
const rect = (x: number, z: number, a: number, b: number): Polygon => [
  [
    [x, z],
    [a, z],
    [a, b],
    [x, b],
  ],
]
const strip = (a: Point[], b: Point[]): Polygon => [[...a, ...b.slice().reverse()]]
const ribbon = (path: Point[], start: number, end: number) => strip(offset(path, start), offset(path, end))
const union = (p: Polygon, ...rest: Polygon[]) => clipPolygons2D('union', p, ...rest)
const cut = (p: Polygon | MultiPolygon, ...rest: (Polygon | MultiPolygon)[]) =>
  clipPolygons2D('difference', p, ...rest)

// Sweep from the eastbound tangent of the northern bend back to the gate.
// Preserve cross-sections at the gate and both crossings.
const ease = (t: number) => t * t * (3 - 2 * t)
const bendSteps = 40
const section = (d: number, shift = 0): Point[] => [
  ...Array.from({ length: bendSteps + 1 }, (_, i): Point => {
    const t = i / bendSteps
    // Ease across the 65 cm kerb separating the eastbound blue lane.
    const r = 16 - d - shift * (1 - ease(t))
    return [20.25 - r * Math.sin(t * quarterTurn), -84 - r * Math.cos(t * quarterTurn)]
  }),
  [4.25 + d, -42],
  ...Array.from({ length: 25 }, (_, i): Point => [4.25 + (approachX - 4.25) * ease(i / 24) + d, -41 + i]),
  [approachX + d, 20],
  ...Array.from({ length: 15 }, (_, i): Point => [approachX + d + 3 * ease(i / 14), 21 + i]),
]
export const approach = section(0)
const band = (u: number, v: number) => strip(section(u), section(v))
const northEdge = (d: number) => section(d).filter(([, z]) => z <= -19)
export const blueEdge = section(5.25, 0.65)
export const outerEdge = section(-5.25, -0.65)
const fillet = (s: number): Point[] => [
  ...surveyCurve(
    [
      [-8, s * 10.7],
      [-6, s * 8.85],
      [-3.5, s * passage],
    ],
    8,
  ),
  [2, s * passage],
  ...surveyCurve(
    [
      [2, s * passage],
      [4, s * 8.9],
      [5.3, s * 11.8],
    ],
    8,
  ),
]
const throat = strip(fillet(1), fillet(-1))
const loop = strip(arc(inner), arc(outer))
const mainRoad = rect(streetX - 8, -180, streetX + 8, 140)
const serviceRoad = rect(serviceX - 3.8, -93, cx, 140)
const junctions = [rect(streetX, -95, cx, -80), rect(streetX, 83, cx, 95)]
const island: Polygon = [
  [
    [-3.65, -4.85],
    [-0.8, -4.85],
    ...Array.from({ length: 33 }, (_, i): Point => {
      const a = (Math.PI * i) / 32
      return [-0.8 + 4 * Math.sin(a), -4.85 * Math.cos(a)]
    }),
    [-3.65, 4.85],
  ],
]

export const publicRoads = union(mainRoad, serviceRoad, ...junctions, ribbon(riverside, -6, 6))
const carriageway = cut(
  clipPolygons2D(
    'union',
    publicRoads,
    loop,
    throat,
    band(-5.25, 5.25),
    rect(7.75, 35, 18.25, 93),
    rect(13, 87, 88, 93),
  ),
  island,
)
const track = strip(
  blueEdge.filter(([, z]) => z <= 25),
  section(7.85, 0.65).filter(([, z]) => z <= 25),
)
const grass = cut(
  union([arc(inner - gate.wallWidth)], rect(22.5, -17.5, 88, 17.5), [
    [
      [13, -42],
      [18, -25],
      [88, -25],
      [88, -82],
      [13, -82],
    ],
  ]),
  track,
  carriageway,
)
const paths = union(
  strip(arc(outer), arc(40.8)),
  rect(-6, -21, 9, 21),
  strip(section(-9.05, 0.15), section(-5.25)),
  strip(section(7.85, 0.65), section(10)),
  rect(4, 35, 7.75, 80),
  rect(18, -25, 88, 25),
  rect(cx, -80, cx + 2.4, 83),
  ribbon(riverside, 6, 8),
  rect(streetX - 11, -180, streetX - 8, 140),
  ...sides.map((s) => rect(streetX + 8, s * 30 - 2, serviceX - 3.8, s * 30 + 2)),
)
const paving = cut(paths, carriageway, track, grass, island, rect(18.25, 25, 88, 87))
const roadPaint = union(
  band(4.89, 5.03),
  ...Array.from({ length: 5 }, (_, i) => rect(10, -13.55 + i * 6, 10.115, -10.8 + i * 6)),
  ...sides.flatMap((s) => [
    ...Array.from({ length: 34 }, (_, i) =>
      rect(streetX + s * 4, -178 + i * 9, streetX + s * 4 + 0.14, -174 + i * 9),
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      rect(5.6 + i * 1.06, s * 18 - 1.55, 6.12 + i * 1.06, s * 18 + 1.55),
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      rect(cx - 2.3, s * 29.75 - 4.25 + i, cx + 0.8, s * 29.75 - 3.77 + i),
    ),
  ]),
  ribbon(riverside.slice(5), -5.68, -5.53),
  ribbon(riverside.slice(5), 5.53, 5.68),
  strip(arc(inner + 0.46), arc(inner + 0.58)),
  ...sides.map((s) =>
    strip(arc(outer - 0.55, s * 0.34, s * quarterTurn, 42), arc(outer - 0.41, s * 0.34, s * quarterTurn, 42)),
  ),
  ...Array.from({ length: 17 }, (_, i) => {
    const a = -1.485 + i * 0.18
    return strip(arc(29.68, a, a + 0.079, 4), arc(29.82, a, a + 0.079, 4))
  }),
  ...sides.map((s) => rect(-0.4, s * 6.55 - 1.43, -0.16, s * 6.55 + 1.43)),
  strip(northEdge(-5.02), northEdge(-4.88)),
)
const yellow = union(
  ribbon(riverside.slice(5), -0.09, 0.09),
  ...sides.map((s) => rect(streetX + s * 0.16 - 0.065, -180, streetX + s * 0.16 + 0.065, 140)),
  strip(northEdge(-0.09), northEdge(0.09)),
)
export const surfaces = {
  carriageway,
  paving,
  grass,
  track: clipPolygons2D('union', track),
  island: clipPolygons2D('union', island),
  white: roadPaint,
  gold: yellow,
}
