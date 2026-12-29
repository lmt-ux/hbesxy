import assert from 'node:assert/strict'
import {
  dorm15,
  dorm16,
  dorm17,
  courtDepth,
  officeSteps,
  office,
  laneZ,
  laneWidth,
  northWall,
  southWall,
  seats,
  islands,
  courtCenter,
  rearRoadZ,
} from '../src/config/courtyard'
import { charger, chargingRow, eastWalk, streetBeds, marketGroundBounds, marketUpperBounds, sharedMarketBounds, stair, stairRun, terrace, aisleY } from '../src/config/marketPlan'
import { CANTEEN_LEVELS } from '../src/config/canteenOuter'
import { courtToAvenue } from '../src/config/westGrade'
import {
  courtToLawn,
  courtFloor,
  terraceSteps as east,
  courtSteps as south,
  stepProfile,
} from '../src/config/courtProfile'
import { marketWalk, marketPiers, type Footprint } from '../src/config/sitePlan'
import { metresPerUnit as metres } from '../src/config/planScale'
import { terrainService } from '../src/service/terrainService'
import { dormEnvelope } from '../src/scenes/shuangzhiAvenue/components/Dorm151617Compound'
import { accessKit } from '../src/scenes/shuangzhiAvenue/components/CourtAccess'
import { instruments } from '../src/scenes/shuangzhiAvenue/components/CourtyardGarden'
import { marketParking } from '../src/scenes/shuangzhiAvenue/components/MarketWalk'
import { chargingParking, roof } from '../src/scenes/shuangzhiAvenue/components/ChargingCourt'
import { lowerParking } from '../src/scenes/shuangzhiAvenue/components/NorthFrontage'

const close = (a: number, b: number, tolerance = 0.0001) =>
  assert(Math.abs(a - b) < tolerance, a + ' vs ' + b)
function overlap([x, z, w, d]: Footprint, [a, b, h, l]: Footprint) {
  return Math.abs(x - a) < (w + h) * 0.5 - 0.001 && Math.abs(z - b) < (d + l) * 0.5 - 0.001
}
const lane: Footprint = [193, laneZ, 14, laneWidth]
const southern: Footprint = [south.x, (south.top + south.foot) / 2, south.width, south.top - south.foot]
const eastern: Footprint = [(east.topX + east.footX) / 2, east.z, east.topX - east.footX, east.width]
const apron: Footprint = [181, courtCenter, 3.5, courtDepth]
const walkway: Footprint = [
  (eastWalk.from + eastWalk.to) / 2,
  eastWalk.z,
  eastWalk.to - eastWalk.from,
  eastWalk.width,
]
const forbidden = [lane, southern, eastern, officeSteps, apron, walkway]
// The north opening has four risers, a landing and one step up to the path.
for (let i = 0; i < 4; i++)
  close(terrainService.getWalkHeight(205.94 + (i + 0.5) * 0.27, -149), 0.14 + (i + 1) * 0.096)
close(terrainService.getWalkHeight(207.56, -149), 0.524)
close(terrainService.getWalkHeight(208.1, -149), 0.62)
for (const z of [-132.5, -123, -113.5]) {
  for (let i = 0; i <= 8; i++)
    close(terrainService.getWalkHeight(205.94 + 0.22 * i, z), 0.14 + (0.48 * i) / 8)
}
// Trace both directions through the opening. The slab over the cross
// passage must never snap a pedestrian below it up to the terrace.
const marketClear = (x: number, z: number, upper: boolean) =>
  !sharedMarketBounds.concat(upper ? marketUpperBounds : marketGroundBounds)
    .some(b => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
let height = aisleY
for (const direction of [1, -1]) {
  for (let i = -1; i <= stair.count; i++) {
    const step = direction === 1 ? i : stair.count - i - 1
    const x = stair.foot - (step + 0.5) * stairRun
    assert(marketClear(x, stair.z, height + 1.75 >= 4.53))
    const next = terrainService.getWalkHeight(x, stair.z, height + 1.75)
    assert(Math.abs(next - height) < 0.19)
    height = next
  }
  close(height, direction === 1 ? terrace.y : aisleY)
}
for (let x = 210; x < 240; x += 0.05) {
  assert(marketClear(x, -128, false))
  close(terrainService.getWalkHeight(x, -128, 1.98), aisleY)
}
for (let z = -130.5; z < -115; z += 0.05) {
  assert(marketClear(211, z, true))
  close(terrainService.getWalkHeight(211, z, 5.89), terrace.y)
}
assert(!marketClear(215, -121, true))
assert(!marketClear(227, -128, true))
assert(!marketClear(209, -128, true))
assert(!marketClear(218, stair.z - stair.width / 2, false))
close(terrainService.getWalkHeight(208.4, -142), 0.62)
close(terrainService.getWalkHeight(204.98, -142), 0.14)
close(terrainService.getWalkHeight(307, -117), CANTEEN_LEVELS.plazaY)
close(terrainService.getWalkHeight(307, -122.88), CANTEEN_LEVELS.step1Y)
close(terrainService.getWalkHeight(307, -124), CANTEEN_LEVELS.apronY)
const kit = dormEnvelope(false)
close(courtDepth * metres, 36)
close(laneWidth * metres, 4.2)
close((dorm15[0] - dorm15[2] / 2 - dorm16[0] - dorm16[2] / 2) * metres, 35.4)
for (const f of [dorm15, dorm16, dorm17]) {
  assert(kit.walls.some(([x, , z, w, , d]) => x === f[0] && z === f[1] && w === f[2] && d === f[3]))
}
assert(rearRoadZ + 2.5 < dorm17[1] - dorm17[3] / 2)
assert(!overlap(lane, office) && !overlap(lane, dorm17))
for (const [x, , z, r, , rz] of kit.foliage)
  assert(!overlap([x, z, r * 2, rz * 2], lane), 'plant in office lane')
for (const seat of seats) {
  assert(islands.some(({ x, z }) => Math.abs(x - seat[0]) < 2.1 && Math.abs(z - seat[1]) < 0.8))
  assert(seat[0] + seat[2] / 2 < 171.5)
  assert(seat[1] - seat[3] / 2 > northWall + 4 && seat[1] + seat[3] / 2 < southWall - 4)
}
for (const parking of [marketParking, chargingParking, lowerParking]) {
  for (const [x, y, z, r] of parking.wheels) {
    const footprint: Footprint = [x, z, 0.49, 0.49]
    assert(!forbidden.some((f) => overlap(footprint, f)), 'wheel obstruction ' + x + ' ' + z)
    // Coaxial metal hubs sit above the ground. Check tire contact only.
    if (r > 0.2) close(y - r, terrainService.getWalkHeight(x, z), 0.033)
  }
}
for (const [parts, along] of [
  [courtToLawn, true],
  [courtToAvenue, false],
] as const) {
  close(parts[0].low, courtFloor)
  assert(parts[1].steps === 0 && parts[1].high === parts[1].low)
  assert(parts[0].steps + parts[2].steps === 19)
  for (let u = 0.002; u < parts[2].end; u += 0.023) {
    const x = along ? east.footX + u : south.x,
      z = along ? east.z : south.foot + u
    const tread = accessKit.paving.find(
      ([a, , b, w, , d]) => Math.abs(a - x) < w / 2 + 0.000001 && Math.abs(z - b) < d / 2 + 0.000001,
    )
    assert(tread)
    close(tread[1] + tread[4] / 2, stepProfile(parts, u, true), 0.0001)
    close(terrainService.getWalkHeight(x, z), stepProfile(parts, u, true))
    assert(terrainService.getHeight(x, z) < tread[1] + tread[4] / 2)
  }
}
for (let z = -139; z < -109; z += 0.125) {
  const grade =
    (terrainService.getWalkHeight(91, z + 0.125) - terrainService.getWalkHeight(91, z)) / (0.125 * metres)
  assert(grade >= 0 && grade < 0.08)
}
// North end looking south (+Z) has +X on the viewer's left.
// Facing the canteen (+X) has -Z on the viewer's left.
roof.computeBoundingBox()
assert(roof.boundingBox!.min.x > marketWalk.x + marketWalk.halfWidth)
assert(roof.boundingBox!.max.z < eastWalk.z - eastWalk.width / 2)
assert(!marketPiers.some((p) => overlap(p, chargingRow)))
assert(!streetBeds.some((p) => overlap(p, walkway)))
assert(chargingParking.wheels.length > 0)
for (const [x, , z] of chargingParking.wheels)
  assert(Math.abs(x - charger.x) < charger.span / 2 && Math.abs(z - charger.z) < charger.depth / 2)
assert(instruments().attributes.position.array.every(Number.isFinite))
console.log(
  'PASS: model wall gaps, two split stairs, 4.2m shrub-free lane, tree seats, wheel clearance, canopy orientation.',
)
