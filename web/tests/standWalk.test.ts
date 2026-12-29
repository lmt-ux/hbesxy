import assert from 'node:assert/strict'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { marketGroundBounds, marketUpperBounds, stair, terrace } from '../src/config/marketPlan'
import { belowDeck } from '../src/config/residenceGrade'
import { crossWalk, dais, daisSteps, rearDoor, standSteps, tiers, wings } from '../src/config/standPlan'
import { floor } from '../src/config/sportsPlan'
import { terrainService } from '../src/service/terrainService'
import { walkMove, walkMoveWithFoot, blocked, registerSolids } from '../src/service/walkCollision'
import { EAST_CAMPUS_COLLIDERS as walls } from '../src/scenes/eastCampus/eastCampus.config'
import { makeStadium } from '../src/scenes/eastCampus/components/Stadium'
import { waterfrontKit } from '../src/scenes/eastCampus/components/RuqinLakeAndPlaza'
import { SHUANGZHI_COLLIDERS as shops } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'

const walk = terrainService.getWalkHeight.bind(terrainService)
const near = (a: number, b: number) => assert(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
const stadium = makeStadium(false)
function traverse(x: number, z: number, u: number, v: number) {
  for (const [a, b, c, d] of [[x, z, u, v], [u, v, x, z]]) {
    const [rx, rz] = walkMove(a, b, c - a, d - b, walk(a, b) + CAMERA_CONFIG.eyeHeight, walls, walk)
    near(rx, c)
    near(rz, d)
  }
}
for (const w of wings) {
  for (const z of [w.outer, w.stage, w.midAisle]) {
    traverse(519, z, 512.35, z)
    near(walk(512.35, z), floor + crossWalk.y)
    assert(blocked(517, z + 1.2, floor, walls))
  }
  for (const z of [w.outer, w.stage]) {
    traverse(512.35, z, 505.75, z)
    near(walk(505.75, z), floor + tiers[9].y)
  }
  traverse(512.35, w.outer, 512.35, w.rear)
  traverse(512.35, w.rear, 503.15, w.rear)
  traverse(503.15, w.rear, 503.15, w.rear - w.side * 2.65)
  traverse(503.15, w.oldRear, 503.15, w.rear)
  for (const row of tiers.slice(2)) {
    // The photographed central upper cutout is the actual rear staircase
    // well. The former outer rear well is seating, not another open shaft.
    assert(!blocked(row.x, w.rear, walk(row.x,w.rear), walls))
    assert(blocked(row.x, w.oldRear, floor + row.y, walls))
    assert(stadium.boxes.some(([x, y, z, , h, d]) =>
      Math.abs(x - row.x) < 0.001 && Math.abs(z - w.oldRear) < d / 2 &&
      Math.abs(y + h / 2 - floor - row.y) < 0.001 && h >= row.y))
    assert(stadium.boxes.some(([x, y, z, width, h, d]) =>
      Math.abs(x-row.x)<.001 && Math.abs(z-w.oldRear)<=.55 &&
      Math.abs(y-floor-row.y-.167)<.001 && width===.43 && h===.083 && d===.49))
  }
  assert(blocked(510, w.midAisle + 3, floor, walls))
  // The entire eight-row well is open to the sky. Keep the actual back
  // doorway lintel and the lower flight's headroom rather than assert a
  // suspended terrace over a well that is now correctly open.
  const ux=rearDoor.x+.25,uy=walk(ux,w.rear)
  const headers=stadium.boxes.filter(([x,y,z,width,h,d])=>
    Math.abs(x-ux)<width/2&&Math.abs(z-w.rear)<d/2&&y-h/2>uy+.32)
  assert(headers.length>0)
  for(const [,y,,,h] of headers)assert(y-h/2>uy+CAMERA_CONFIG.eyeHeight)
}
for (const { left, right, z, y } of standSteps) {
  const x = (left + right) / 2
  near(walk(x, z), floor + y)
  assert(stadium.boxes.some(([u, h, v, , depth]) =>
    Math.abs(x - u) < 1e-5 && z === v && Math.abs(h + depth / 2 - floor - y) < 1e-5))
}
traverse(512.35, -41, 512.35, 29.4)
traverse(479, 33.2, 498, 33.2)
traverse(481, 0, 500, 0)
assert(blocked(489, 6.02, walk(489, 6.02), walls))
assert(blocked(534.72, -79, walk(534.72, -79), walls))
traverse(529, -83, 529, -74)
traverse(368, -161, 376, -161)
traverse(438, -98, 438, -110)
traverse(dais.x, -60, dais.x, -63.9)
for (const t of daisSteps) near(walk(dais.x, t.z), floor + t.y)
assert(blocked(dais.x, dais.z, floor + dais.y, walls))

// Change collision layers on the way up and down the container plaza stairs.
const upper = shops.filter(b => !marketGroundBounds.includes(b)).concat(marketUpperBounds)
for (const dir of [-1, 1]) {
  let x = dir < 0 ? 221 : 213.5
  let eye = (dir < 0 ? walk(x, stair.z) : terrace.y) + CAMERA_CONFIG.eyeHeight
  for (let i = 0; i < 75; i++) {
    const [nx] = walkMove(x, stair.z, dir * 0.1, 0, eye, belowDeck(eye) ? shops : upper, walk)
    near(nx, x + dir * 0.1)
    x = nx
    eye = walk(x, stair.z, eye) + CAMERA_CONFIG.eyeHeight
  }
}

// A large movement must also change collision layer at the correct
// individual tread, not freeze the frame-start eye or collider array.
for(const dir of [-1,1]){
  const a=dir<0?221:213.5,b=a+dir*7.5
  const eye=(dir<0?walk(a,stair.z):terrace.y)+CAMERA_CONFIG.eyeHeight
  const [rx,rz,foot]=walkMoveWithFoot(a,stair.z,b-a,0,eye,h=>belowDeck(h)?shops:upper,walk)
  near(rx,b);near(rz,stair.z)
  near(foot,walk(b,stair.z,foot+CAMERA_CONFIG.eyeHeight))
}
const dispose = registerSolids(waterfrontKit.solids)
assert(blocked(332.4, -10.8, walk(332.4, -10.8), []))
dispose()
assert(!blocked(332.4, -10.8, walk(332.4, -10.8), []))
const clear = registerSolids([{ area: [10, 5, 3, 0.1, Math.PI / 2], base: 4, height: 1 }])
assert(blocked(10, 6.3, 4, []))
assert(!blocked(10, 5, 0, []))
assert(!blocked(10, 5, 6, []))
const [x, z] = walkMove(8, 5, 4, 1, 5.75, [], () => 4)
assert(x < 9.71 && x > 9.6)
near(z, 6)
clear()
assert(!blocked(10, 5, 4, []))
console.log('PASS: stand stairs, tier slabs, stage, campus stairs, furniture and sprint collision.')
