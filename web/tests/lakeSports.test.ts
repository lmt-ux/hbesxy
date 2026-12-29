import assert from 'node:assert/strict'
import { ShapeGeometry } from 'three'
import { arcadeY, shore, bridgeHeight, bridgeWalkHeight, shoreGrade } from '../src/config/axisLevels'
import { metresPerUnit, local } from '../src/config/planScale'
import {
  lakeSteps,
  deckX,
  decks,
  eastTrail,
  westTrail,
  section,
  northSteps,
  linkSteps,
} from '../src/config/lakePlan'
import {
  entry,
  floor,
  track,
  courts,
  southCourts,
  straight,
  inner,
  radius,
  tennis,
  badminton,
  volley,
  sportsGrade,
} from '../src/config/sportsPlan'
import { terrainService } from '../src/service/terrainService'
import { southCourtFloor,southCourtSoil } from '../src/config/southCourtPlan'
import { pavilionJoinX } from '../src/config/northPavilionPlan'
import { waterfrontKit } from '../src/scenes/eastCampus/components/RuqinLakeAndPlaza'
import { lakesideKit, contour } from '../src/scenes/eastCampus/components/Lakeside'
import { makeStadium } from '../src/scenes/eastCampus/components/Stadium'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'

const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
const free = (x: number, z: number) =>
  !EAST_CAMPUS_COLLIDERS.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
const near = (a: number, b: number, tol = 0.00001) => assert(Math.abs(a - b) < tol, a + ' vs ' + b)
const sport = makeStadium(false)
// The real central ribbon stands 2cm above the landing. Check the
// original stair rise from the true landing and separately the bridge seam.
near(walk(348,0)-walk(shore.east,0),lakeSteps.count*lakeSteps.riser-.01)
near(walk(shore.bridgeEnd,0),bridgeWalkHeight(shore.bridgeEnd,0))
near(walk(shore.bridgeEnd,0)-walk(shore.east,0),.02)
for (let x = 343; x <= 430; x += 0.25) {
  near(walk(x, 0), shoreGrade(x, 0) + 0.14)
  if (x > 343) assert(Math.abs(walk(x, 0) - walk(x - 0.25, 0)) < 0.02)
}
for (const z of [-16, 0, 16]) {
  near(walk(348, z), walk(shore.crest, 0))
  near(walk(430, z), arcadeY)
}
for (const z of [0, 1, -1]) {
  for (let x = 477; x < 501; x += 0.1) assert(free(x, z), 'blocked entry ' + x + ' ' + z)
}
// Walk around the north end of the solid west grandstand (no central through-tunnel)
for (const [xa, za, xb, zb] of [
  [497.3, 0, 497.3, -45.5],
  [497.3, -45.5, 519, -45.5],
  [519, -45.5, 519, 0],
  [519, 0, 560, 0],
]) {
  const steps = Math.ceil(Math.hypot(xb - xa, zb - za) * 10)
  for (let i = 0; i <= steps; i++) {
    const u = xa + ((xb - xa) * i) / steps,
      v = za + ((zb - za) * i) / steps
    assert(free(u, v), 'blocked promenade ' + u + ' ' + v)
  }
}
for (const kit of [lakesideKit, waterfrontKit, sport]) {
  for (const items of [kit.paving, kit.boxes, kit.glass, kit.foliage, kit.disks]) {
    for (const part of items) {
      assert(part.slice(0, 6).every(Number.isFinite))
      assert(part.slice(3, 6).every((v) => Number(v) > 0))
    }
  }
}
const bridgeRun = shore.bridgeEnd - shore.bridgeStart
assert((shore.east - shore.bridgeEnd) * metresPerUnit >= 12)
near(bridgeHeight(shore.bridgeEnd), walk(shore.east, 0))
for (let i = 0; i <= 100; i++) {
  const x = shore.bridgeStart + (i * bridgeRun) / 100
  near(bridgeWalkHeight(x,0), walk(x, 0))
  assert(free(x, 0))
}
const deck = lakesideKit.paving.find(([x, , z, w]) => x > 322 && x < 333.5 && w > 10 && z === 0)!
near(deck[0] - deck[3] / 2, shore.bridgeEnd)
near(deck[0] + deck[3] / 2, shore.east)
near(deck[1] + deck[4] / 2, walk(deck[0], 0))
for (const [kit, color, count] of [
  [waterfrontKit, '#d2d2cb', 3],
  [waterfrontKit, '#c9cac4', lakeSteps.count - 3],
  [lakesideKit, '#c7c8c4', northSteps.count + 1],
  [lakesideKit, '#bebfb9', linkSteps.count],
  [sport, '#d4d1c7', entry.steps],
] as const) {
  const steps = kit.paving.filter((p) => p[6] === color)
  assert.equal(steps.length, count)
  for (const [x, y, z, , h] of steps) {
    near(y + h / 2, walk(x, z))
    assert(free(x, z))
    assert(y + h / 2 > terrainService.getHeight(x, z))
  }
}
const shape = new ShapeGeometry(contour)
assert(shape.index && shape.index.count > 1000)
assert.equal(contour.holes.length, 1)
for (let z = -75; z <= 36.5; z += 0.25) {
  for (const side of [1, 2] as const) assert(shoreGrade(section(z, side), z) < shore.water)
  // East shoreline is physically replaced by the curved wood deck and
  // pavilion approach over this interval. Check the real walking spine;
  // railing and water collision protection are separately retained.
  const east=z>=decks[0].from&&z<=decks[0].to?deckX(decks[0],z):z<decks[0].from?pavilionJoinX(z):eastTrail(z)
  for(const x of [westTrail(z),east])assert(free(x,z),'bank blocked '+x+','+z)
}
for (const d of decks)
  for (let z = d.from; z <= d.to; z += 0.05) {
    const x = deckX(d, z)
    assert(free(x, z), 'deck blocked ' + x + ',' + z)
    near(walk(x, z), shore.level + 0.26)
  }
assert.equal(courts.length, 10)
near((straight * 2 + (inner + local(0.3)) * Math.PI * 2) * metresPerUnit, 400)
for (const [group, w, d] of [
  [courts, 15, 28],
  [tennis, 10.97, 23.77],
  [badminton, 6.1, 13.4],
  [volley, 9, 18],
] as const)
  for (const [x, z] of group) {
    const a = local(x === 482 ? d : w) / 2,
      b = local(x === 482 ? w : d) / 2
    const dx = Math.max(0, Math.abs(x - track[0]) - a),
      dz = Math.max(0, Math.abs(z - track[1]) - b - straight / 2)
    assert(Math.hypot(dx, dz) > radius, 'track overlap ' + x + ',' + z)
    for (const u of [x - a, x + a])
      for (const v of [z - b, z + b]) {
        // The video-confirmed south basketball/badminton deck is now a low
        // terrace. North basketball, tennis, volleyball and track retain
        // the original sportsGrade/upper-floor contract.
        const lower=group===badminton || (group===courts&&southCourts.some(([cx,cz])=>cx===x&&cz===z))
        if(lower){
          near(terrainService.getHeight(u,v),southCourtSoil)
          near(walk(u,v),southCourtFloor)
        }else{
          near(sportsGrade(u,v),entry.rise)
          near(walk(u,v),floor)
        }
      }
  }
for (let i = 0; i < 360; i++) {
  const angle = (i * Math.PI) / 180,
    x = track[0] + radius * Math.cos(angle),
    z = track[1] + radius * Math.sin(angle) + (Math.sign(Math.sin(angle)) * straight) / 2
  near(sportsGrade(x, z), entry.rise)
  assert(free(x, z), 'track blocked ' + x + ',' + z)
}
console.log(
  'PASS: lake mesh, decks, clear landing, stair tread and terrain heights, 400 m line, field and courts.',
)
