import { westBankObjects } from '../src/scenes/eastCampus/components/Lakeside'
import assert from 'node:assert/strict'
import { gardenObjects, gardenPaths, westWalk } from '../src/scenes/centralAxis/components/LibraryGarden'
import { clearance, routeNetwork } from '../src/service/landscapeGeometry'
import { clipPolygons2D } from '../src/service/planarGeometry'
import { island, lake, section, northTip, southTip, westTrail, eastTrail } from '../src/config/lakePlan'
import { metresPerUnit } from '../src/config/planScale'
import type { Point } from '../src/config/sitePlan'

function area(ring: Point[]) {
  return Math.abs(
    ring.reduce((sum, [x, z], i) => {
      const [a, b] = ring[(i + 1) % ring.length]
      return sum + x * b - z * a
    }, 0) / 2,
  )
}
const overlap = clipPolygons2D('intersection', gardenPaths, westWalk)
assert(overlap.every((r) => area(r[0]) < 1e-7))
assert.equal(gardenObjects.length, 61)
assert.equal(westBankObjects.length, 10)
for (const [x, z] of westBankObjects) {
  assert(clearance([x, z], gardenPaths) >= 0.6)
  assert(westTrail(z) - x > 1.55)
}
for (const pt of gardenObjects) assert(clearance(pt, gardenPaths) >= 0.54, 'object on access path ' + pt)
for (const pt of gardenObjects.slice(-39)) assert(clearance(pt, gardenPaths) >= 1.05)
for (const [x, z] of island) assert(x > section(z, 1) && x < section(z, 2))
let margin = Infinity
for (let z = northTip + 0.01; z < southTip; z += 0.05) {
  const l = section(z, 1),
    r = section(z, 2)
  assert(r > l)
  margin = Math.min(margin, l - westTrail(z) - 1.06, eastTrail(z) - r - 1.06)
}
assert(margin > 0.44, 'bank clearance ' + margin)
const measured = (area(lake) - area(island)) * metresPerUnit ** 2
assert(measured > 2000 && measured < 4000)
const routes = routeNetwork(
  [
    {
      points: [
        [-4, 0],
        [4, 0],
      ],
      width: 2,
      color: 'gray',
      lift: 0.12,
    },
    {
      points: [
        [0, -4],
        [0, 4],
      ],
      width: 2,
      color: 'gray',
      lift: 0.12,
    },
    {
      points: [
        [-4, -3],
        [4, -3],
      ],
      width: 1,
      color: 'white',
      lift: 0.14,
    },
  ],
  (x, z) => x * 0.2 - z * 0.4,
)
assert.equal(routes.length, 2)
assert.equal(clipPolygons2D('intersection', routes[0].plan, routes[1].plan).length, 0)
assert.equal(
  routes.flatMap((r) => r.plan).reduce((s, r) => s + area(r[0]), 0),
  34,
)
for (const { geometry, lift } of routes) {
  const pos = geometry.attributes.position
  for (let j = 0; j < pos.count; j++)
    assert(Math.abs(pos.getY(j) - (0.2 * pos.getX(j) - 0.4 * pos.getZ(j) + lift)) < 1e-5)
}
console.log(
  'Summer landscape OK. Water area',
  measured.toFixed(1),
  'm², minimum trail setback',
  (margin * metresPerUnit).toFixed(2),
  'm, 39 trees and 22 lanterns clear.',
)
