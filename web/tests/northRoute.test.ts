import assert from 'node:assert/strict'
import { northPhotos } from '../src/config/northPhotos'
import { graniteLane, lowerLoop, northSteps, northFlights, perimeter } from '../src/config/northRoute'
import { courtFloor, stepProfile } from '../src/config/courtProfile'
import { tours } from '../src/config/tours'
import { eastWalk } from '../src/config/marketPlan'
import { terrainService } from '../src/service/terrainService'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { WEST_GATE_COLLIDERS } from '../src/scenes/westGate/westGate.config'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { roof } from '../src/scenes/shuangzhiAvenue/components/ChargingCourt'
import { charger } from '../src/config/marketPlan'

const blockers = [
  ...SHUANGZHI_COLLIDERS,
  ...WEST_GATE_COLLIDERS,
  ...CENTRAL_AXIS_COLLIDERS,
  ...EAST_CAMPUS_COLLIDERS,
]
function clear(x: number, z: number) {
  const b = blockers.find((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)
  assert(!b, 'blocked ' + x + ',' + z + ' by ' + JSON.stringify(b))
}
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
// Only actual measured stair transitions may be one riser; other route
// samples keep their original smooth-ground bound.
const nearNorthStep=(x:number,z:number)=>x>=northSteps.foot-.11&&x<=northSteps.foot+northSteps.length+.11&&Math.abs(z-northSteps.z)<=northSteps.width/2+1e-6
const northStepRise=Math.max(...northFlights.filter(p=>p.steps>0).map(p=>(p.high-p.low)/p.steps))

assert.equal(northPhotos.length, 12)
for (const {
  eye: [x, y, z],
} of northPhotos) {
  clear(x, z)
  assert(Math.abs(y - walk(x, z) - 1.64) < 0.08)
}
const tour = tours.find((t) => t.name.includes('16 栋弯道'))!
for (const path of [tour.path, lowerLoop, graniteLane]) {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [x, z] = path[i]
    const n = Math.ceil(Math.hypot(x - a, z - b) * 10)
    let prev = walk(a, b)
    for (let j = 1; j <= n; j++) {
      const u = a + ((x - a) * j) / n,
        v = b + ((z - b) * j) / n,
        y = walk(u, v)
      clear(u, v)
      const pu=a+((x-a)*(j-1))/n,pv=b+((z-b)*(j-1))/n
      const limit=nearNorthStep(u,v)&&nearNorthStep(pu,pv)?northStepRise+1e-5:.06
      assert(Math.abs(y-prev)<limit,'jump '+u+','+v)
      if (path === lowerLoop) assert(Math.abs(y - courtFloor) < 0.01)
      if (path === graniteLane) assert(Math.abs(y - 0.12) < 0.01)
      prev = y
    }
  }
}
for (let j = 0; j <= 100; j++) {
  const u = (northSteps.length * j) / 100
  assert(Math.abs(walk(northSteps.foot + u, northSteps.z) - stepProfile(northFlights, u, true)) < 1e-6)
}
for (const [x, z] of perimeter) assert(z < eastWalk.z || x < 136)
for (const x of [225, 235, 244.91, 253.7]) {
  for (let z = eastWalk.z; z >= -177.22; z -= 0.1) clear(x, z)
}
const p = roof.getAttribute('position')
for (let i = 0; i < p.count; i++) {
  const d = Math.abs(p.getZ(i) - charger.z)
  if (Math.abs(d - 1.8) < 0.001) assert(p.getY(i) < 2.6)
  if (d < 0.001 || d > 3.59) assert(p.getY(i) > 3)
}
console.log(
  'PASS: 12 photo cameras, lower bend, stairs, rear walk, parking openings, double canopy and plaza route.',
)
