import assert from 'node:assert/strict'
import { postPhotos } from '../src/config/northPhotos'
import { apron, postSteps as p, escalator, parked } from '../src/config/postLane'
import { tours } from '../src/config/tours'
import { northSteps,northFlights } from '../src/config/northRoute'
import { terrainService } from '../src/service/terrainService'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { buildPostalFront } from '../src/scenes/shuangzhiAvenue/components/PostalFront'
import { postParking } from '../src/scenes/shuangzhiAvenue/components/PostStreet'

const colliders = [...SHUANGZHI_COLLIDERS, ...EAST_CAMPUS_COLLIDERS]
const free = (x: number, z: number) =>
  !colliders.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
// Only actual measured stair transitions may be one riser; other route
// samples keep their original smooth-ground bound.
const nearNorthStep=(x:number,z:number)=>x>=northSteps.foot-.11&&x<=northSteps.foot+northSteps.length+.11&&Math.abs(z-northSteps.z)<=northSteps.width/2+1e-6
const northStepRise=Math.max(...northFlights.filter(p=>p.steps>0).map(p=>(p.high-p.low)/p.steps))

assert.equal(postPhotos.length, 21)
for (let z = -186.5; z < -182.5; z += 0.1) assert(free(292.85, z), '邮局正门前应保持畅通')
for (const [
  i,
  {
    eye: [x, y, z],
  },
] of postPhotos.entries()) {
  assert(free(x, z), 'obstructed camera ' + (i + 1))
  assert(Math.abs(y - walk(x, z) - 1.64) < 0.07)
}
const route = tours.find((t) => t.stops.includes('theme-post'))!
for (const [i, [x, y, z]] of route.samples.entries()) {
  assert(free(x, z), 'obstructed tour at ' + [x, z])
  if (i) {
    const [a, b, c] = route.samples[i - 1]
    // Sample every ~0.1 plan unit even on the 16 dorm approach stair.
    let prev = b
    for (let j = 1; j <= 5; j++) {
      const u = a + ((x - a) * j) / 5,
        v = c + ((z - c) * j) / 5,
        h = walk(u, v)
      const pu=a+((x-a)*(j-1))/5,pv=c+((z-c)*(j-1))/5
      const limit=nearNorthStep(u,v)&&nearNorthStep(pu,pv)?northStepRise+1e-5:.065
      assert(free(u,v)&&Math.abs(h-prev)<limit,'blocked or uneven at '+[u,v])
      prev = h
    }
    assert(Math.abs(prev - y) < 0.001)
  }
}
for (const x of [296.875, 290.375]) {
  for (let j = 0; j < p.count; j++) {
    const z = p.start + p.tread * (j + 0.5)
    assert.equal(walk(x, z), apron + (j + 1) * p.rise)
    assert(free(x, z))
  }
}
for (const car of parked) assert(!free(car.x, car.z))
for (const night of [false, true]) {
  const { k, geometry } = buildPostalFront(night)
  const treads = k.boxes.filter((b) => b[6] === '#383936')
  assert.equal(treads.length, 2 * escalator.count)
  assert(Math.abs(Math.max(...treads.map((b) => b[1] + b[4] / 2)) - apron - escalator.rise) < 1e-6)
  assert(geometry.getAttribute('position').array.every(Number.isFinite))
  for (const kit of [k, postParking.pieces])
    for (const b of [...kit.boxes, ...kit.glass, ...kit.lit, ...kit.paving, ...kit.roads]) {
      assert(b.slice(0, 6).every(Number.isFinite))
      assert(b[3] > 0 && b[4] > 0 && b[5] > 0)
    }
}
console.log('PASS: post-office walk, 21 views, both doorways, 2 escalator runs, street and parking geometry.')
