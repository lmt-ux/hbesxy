import assert from 'node:assert/strict'
import { westPhotos } from '../src/config/westPhotos'
import { parkingGrade, upperDriveGrade, westLevel } from '../src/config/westGrade'
import { terrainService } from '../src/service/terrainService'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'

const colliders = [...CENTRAL_AXIS_COLLIDERS, ...WEST_GATE_COLLIDERS]
const clear = (x: number, z: number) =>
  !colliders.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)

// 1. All 31 inspection cameras clear & grounded
assert.equal(westPhotos.length, 31)
for (const [
  index,
  {
    eye: [x, y, z],
    target,
    fov,
  },
] of westPhotos.entries()) {
  assert(clear(x, z), `Obstructed westPhoto ${index + 1} at (${x}, ${z})`)
  assert(target.every(Number.isFinite), `Invalid target in westPhoto ${index + 1}`)
  assert(Math.abs(y - walk(x, z) - 1.64) < 0.002, `Bad eye height in westPhoto ${index + 1}: ${y} vs ${walk(x, z) + 1.64}`)
  assert(fov > 20 && fov < 90, `Bad fov in westPhoto ${index + 1}: ${fov}`)
}

// 2. Retaining wall elevation differentials
assert(
  parkingGrade(88) > westLevel + 0.9,
  `Expected east parking (${parkingGrade(88)}) > westLevel + 0.9 (${westLevel + 0.9})`,
)
assert(
  upperDriveGrade(45) > parkingGrade(45) + 0.8,
  `Expected upper driving court (${upperDriveGrade(45)}) > parkingGrade(45) + 0.8 (${parkingGrade(45) + 0.8})`,
)

// 3. Continuous walkable path: Zhishan rear road -> 6 concrete steps -> apron -> east parking aisle -> parking lot -> upper terrace
const checkSegment = (x0: number, z0: number, x1: number, z1: number, maxStep = 0.2) => {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 4))
  let prev = walk(x0, z0)
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const z = z0 + ((z1 - z0) * i) / n
    assert(clear(x, z), `Blocked path at (${x.toFixed(2)}, ${z.toFixed(2)})`)
    const cur = walk(x, z)
    assert(Math.abs(cur - prev) < maxStep, `Height jump at (${x.toFixed(2)}, ${z.toFixed(2)}): ${prev} -> ${cur}`)
    prev = cur
  }
}

checkSegment(185, 89.2, 95.2, 89.2)
// 6 concrete steps monotonic drop from 0.12 down to -0.72
let stepPrev = walk(95.2, 89.2)
assert(Math.abs(stepPrev - 0.12) < 0.005)
for (let i = 1; i <= 28; i++) {
  const sx = 95.2 - (2.8 * i) / 28
  assert(clear(sx, 89.2), `Blocked step at x=${sx}`)
  const sy = walk(sx, 89.2)
  assert(sy <= stepPrev + 0.001, `Steps not monotonic at x=${sx}: ${stepPrev} -> ${sy}`)
  stepPrev = sy
}
assert(Math.abs(stepPrev - -0.72) < 0.005)

checkSegment(92.4, 89.2, 84.2, 86.2)
checkSegment(84.2, 86.2, 84.2, 32.8)
checkSegment(84.2, 32.8, 20.0, 32.8)
checkSegment(88.0, 92.0, 60.0, 96.0)

console.log(
  'PASS: 31 westPhoto cameras, retaining wall differentials, rear road, 6 concrete steps, parking & driving routes.',
)
