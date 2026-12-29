import { northLanding, section, northTip, southTip, decks, deckHalfAt, deckX } from '../../config/lakePlan'
import { terraceDeckCrossings, terraceSeats } from '../../config/southTerrace'
import { shore } from '../../config/axisLevels'
import { bounds } from '../../config/sitePlan'
import { pavilionPierCenters, pavilionBaseSize, pavilionFurniture, pavilionPoint, pavilionTrees, northPavilion } from '../../config/northPavilionPlan'

// Continuous 45-degree zig-zag brick arcade enclosing the courtyard on West, North, and South.
const westRun = 30 / 7
const zHalf = 15.0
const step = (zHalf * 2) / 8 // 3.75 plan units along axis -> 5.3033 m bay width at 45°
export const arcadeBayWidth = step * Math.SQRT2
export const arcade: [number, number, number][] = []
export const arcadeVertices: [number, number][] = []

function addZigZag(pts: [number, number][]) {
  for (const pt of pts) arcadeVertices.push(pt)
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const yaw = Math.atan2(-(bz - az), bx - ax)
    arcade.push([(ax + bx) / 2, (az + bz) / 2, yaw])
  }
}

// Seven portals leave the central route through the opening between two piers.
const fold = Math.sqrt(arcadeBayWidth ** 2 - westRun ** 2) / 2
const westPts: [number, number][] = Array.from({ length: 8 }, (_, i) => [
  348 + (i % 2 ? -fold : fold),
  -zHalf + i * westRun,
])
addZigZag(westPts)

// North wing: 6 V-folds (12 bays) joining the NW corner at 90° and running east.
const northPts: [number, number][] = Array.from({ length: 13 }, (_, i) => [
  westPts[0][0] + i * step,
  i % 2 === 1 ? -zHalf + step : -zHalf,
])
addZigZag(northPts.slice(0))

// South wing: 6 V-folds (12 bays) joining the SW corner symmetrically.
const southPts: [number, number][] = Array.from({ length: 13 }, (_, i) => [
  westPts[7][0] + i * step,
  i % 2 === 1 ? zHalf + step : zHalf,
])
addZigZag(southPts)

// Alternate recessed corners, viewed from inside the courtyard.
export const courtyardBenchPosts = [0, 4, 8].flatMap(i => [northPts[i + 2], southPts[i + 3]])

// Deduplicate shared corner vertices so each miter post builds once cleanly.
export const uniqueArcadeVertices: [number, number][] = []
for (const [vx, vz] of arcadeVertices) {
  if (!uniqueArcadeVertices.some(([ox, oz]) => Math.hypot(ox - vx, oz - vz) < 0.01)) {
    uniqueArcadeVertices.push([vx, vz])
  }
}

// Slice the shoreline outside the bridge so the walk controller cannot descend into water.
const water: ReturnType<typeof bounds> = []
for (let z = northTip; z < southTip; z += 0.25) {
  const mid = z + 0.125
  if (Math.abs(mid) <= shore.bridgeHalf) continue
  const left = section(mid, 1),
    right = section(mid, 2)
  const deck = decks.find((d) => d.from <= mid && d.to >= mid)
  const add = (minX: number, maxX: number) => {
    if (maxX > minX) water.push({ minX, maxX, minZ: z - 0.001, maxZ: z + 0.251 })
  }
  if (mid <= northLanding.edge) continue
  if (mid <= northLanding.end) add(left, Math.min(right, northLanding.inner))
  else if (deck) {
    const x = deckX(deck, mid)
    add(left, Math.min(right, x - deckHalfAt(deck,mid) + 0.14))
    add(Math.max(left, x + deckHalfAt(deck,mid) - 0.14), right)
  } else {
    // Only the low slab projects over water. The narrow south neck and the
    // eastern deck must leave the channel between them impassable.
    const cuts = terraceDeckCrossings(mid)
    let edge = left
    for (let i = 0; i < cuts.length; i += 2) {
      add(edge, Math.min(right, cuts[i]))
      edge = Math.max(edge, cuts[i + 1])
    }
    add(edge, right)
  }
}
export const waterfrontColliders = [
  ...water,
  ...Object.values(pavilionTrees).flatMap(({x,z})=>bounds([x,z,.25,.25])),
  ...pavilionPierCenters.flatMap(([x,z])=>bounds([x,z,pavilionBaseSize.width,pavilionBaseSize.depth,northPavilion.yaw])),
  ...Object.values(pavilionFurniture).flatMap(({u,v,width,depth})=>
    bounds([...pavilionPoint(u,v),width,depth,northPavilion.yaw])),
  ...terraceSeats.flatMap(({ x, z, yaw }) => bounds([x, z, 1.82, 0.54, yaw])),
  ...bounds([300.68, -30, 0.12, 14.12]),
  ...arcade.flatMap(([x, z, a]) =>
    [-2.18, 2.18].flatMap((u) => bounds([x + u * Math.cos(a), z - u * Math.sin(a), 0.72, 0.78, a])),
  ),
  ...[-1, 1].flatMap((s) =>
    bounds([(shore.bridgeStart + shore.bridgeEnd) / 2, s * 3.25, shore.bridgeEnd - shore.bridgeStart, 0.33]),
  ),
]
