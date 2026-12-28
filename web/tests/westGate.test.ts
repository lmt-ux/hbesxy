import assert from 'node:assert/strict'
import { ShapeGeometry } from 'three'
import type { MultiPolygon, Polygon } from 'polygon-clipping'
import type { Footprint, Point } from '../src/config/sitePlan'
import { multiPolygonToGroundShapes, clipPolygons2D } from '../src/service/planarGeometry'
import { gateFootprints, arc, gate, sides } from '../src/scenes/westGate/gatePlan'
import { approach, blueEdge, surfaces } from '../src/scenes/westGate/roadPlan'
import { WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'

function area(poly: MultiPolygon) {
  return poly.reduce(
    (total, p) =>
      total +
      p.reduce((a, ring, i) => {
        const twice = ring.slice(1).reduce((sum, [x, z], k) => sum + x * ring[k][1] - z * ring[k][0], 0)
        return a + ((i ? -1 : 1) * Math.abs(twice)) / 2
      }, 0),
    0,
  )
}
function footprint([x, z, w, d, yaw = 0]: Footprint): Polygon {
  return [
    [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ].map(
      ([u, v]): Point => [
        x + ((u * w) / 2) * Math.cos(yaw) + ((v * d) / 2) * Math.sin(yaw),
        z - ((u * w) / 2) * Math.sin(yaw) + ((v * d) / 2) * Math.cos(yaw),
      ],
    ),
  ]
}
const names = ['carriageway', 'grass', 'paving', 'track', 'island'] as const
for (const [i, a] of names.entries())
  for (const b of names.slice(0, i)) {
    assert.ok(area(clipPolygons2D('intersection', surfaces[a], surfaces[b])) < 1e-6, a + ' overlaps ' + b)
  }
for (const [name, s] of Object.entries(surfaces)) {
  const g = new ShapeGeometry(multiPolygonToGroundShapes(s))
  const p = g.getAttribute('position'),
    el = g.index!.array
  let drawn = 0
  for (let i = 0; i < el.length; i += 3) {
    const a = el[i],
      b = el[i + 1],
      c = el[i + 2]
    drawn +=
      Math.abs(
        (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a)),
      ) / 2
  }
  assert.ok(Math.abs(drawn - area(s)) < 0.01, 'Triangulation lost area on ' + name)
  g.dispose()
}
const { carriageway, track, white, gold } = surfaces
assert.equal(carriageway.length, 1)
assert.equal(track.length, 1)
for (const f of gateFootprints)
  assert.ok(area(clipPolygons2D('intersection', carriageway, footprint(f))) < 0.001, 'Road intersects ' + f)
for (const paint of [white, gold]) assert.ok(area(clipPolygons2D('difference', paint, carriageway)) < 0.001)

function clear([x, z]: Point) {
  assert.ok(
    !WEST_GATE_COLLIDERS.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ),
    'Blocked at ' + x + ', ' + z,
  )
}
for (const s of sides) {
  for (let x = -11; x <= 10; x += 0.25) {
    clear([x, s * 6.5])
    if (x >= -5) clear([x, s * 9.99])
  }
  const lane = footprint([-0.5, s * 6.5, 21, 2.7])
  assert.ok(area(clipPolygons2D('difference', lane, carriageway)) < 0.001, 'Vehicle access gap')
}
for (const p of [...arc((gate.inner + gate.outer) / 2), ...approach]) clear(p)
assert.deepEqual(approach[0], [20.25, -100])
assert.deepEqual(blueEdge[0], [20.25, -94.1])
console.log(
  'West gate checks passed: surfaces, triangulation, markings, fences, two lanes, pedestrian access and north bend.',
)
