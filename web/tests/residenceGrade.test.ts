import assert from 'node:assert/strict'
import {
  mall,
  indoorBounds,
  deckBounds,
  residenceGrade,
  residenceStairs,
  levels,
  eastLevels,
  stairRatio,
  chongdeSouthGrade,
} from '../src/config/residenceGrade'
import { floor, sportsGrade } from '../src/config/sportsPlan'
import { dorms, type Point } from '../src/config/sitePlan'
import { terrainService } from '../src/service/terrainService'
import { EAST_CAMPUS_COLLIDERS as obstacles } from '../src/scenes/eastCampus/eastCampus.config'
import { dormPlaces } from '../src/config/residences'
import { tours } from '../src/config/tours'
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
function path(points: Point[]) {
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1],
      [a, b] = points[j]
    const steps = Math.ceil(Math.hypot(x - a, z - b) * 10)
    let prev = walk(x, z)
    for (let i = 1; i <= steps; i++) {
      const u = x + ((a - x) * i) / steps,
        v = z + ((b - z) * i) / steps,
        y = walk(u, v)
      assert(Math.abs(y - prev) < 0.2, 'jump at ' + u + ' / ' + v + ' from ' + prev + ' to ' + y)
      assert(
        !obstacles.some((t) => u > t.minX && u < t.maxX && v > t.minZ && v < t.maxZ),
        'blocked at ' + u + ' / ' + v,
      )
      prev = y
    }
  }
}
for (const [n, [x, z, w, d]] of Object.entries(dorms)) {
  const h = residenceGrade(x, z)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      assert(Math.abs(residenceGrade(x + (s * w) / 2, z + (t * d) / 2) - h) < 0.001, 'unlevel base ' + n)
    }
  if ([14, 7, 11].includes(+n)) assert.equal(h, levels.north)
  if ([1, 2].includes(+n)) assert.equal(h, levels.upper)
  if (+n === 3) assert(Math.abs(h - levels.middle) < 0.001)
  if ([4, 8].includes(+n)) assert(Math.abs(h - eastLevels.eastSouthDorm) < 0.001)
  if ([5, 9].includes(+n)) assert(Math.abs(h - eastLevels.eastMidDorm) < 0.001)
  if ([6, 10].includes(+n)) assert(Math.abs(h - eastLevels.eastNorthDorm) < 0.001)
  const [u, y, v] = dormPlaces.find((p) => p.id === 'residence-' + n)!.viewPoint
  assert(y > walk(u, v) + 1.5 && y < walk(u, v) + 2.1)
}
// x=449 climbs smoothly from z=-80.2 (0 m) to z=-126 (4.53 m)
assert(Math.abs(residenceGrade(449, -80.2) - 0) < 0.001)
assert(Math.abs(residenceGrade(449, -126) - levels.upper) < 0.001)
path([
  [449, -80.2],
  [449, -126],
])
// Chongde South Road follows the photographed eastward descent, with a flat stair landing.
for (const x of [466, 498, 529, 545, 592, 624])
  for (const z of [-86.2, -83.6, -84.4])
    assert(
      Math.abs(residenceGrade(x, z) - chongdeSouthGrade(x)) < 0.04,
      'Chongde South grade ' + x + ',' + z + ' ' + residenceGrade(x, z),
    )
assert(chongdeSouthGrade(466) > chongdeSouthGrade(529) + 0.25)
assert(chongdeSouthGrade(600) < chongdeSouthGrade(529) - 0.18)
assert(Math.abs(chongdeSouthGrade(529) - eastLevels.chongdeSouth) < 0.001)
// Stadium terrace sits well above the road, west walk and 4栋 south face.
assert(terrainService.getWalkHeight(499, -62.6) > terrainService.getWalkHeight(499, -83.6) + 2.6)
assert(terrainService.getWalkHeight(466, -68) > terrainService.getWalkHeight(449, -68) + 2.6)
assert(floor - (eastLevels.eastSouthDorm + 0.12) > 2.6)
assert(sportsGrade(462.4, -70) > 3.4)
assert(sportsGrade(456, -70) < 2.2)
assert(sportsGrade(452, -70) < 0.4)
// Walk smoothly up the 13-step North Stadium Granite Staircase from Chongde South to stadium floor
path([
  [529, -84],
  [529, -74],
])
// z=-114 courtyard lane between 4/5栋 and 8/9栋 is level and unobstructed across east columns
for (const x of [468, 498, 528, 562, 592, 622]) {
  assert(Math.abs(walk(x, -114) - (eastLevels.eastCourtLane + 0.12)) < 0.001, 'unlevel courtyard at ' + x)
}
path([
  [449, -114],
  [622, -114],
])
assert(walk(405, -127.5) > walk(355, -127.5) + 4)
for (const s of residenceStairs) {
  assert.equal(stairRatio(s, s.run + s.landing / 2), 0.5)
  assert((s.to - s.from) / (2 * s.steps) < 0.18)
}
path(tours.find((t) => t.name.includes('崇德北路'))!.path)
path([
  [438, -90],
  [438, -127.5],
  [376, -127.5],
])
for (const offset of [-2, 0, 2]) {
  for (let i = 0; i < 465; i++) {
    const x = 360 + i / 10,
      z = mall.z + offset
    assert.equal(terrainService.getWalkHeight(x, z, 1.87), mall.floor)
    assert.equal(terrainService.getWalkHeight(x, z, 3.7), mall.floor)
    assert(terrainService.getHeight(x, z) < mall.floor)
    if (x >= 375) assert.equal(terrainService.getWalkHeight(x, z, 6.4), mall.deck)
    if (offset !== 0)
      assert(
        ![...obstacles, ...indoorBounds].some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ),
      )
  }
}
assert(deckBounds.some((b) => 375 > b.minX && 375 < b.maxX && mall.z > b.minZ && mall.z < b.maxZ))
assert(!residenceStairs.some((s) => Math.abs(s.z - mall.z) < mall.half))
path([
  [344, -189],
  [449, -189],
  [459, -188],
  [639, -188],
])
for (const x of [449, 545]) {
  path([
    [x, -84.5],
    [x, -188],
  ])
  for (let z = -128; z >= -188; z--) assert(walk(x, z) >= walk(x, z - 1))
}
console.log('PASS: 1–14 foundations, upper dorm entries, shop passage, open staircase and downhill roads.')
