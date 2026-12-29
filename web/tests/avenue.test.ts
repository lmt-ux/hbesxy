import { avenuePhotos } from '../src/config/northPhotos'
import { parcelStairZ, terraceSteps, courtToLawn, stepProfile } from '../src/config/courtProfile'
import assert from 'node:assert/strict'
import {
  stairs,
  westLevel,
  stairHeight,
  avenueHeight,
  avenueStart,
  avenueEnd,
  courtSteps,
  westGrade,
  walkLift,
} from '../src/config/westGrade'
import { terrainService } from '../src/service/terrainService'
import { buildAvenue } from '../src/scenes/shuangzhiAvenue/avenueGeometry'
import {
  SHUANGZHI_COLLIDERS,
  SHUANGZHI_LANDMARKS,
} from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'

const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' vs ' + expected)
const boxes = [...SHUANGZHI_COLLIDERS, ...CENTRAL_AXIS_COLLIDERS, ...WEST_GATE_COLLIDERS]
function clear(x: number, z: number) {
  assert.ok(
    !boxes.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ),
    'Blocked at ' + x + ', ' + z,
  )
}
for (const l of SHUANGZHI_LANDMARKS) clear(l.viewPoint[0], l.viewPoint[2])
for (const [z] of stairs.lanes) {
  close(walk(stairs.start, z), westLevel + 0.12)
  close(walk(stairs.end, z), 0.12)
  for (let x = stairs.start; x < stairs.end; x += 0.025) {
    clear(x, z)
    const rise = walk(x + 0.025, z) - walk(x, z)
    assert.ok(rise >= -1e-7 && rise <= stairs.riser+1e-6)
    assert.ok(Math.abs(stairHeight(x, true) + 0.12 - walk(x, z)) <= stairs.riser + 0.0001)
  }
}
for (let z = courtSteps.foot; z <= courtSteps.top; z += 0.05) {
  clear(courtSteps.x, z)
  assert.ok(walk(courtSteps.x, z + 0.05) >= walk(courtSteps.x, z) - 0.0001)
}
for (let x = avenueStart; x <= avenueEnd; x += 0.25) {
  for (const z of [-107, -100, -93]) clear(x, z)
  assert.ok(avenueHeight(x + 0.25) >= avenueHeight(x))
  close(walk(x, -100), avenueHeight(x) + 0.115)
}
close(walk(avenueStart, -100), westLevel + 0.115)
close(walk(avenueEnd, -100), 0.115)
for (const {
  eye: [x, y, z],
} of avenuePhotos) {
  clear(x, z)
  assert(Math.abs(y - walk(x, z) - 1.6) < 0.06)
}
for (let i = 0; i <= 100; i++) {
  const u = ((terraceSteps.topX - terraceSteps.footX) * i) / 100
  clear(terraceSteps.footX + u, parcelStairZ)
  close(walk(terraceSteps.footX + u, parcelStairZ), stepProfile(courtToLawn, u, true))
}
for (let z = -32; z >= -150; z -= 0.25) {
  clear(91, z)
  assert(Math.abs(walk(91, z) - walk(91, z - 0.25)) < 0.045)
}
const road = buildAvenue()
for (const [key, geo] of Object.entries(road)) {
  const p = geo.attributes.position
  assert.ok(p.count > 0 && geo.index!.count > 0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i)
    assert.ok(Number.isFinite(x + y + z))
    if (key !== 'face') assert.ok(y > westGrade(x, z) + 0.06, key + ' underground')
    if (key === 'asphalt' && z >= -105.25 && z <= -94.75) close(y, walk(x, z))
    if (key === 'blue' || (key === 'paving' && z < -100)) close(y, avenueHeight(x) + walkLift(x, z < -100))
  }
  geo.dispose()
}
console.log('PASS: west steps, access to 16, avenue and pavement grades, landmarks and collision clearance.')
