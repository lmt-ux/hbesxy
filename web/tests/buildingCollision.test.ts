import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { metresPerUnit } from '../src/config/planScale'
import { terraceLift } from '../src/config/axisLevels'
import { mall } from '../src/config/residenceGrade'
import { canteenLimestoneFootprints, canteenPortalY } from '../src/config/buildingCollisionPlan'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'
import { hall } from '../src/scenes/eastCampus/components/Gymnasium'
import { build as buildLabStreet } from '../src/scenes/eastCampus/components/LabStreet'
import { buildArchitectureDetailKit } from '../src/scenes/shuangzhiAvenue/components/CanteenMainBuilding'
import { indoorMarketGeometry } from '../src/scenes/eastCampus/components/IndoorMarket'
import { addNorthDorm, dormFootprint } from '../src/scenes/eastCampus/components/NorthDormBuilder'
import { Kit } from '../src/engine/siteKit/kitBuilder'
import { registerKitSolids } from '../src/service/modelCollision'
import { blocked, walkMove } from '../src/service/walkCollision'
import { terrainService } from '../src/service/terrainService'

const boxes = [...EAST_CAMPUS_COLLIDERS, ...SHUANGZHI_COLLIDERS, ...CENTRAL_AXIS_COLLIDERS, ...WEST_GATE_COLLIDERS]
const walk = (x: number, z: number, eye?: number) => terrainService.getWalkHeight(x, z, eye)
const near = (a: number, b: number, eps = 1e-5) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`)
const hit = (x: number, z: number, eye = 3.8) => blocked(x, z, walk(x, z, eye), boxes)
function withKit(k: Kit, lift: number, run: () => void) {
  const matrix = new Matrix4().makeScale(metresPerUnit, 1, metresPerUnit)
    .multiply(new Matrix4().makeTranslation(0, lift, 0))
  const cleanup = registerKitSolids(k, matrix)
  try { run() } finally { cleanup() }
}

// The actual north Gymnasium door canopy is open between all four posts;
// its closed glazing, stone piers and building remain solid.
withKit(hall(false), terraceLift, () => {
  assert.equal(hit(434, 32.5), false)
  const p = walkMove(434, 29, 0, 6, 3.8, boxes, walk)
  assert.ok(p[1] > 33.1 && p[1] < 33.45, `gym stopped at ${p[1]}`)
  near(walkMove(...p, 0, 29 - p[1], 3.8, boxes, walk)[1], 29)
  for (const x of [431.75, 436.25, 428.74, 439.26]) assert.ok(hit(x, 31.78), `gym pillar ${x}`)
  assert.ok(hit(434, 33.7) && hit(434, 68), 'gym closed door and body')
})

// Both LabStreet real two-tread stone platforms must raise the foot and
// remain accessible both ways, without permitting entry through closed glazing.
withKit(buildLabStreet(false).l.pieces, terraceLift, () => {
  for (const z of [65.7, 79.3]) near(walk(352, z), 2.06)
  for (const z of [65.5, 79.6]) near(walk(352, z), 2.18)
  for (const z of [65.1, 80.1]) near(walk(352, z), 2.35)
  const north = walkMove(352, 66, 0, -4, 3.8, boxes, walk)
  const south = walkMove(352, 78.5, 0, 5, 3.8, boxes, walk)
  assert.ok(north[1] > 63.4 && north[1] < 63.77, `north laboratory stopped at ${north[1]}`)
  assert.ok(south[1] > 81.24 && south[1] < 81.6, `south laboratory stopped at ${south[1]}`)
  near(walk(...north), 2.35); near(walk(...south), 2.35)
  near(walkMove(...north, 0, 66 - north[1], 3.8, boxes, walk)[1], 66)
  near(walkMove(...south, 0, 78.5 - south[1], 3.8, boxes, walk)[1], 78.5)
  for (const [x, z] of [[352, 62.9], [352, 82.1], [344.8, 62.8], [359.2, 82.2],
    [326, 55], [378, 90], [352, 63.25], [352, 81.75]]) assert.ok(hit(x, z), `lab wall ${x},${z}`)
})

// Canteen's exact stone masses use a shared source with the raw rendered
// meshes. The overhead soffit does not flatten the real portal into a wall.
withKit(buildArchitectureDetailKit(false), 0, () => {
  assert.equal(canteenLimestoneFootprints.length, 15)
  near(walk(307, -128), canteenPortalY)
  near(walk(307, -130.4), canteenPortalY)
  assert.equal(hit(307, -128, 2.2), false)
  const p = walkMove(307, -122, 0, -10, 2.2, boxes, walk)
  assert.ok(p[1] < -130 && p[1] > -130.5, `canteen stopped at ${p[1]}`)
  near(walk(...p), canteenPortalY)
  near(walkMove(...p, 0, -122 - p[1], 2.2, boxes, walk)[1], -122)
  for (const [x, z] of [[303.55, -127.15], [310.45, -127.15], [294.1, -125.62],
    [319.9, -125.62], [289.5, -154], [296, -150], [277, -148.7], [315, -152],
    [307, -135.2], [307, -130.8]]) assert.ok(hit(x, z, 2.2), `canteen stone/door ${x},${z}`)
})

// Keep the commercial arcade's real two aisles open; its isolated central
// kiosk and the rear wall still stop a body, not the canopy overhead.
withKit(indoorMarketGeometry, 0, () => {
  for (const v of [-2.2, -2, -1.65, 1.65, 2, 2.2]) {
    const z = mall.z + v
    near(walkMove(360, z, 46.5, 0, 1.87, boxes, walk)[0], 406.5)
    near(walkMove(406.5, z, -46.5, 0, 1.87, boxes, walk)[0], 360)
  }
  assert.ok(walkMove(360, mall.z, 46.5, 0, 1.87, boxes, walk)[0] < 380)
  assert.ok(hit(407, mall.z + 2, 1.87))
})

// Dorm building bodies, including the actual west extensions of #1/#2.
const k = new Kit()
const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14] as const
for (const id of ids) addNorthDorm(k, id, false)
withKit(k, 0, () => {
  for (const id of ids) {
    const [x, z, w, d] = dormFootprint(id)
    for (const [u, v] of [[x, z], [x - w / 2 + .2, z], [x + w / 2 - .2, z],
      [x, z - d / 2 + .2], [x, z + d / 2 - .2]]) assert.ok(hit(u, v), `dorm ${id} at ${u},${v}`)
  }
  for (const [x, z] of [[449, -161], [449, -148], [545, -148], [449, -114]]) assert.equal(hit(x, z), false)
})
console.log('PASS: actual Gym/Lab/Canteen entrance geometry, two-way steps, closed doors, commercial arcade aisles and 60 dorm body samples.')
