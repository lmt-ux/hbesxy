import type { Point } from './sitePlan'

// Plan axes are +X east, +Z south. On 03_satellite_library_ruqin_lake_roundabout
// the short neck runs south, then the seating terrace bends back up the east bank.
export const southBasin = { x: 313, z: 29.65, radius: 2.85, neckHalf: 0.72 }
const { x, z, radius, neckHalf } = southBasin
// Overlap the brick liner slightly below the coping, without entering the pool.
const neckStart = z + radius - 0.24
export const terraceStart = 18.6
export const approachStart = 13
const turn = { x: x - neckHalf, z: 24.6, rx: 11.08, rz: 12.25 }
const count = 40
const stepWidth = 0.48
const pathHalf = 1.06
const topHeight = 0.53

// Parallel curves keep the three path bands the same width as they bend
// southwest. Leave the arc on a tangent to meet the existing south walk.
const exitAngle = 1.12
const exitSin = Math.sin(exitAngle)
const exitCos = Math.cos(exitAngle)
export function terracePathX(row: number, offset: number) {
  const d = stepWidth * 2 + pathHalf + offset
  const rx = turn.rx + d, rz = turn.rz + d
  const t = Math.max(0, (row - turn.z) / rz)
  return turn.x + rx * (t < exitSin
    ? Math.sqrt(1 - t * t)
    : exitCos - (t - exitSin) * exitSin / exitCos)
}

// After the curved seats the asphalt path bends west to the three-way
// junction at the library. Offset the kerbs on the same tangents as the trail.
export const southJunction = { left: 295.23, right: 298.77, center: 43.3, half: 1.5, bend: 39.5 }
export function southTurn(t: number, offset: number): Point {
  const { bend, center, right } = southJunction
  const start = terracePathX(bend, offset)
  const x1 = start - 2 * exitSin / exitCos * (turn.rx + stepWidth * 2 + pathHalf + offset)
    / (turn.rz + stepWidth * 2 + pathHalf + offset)
  const end = center + offset
  const u = 1 - t
  return [
    u ** 3 * start + 3 * u * u * t * x1 + 3 * u * t * t * (right + 5) + t ** 3 * right,
    u ** 3 * bend + 3 * u * u * t * (bend + 2) + t * t * (3 - 2 * t) * end,
  ]
}

export function terraceApproach(x: number, z: number, ground: number, lakeLevel: number) {
  if (x < 309 || x > 331 || z <= approachStart || z >= 39) return ground
  const inner = terracePathX(z, -pathHalf)
  const outer = terracePathX(z, pathHalf)
  // Raise only the verge behind the two risers. The path paving is 114 mm
  // above the terrain, flush with the upper step at their shared edge.
  const blend = Math.max(0, Math.min(1, (z - approachStart) / (terraceStart - approachStart), (39 - z) / 1.3,
    1 + (x - inner) / (0.5 * (outer - inner)), 1 + (outer - x) / 3))
  return ground + blend * Math.max(0, lakeLevel + topHeight - 0.114 - ground)
}

// Both retaining faces are set out from the same cross sections as the lawn.
export const southWalls = [
  { from: 15.5, to: 38, x: (z: number) => 329.5 - 0.016 * (z - 18) ** 2 },
  { from: 17, to: 38, x: (z: number) => 335 - 0.008 * (z - 18) ** 2 },
]
const unit = (v: number) => Math.max(0, Math.min(1, v))
export function southBankGrade(x: number, z: number, ground: number, level: number, crest: number) {
  if (x < 298 || x > 343 || z < 13 || z > 62) return ground
  if (z <= 39 && x >= 321) {
    const lower = southWalls[0].x(z), upper = southWalls[1].x(z)
    const blend = Math.min(unit((z - 13) / 4), unit((39 - z) / 2), unit(x - lower + 1))
    const base = level + topHeight - 0.114
    // Coupled to the unchanged lab plateau, not the old sunken lake. Keep
    // two low retaining bands with the remaining rise in the grass beyond.
    const relief = Math.max(0, crest - base)
    const terrace = base + relief * (0.19 * unit((x - lower) / 1.1) + 0.08 * unit((x - lower - 1.1) / 4)
      + 0.22 * unit((x - upper) / 1.1) + 0.51 * unit((x - upper - 1.1) / (342 - upper - 1.1)))
    ground += (terrace - ground) * blend
  }
  if (z > 37 && z < 54) {
    // Roll the lawn up to the lab foundation instead of cutting a straight
    // ramp across the hillside. Keep the low shore clear of the slope.
    const westLimit = 298 + 4 * unit((z - 44.8) / 7)
    const blend = Math.min(unit((x - westLimit) / 4), unit((z - 37) / 4.8), unit((54 - z) / 9.2))
    const lift = topHeight - 0.114
    const edge = 341 - 18.8 * unit((z - 39) / 8)
    const u = unit((x - 315) / (edge - 315))
    const lawn = level + lift * unit((x - 302) / 5) + (crest - level - lift) * u * u * (3 - 2 * u)
    ground += (lawn - ground) * blend
    if (z < 41.8) {
      const verge = Math.min(unit((x - terracePathX(z, -pathHalf) + 2) / 2),
        unit((terracePathX(z, pathHalf) + 2 - x) / 2), unit(z - 37))
      ground += (level + lift - ground) * verge
    }
  }
  // Keep both side-door thresholds level with the floor slab.
  const door = Math.min(unit((x - 317) / 5), unit((z - 41) / 5.5), unit((62 - z) / 4))
  return ground + (crest - ground) * door
}

function outerEdge(offset: number): Point[] {
  const edge: Point[] = [[turn.x + turn.rx + offset, terraceStart]]
  for (let i = 0; i <= count; i++) {
    const angle = i * Math.PI / (2 * count)
    edge.push([
      turn.x + (turn.rx + offset) * Math.cos(angle),
      turn.z + (turn.rz + offset) * Math.sin(angle),
    ])
  }
  return edge
}

const lower = outerEdge(0)
const middle = outerEdge(stepWidth)
const upper = outerEdge(stepWidth * 2)
const deck: Point[] = [
  ...lower,
  [x - neckHalf, neckStart],
  [x + neckHalf, neckStart],
  [x + neckHalf, 34.1],
]
// Round the inside return without closing the water between the ring and the seats.
for (let i = 1; i <= 24; i++) {
  const angle = i * Math.PI / 48
  deck.push([x + neckHalf + 4.84 * Math.sin(angle), 29.26 + 4.84 * Math.cos(angle)])
}
deck.push([318.56, 23.1], [318.7, 22.85], [319.95, 22.45], [320.38, 22.02],
  [320.45, 20.26], [320.64, 19.55], [321.25, 18.92], [322.08, terraceStart])

export const terraceLevels = [
  { outline: deck, height: 0.25 },
  { outline: [...middle, ...lower.slice().reverse()], height: 0.39 },
  { outline: [...upper, ...middle.slice().reverse()], height: topHeight },
]

// Bench fronts follow the inward normal of the terrace. The southern bench
// looks north over the ring, the eastern one looks west across the lake.
export const terraceSeats = [0, 0.45, 1.33].map((angle) => {
  const c = Math.cos(angle), s = Math.sin(angle)
  return {
    x: turn.x + (turn.rx - 1.08) * c,
    z: turn.z + (turn.rz - 1.08) * s - (angle === 0 ? 3.94 : 0),
    yaw: Math.atan2(-c / turn.rx, -s / turn.rz),
  }
})

// The water collider uses horizontal slices. A slice through the neck can
// contain two separate walks, with open water in between them.
function crossings(outline: Point[], row: number, cuts: number[]) {
  cuts.length = 0
  if (row < terraceStart || row >= turn.z + turn.rz + stepWidth * 2) return cuts
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [a, b] = outline[j], [u, v] = outline[i]
    if ((b > row) !== (v > row)) cuts.push(a + (u - a) * ((row - b) / (v - b)))
  }
  return cuts.sort((a, b) => a - b)
}

export function terraceDeckCrossings(row: number) {
  return crossings(deck, row, [])
}

// Reuse the scan buffer for walk-height and planting queries.
const scratch: number[] = []
export function southTerraceHeight(px: number, pz: number) {
  if (px < turn.x || px > turn.x + turn.rx + stepWidth * 2 || pz < terraceStart || pz >= turn.z + turn.rz + stepWidth * 2)
    return undefined
  for (const { outline, height } of terraceLevels) {
    const cuts = crossings(outline, pz, scratch)
    for (let i = 0; i < cuts.length; i += 2) {
      if (px >= cuts[i] && px <= cuts[i + 1]) return height
    }
  }
  return undefined
}
