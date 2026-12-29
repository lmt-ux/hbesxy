import { lakeSteps } from '../src/config/lakePlan'
import {
  northPavilionWalk, northPavilionFloor, pavilionPoint, pavilionPierCenters, pavilionBaseSize,
  pavilionBay, pavilionBedStart, pavilionFurniture, pavilionBridgeJoin, pavilionJoinX,
} from '../src/config/northPavilionPlan'
import { tours } from '../src/config/tours'
import { dormPlaces } from '../src/config/residences'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { local, world, metresPerUnit as scale } from '../src/config/planScale'
import { arcadeY, bridgeHeight, bridgeWalkHeight, library, shore } from '../src/config/axisLevels'
import {
  dorms,
  dormLink,
  gym,
  exhibitPoint,
  displayPanels,
  slope,
  labBlocks,
  ring,
  block18,
  Footprint,
  Point,
} from '../src/config/sitePlan'
import { terrainService } from '../src/service/terrainService'
import { descentTop,descentCurveEnd,descentCenterX,descentRoadY,gymSouthRoadY,gymSouthTeeX } from '../src/config/southCampusRoadPlan'
import { WEST_GATE_LANDMARK, WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'
import {
  SHUANGZHI_LANDMARKS,
  SHUANGZHI_COLLIDERS,
} from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { CENTRAL_AXIS_LANDMARKS, CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { EAST_CAMPUS_LANDMARKS, EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { arcade } from '../src/scenes/eastCampus/waterfrontPlan'
const landmarks = [
  WEST_GATE_LANDMARK,
  ...SHUANGZHI_LANDMARKS,
  ...CENTRAL_AXIS_LANDMARKS,
  ...EAST_CAMPUS_LANDMARKS,
]
const boxes = [
  ...WEST_GATE_COLLIDERS,
  ...CENTRAL_AXIS_COLLIDERS,
  ...SHUANGZHI_COLLIDERS,
  ...EAST_CAMPUS_COLLIDERS,
]
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
const hit = (x: number, z: number) => boxes.find((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
const near = (a: number, b: number, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b)
function clear(x: number, z: number) {
  const box = hit(x, z)
  assert.ok(!box, 'blocked ' + x + ',' + z + ' by ' + JSON.stringify(box))
}
assert.equal(new Set(landmarks.map((p) => p.id)).size, landmarks.length)
for (const l of landmarks) {
  const [x, y, z] = l.viewPoint
  clear(x, z)
  const [a, b, c] = world([x, y, z])
  near(local(a), x)
  near(local(c), z)
  near(y, b)
  assert.ok(Number.isFinite(walk(x, z)))
}
const osm = JSON.parse(readFileSync('src/data/osmCampus.json', 'utf8'))
const loop = osm.roads.find(
  (r: any) =>
    r.points.length > 3 && r.points[0][0] === r.points.at(-1)[0] && r.points[0][1] === r.points.at(-1)[1],
)
const anchor = loop.points[0][0]
for (const [i, id] of [
  [1, 1289585603],
  [6, 1289585597],
  [10, 1289585598],
]) {
  const dx = osm.buildings.find((b: any) => b.osmId === id).centroid[0] - anchor
  near((dorms[i][0] - ring[0]) * scale, dx, 5)
}
const ids = [
  1289585603, 1289585604, 1289585605, 1289585601, 1289585600, 1289585597, 1289585595, 1289585602, 1289585599,
  1289585598, 1289585596,
]
function checkMapped(f: Footprint, id: number) {
  const actual = osm.buildings.find((b: any) => b.osmId === id).area
  const estimated = f[2] * f[3] * scale ** 2
  near(estimated / actual, 1, 0.051)
}
ids.forEach((id, index) => checkMapped(dorms[index + 1], id))
checkMapped(dorms[14], 1289585594)
checkMapped(labBlocks[0], 1289585606)
checkMapped(labBlocks[1], 1289585607)
function gap(a: Footprint, b: Footprint) {
  return (
    Math.max(Math.abs(a[0] - b[0]) - (a[2] + b[2]) / 2, Math.abs(a[1] - b[1]) - (a[3] + b[3]) / 2) * scale
  )
}
for (const [i, a] of Object.entries(dorms))
  for (const [j, b] of Object.entries(dorms)) if (i !== j) assert.ok(gap(a, b) >= 7.9, i + '/' + j)
for (const n of [12, 13]) near(gap(dorms[n], dormLink), 0)
assert.ok(gap(gym, labBlocks[0]) > 30)
assert.ok(gap(labBlocks[0], labBlocks[1]) >= 22)
assert.ok(displayPanels.every(({ center: [x, z] }) => x > 196 && z < -36))
for (let i = 0; i < 82; i += 0.125) {
  for (const side of [-2, 0, 2]) clear(...exhibitPoint(i, side))
}
for (let z = -91; z < -31; z += 0.25) clear(191, z)
const route = (points: Point[]) => {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [a, b] = points[i]
    const n = Math.ceil(Math.hypot(a - x, b - z) * 10)
    let h = walk(x, z)
    for (let j = 1; j <= n; j++) {
      const u = x + ((a - x) * j) / n,
        v = z + ((b - z) * j) / n
      clear(u, v)
      const next = terrainService.getWalkHeight(u, v, h + 1.64)
      assert.ok(Math.abs(next - h) < 0.2, 'jump at ' + u + ',' + v + ' ' + h + ' to ' + next)
      h = next
    }
  }
}
route([
  [8, 0],
  [118, 0],
  [128, -7],
  [145, -7],
  [156, 0],
  [233, 0],
])
route([
  [191, -31],
  [251, -89],
  [250, -100],
  [250, -111],
  [260, -115],
  [260, -133],
  [251, -133],
  [251, -128],
  [202, -128],
  [202, -154.25],
  [178, -154.25],
])
route([
  [240, -100],
  [251, -100],
  [251, -109],
  [270, -109],
  [292, -117],
  [307, -117],
  [307, -122],
])
route([
  [260, -113],
  [260, -187],
  [344, -187],
  [344, -218],
])
route([
  [277, 0],
  [469, 0],
])
route([
  [348, -127],
  [399, -127],
])
route([
  [gymSouthTeeX,117],
  [gymSouthTeeX,descentTop],
  ...Array.from({length:20},(_,i)=>{const z=descentTop+(descentCurveEnd-descentTop)*(i+1)/20;return [descentCenterX(z),z] as Point}),
  [383, 211],
  [344, 221],
  [334, 225],
  [341, 247],
  [355, 247],
  [355, 254],
])
route([
  [391,22],
  [391,105],
  [391,117],
  [322.4,117],
  [316,117],
])
for (const s of [-1, 1])
  route([
    [256, s * 63],
    [256, s * 34],
  ])
for (let x = 121; x < 145; x++) assert.ok(Math.abs(walk(x + 1, -171) - walk(x, -171)) / scale < 0.09)
route([
  [295, 43.3],
  [316, 43.3],
  [316, 109],
])
// The old southwest pier is now the approach to the lakeside path.
clear(331,-81)
for (const [x,z] of pavilionPierCenters) assert(hit(x,z), 'pavilion pier lost its collision')
for (const {u,v} of Object.values(pavilionFurniture)) assert(hit(...pavilionPoint(u,v)))
const {bench,desk,lamp}=pavilionFurniture
assert(bench.width < 2*pavilionBay.u-pavilionBaseSize.width)
assert(desk.v < bench.v && bench.v < lamp.v)
assert.equal(northPavilionFloor(...pavilionPoint(lamp.u,lamp.v)), undefined)
const [roadPierX,roadPierZ]=pavilionPoint(pavilionBay.u,pavilionBay.v)
assert(northPavilionWalk.minX-roadPierX>2 && northPavilionWalk.minX-roadPierX<2.5)
assert(roadPierZ < pavilionBedStart && pavilionBedStart-roadPierZ < 1.1)
for (let u=-2.1;u<2.1;u+=.08) clear(...pavilionPoint(u,0))
for (let v=-2.5;v<.45;v+=.08) clear(...pavilionPoint(0,v))
for (let z=pavilionBridgeJoin.north;z<pavilionBridgeJoin.south;z+=.1) clear(pavilionJoinX(z),z)
const lakeDormWalkX=(northPavilionWalk.minX+northPavilionWalk.maxX)/2
route([
  [311, -85],
  [311, -87.3],
  [lakeDormWalkX, -87.3],
  [lakeDormWalkX, -26],
  [343, -26],
  [469, -26],
])
for (const [x, z] of block18) near(terrainService.getHeight(x, z), -slope.drop)
// The north approach is level through the former stair and up to the side doors.
for (const z of [-68, -55, -51, -46, -37, -29]) near(walk(256, z), library.base)
for (const x of [244, 268]) near(walk(x, -37), library.base)
near(walk(221, 0), library.base)
near(walk(233, 0), library.y)
near(walk(286, 0), shore.level + 0.15)
near(walk(311.5,0),bridgeWalkHeight(311.5,0))
near(walk(328, 0), shore.level + 0.15)
near(walk(343, 0), arcadeY)
near(walk(348, 0) - walk(328, 0), lakeSteps.count * lakeSteps.riser - 0.01)
assert.ok(hit(311.5, -16) && hit(311.5, 16))
assert.equal(arcade.filter(([x]) => x === 348).length, 7)
// Video-aligned T now starts on the 2.0074m south road at x403, not
// the old x383 cliff. Preserve the original lower basin datum and check
// every metre of the actual curved route rather than the obsolete chord.
near(walk(gymSouthTeeX,descentTop),gymSouthRoadY(gymSouthTeeX,descentTop))
near(walk(gymSouthTeeX,descentTop),2.0074)
near(walk(slope.x,slope.bottom),-11.41)
near(walk(gymSouthTeeX,descentTop)-walk(slope.x,slope.bottom),13.4174)
for(let z=descentTop;z<slope.bottom-.25;z+=.25){
 const next=Math.min(z+.25,slope.bottom),x=descentCenterX(z),u=descentCenterX(next)
 const a=walk(x,z),b=walk(u,next)
 near(a,descentRoadY(z))
 assert.ok(a>b&&((a-b)/(Math.hypot(next-z,u-x)*scale))<.185,'invalid curved descent '+z)
}
console.log(
  'PASS:',
  landmarks.length,
  'destinations, map scale, building gaps, display walk, gates, plaza, campus roads, bridge and stairs.',
)
for (const p of dormPlaces) clear(p.viewPoint[0], p.viewPoint[2])
for (const tour of tours) {
  route(tour.path)
  assert.ok(tour.distance > 0 && Number.isFinite(tour.ascent + tour.descent))
  for (const id of tour.stops) assert.ok(landmarks.some((p) => p.id === id))
  console.log(tour.name, Math.round(tour.distance) + ' m')
}
