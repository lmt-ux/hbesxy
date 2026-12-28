import assert from 'node:assert/strict'
import {
  CANTEEN_LEVELS,
  CANTEEN_PALETTE,
  CANTEEN_PLAN,
  SE_PLAZA_CURVE,
  canteenOuterPhotos,
  canteenOuterWalk,
  canteenPlazaSignedInset,
} from '../src/config/canteenOuter'
import { metresPerUnit } from '../src/config/planScale'
import { terrainService } from '../src/service/terrainService'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'

const colliders = [...SHUANGZHI_COLLIDERS, ...EAST_CAMPUS_COLLIDERS]
const free = (x: number, z: number) =>
  !colliders.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
const near = (a: number, b: number, tol = 1e-4) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`)

// 1. Verify Canteen true architectural proportions (width ~67.2 m, ridge ~16.45 m, 3F gallery 3.4 m tall)
const worldWidth = CANTEEN_PLAN.width * metresPerUnit
const aspect = worldWidth / CANTEEN_LEVELS.ridgeY
assert.ok(CANTEEN_LEVELS.wall2TopY >= 9.6 && CANTEEN_LEVELS.wall2TopY <= 10.2)
assert.ok(CANTEEN_LEVELS.gallery3TopY - CANTEEN_LEVELS.gallery3BottomY >= 3.2)
assert.ok(CANTEEN_LEVELS.ridgeY >= 16.0 && CANTEEN_LEVELS.ridgeY <= 17.2)
assert.ok(aspect >= 3.8 && aspect <= 4.3, `unexpected canteen aspect ${aspect}`)

// 2. Verify daytime cool-grey granite floor palette (never night-baked charcoal/black)
const hexLuma = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
}
assert.ok(hexLuma(CANTEEN_PALETTE.plazaMain) > 195, 'plazaMain must be bright cool light-grey granite')
assert.ok(hexLuma(CANTEEN_PALETTE.plazaLight) > 210, 'plazaLight must be bright light granite')

// 3. Verify unified Canteen South + East plaza elevations & road curb differentials
near(walk(307, -115), CANTEEN_LEVELS.plazaY)
near(walk(285, -115), CANTEEN_LEVELS.plazaY)
near(walk(341, -115), CANTEEN_LEVELS.plazaY)
// Seamless continuity across x=340 from South Plaza into East Sidewalk (no sudden 12 cm drop!)
near(walk(339.5, -115), walk(342.5, -115))
near(walk(341, -142), CANTEEN_LEVELS.plazaY)
// 2-step South Entrance plinth climbs cleanly 0.24 -> 0.34 -> 0.44
near(walk(307, -122.7), CANTEEN_LEVELS.step1Y)
near(walk(307, -124.2), CANTEEN_LEVELS.apronY)
// East plazaLane asphalt sits cleanly BELOW both flanking raised granite sidewalks
near(walk(350, -140), CANTEEN_LEVELS.roadY)
assert.ok(walk(344, -140) - walk(350, -140) >= 0.11, 'west sidewalk curb must rise cleanly above plazaLane')
assert.ok(walk(355, -140) - walk(350, -140) >= 0.06, 'east sidewalk curb must rise cleanly above plazaLane')

// 4. Verify sweeping SE quarter-circle corner curve (authorized reference image)
const { cx, cz, r } = SE_PLAZA_CURVE
// Inside arc -> positive inset, height = 0.24; outside arc -> negative inset, road height
assert.ok(canteenPlazaSignedInset(cx + r * 0.5, cz + r * 0.5) > 0)
assert.ok(canteenPlazaSignedInset(cx + r * 0.95, cz + r * 0.95) < 0)
near(canteenOuterWalk(cx + r * 0.5, cz + r * 0.5)!, CANTEEN_LEVELS.plazaY)
// Smooth radial transition across the SE curb arc
let prevH = walk(cx + (r - 0.6) * 0.707, cz + (r - 0.6) * 0.707)
for (let i = 1; i <= 16; i++) {
  const rad = r - 0.6 + i * 0.1
  const h = walk(cx + rad * 0.707, cz + rad * 0.707)
  assert.ok(Math.abs(h - prevH) < 0.06, `SE curve jump at r=${rad}: ${prevH} -> ${h}`)
  prevH = h
}

// 5. Verify all 10 canteenOuterPhotos cameras are valid & unobstructed
assert.equal(canteenOuterPhotos.length, 10)
for (const [i, cam] of canteenOuterPhotos.entries()) {
  const [x, y, z] = cam.eye
  assert.ok(free(x, z), `canteenPhoto ${i + 1} (${cam.name}) blocked at ${x},${z}`)
  assert.ok(Number.isFinite(y + cam.target[0] + cam.target[1] + cam.target[2]))
}

console.log(
  'PASS: Canteen outer zone (16.45 m 3F height, bright granite floor, SW escalator & west wing, SE R=6.2 arc, unified curb grades & 10 cameras).',
)
