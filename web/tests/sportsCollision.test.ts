import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { metresPerUnit } from '../src/config/planScale'
import { CAMERA_CONFIG as C } from '../src/config/campusConfig'
import { floor, tennis, tables, courtBenches, badminton, volley, fences } from '../src/config/sportsPlan'
import { wings, dais, shelterZ } from '../src/config/standPlan'
import { southCourtStair, southCourtFloor } from '../src/config/southCourtPlan'
import { descentCenterX, descentCurveEnd } from '../src/config/southCampusRoadPlan'
import { terrainService as T } from '../src/service/terrainService'
import { blocked, registerSolids, walkMove } from '../src/service/walkCollision'
import { modelSolids } from '../src/service/modelCollision'
import { EAST_CAMPUS_COLLIDERS as walls } from '../src/scenes/eastCampus/eastCampus.config'
import { makeStadium } from '../src/scenes/eastCampus/components/Stadium'
import { southKit } from '../src/scenes/eastCampus/components/SouthStadiumCorridor'
import { corridorKit } from '../src/scenes/eastCampus/components/WestStadiumCorridor'

const walk = T.getWalkHeight.bind(T)
const stadium = makeStadium(false)
assert.equal(stadium.solids.length, 10)
// A rebuild is idempotent (the live StreetParking->SiteKit mount registers this same kit).
assert.equal(makeStadium(false).solids.length, 10)
assert.equal(corridorKit.solids.filter(s => s.area[0] === 470.36).length, 6)
const world = new Matrix4().makeScale(metresPerUnit, 1, metresPerUnit)
const parts = [stadium, southKit, corridorKit].flatMap(k => modelSolids(k, world))
const explicit = [stadium, southKit, corridorKit].flatMap(k => k.solids)
const clearParts = registerSolids(parts, true)
const clearExplicit = registerSolids(explicit)
const near = (a:number,b:number) => assert(Math.abs(a-b)<1e-5, `${a} vs ${b}`)
const hit = (x:number,z:number) => assert(blocked(x,z,walk(x,z),walls), `missed solid ${x},${z}`)
const free = (x:number,z:number) => assert(!blocked(x,z,walk(x,z),walls), `unexpected solid ${x},${z}`)
let routes = 0
function traverse(x:number,z:number,u:number,v:number) {
 for (const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]) {
   const [rx,rz] = walkMove(a,b,c-a,d-b,walk(a,b)+C.eyeHeight,walls,walk)
   near(rx,c); near(rz,d); routes++
 }
}
try {
 // Both direction actual displacement with all static and mounted model solids.
 const s=southCourtStair
 traverse(s.x,48.8,s.x,59.4)
 near(walk(s.x,48.8),floor); near(walk(s.x,59.4),southCourtFloor)
 for (const side of [-1,1]) hit(s.x+side*1.5,52)
 traverse(479,33.2,498,33.2)
 traverse(481,0,500,0)
 traverse(529,-83,529,-74)
 traverse(dais.x,-60,dais.x,-63.9)
 for(const w of wings){
   for(const z of [w.outer,w.midAisle,w.stage])traverse(519,z,512.35,z)
   for(const z of [w.outer,w.stage])traverse(512.35,z,505.75,z)
   traverse(512.35,w.rear,503.15,w.rear)
   traverse(503.15,w.oldRear,503.15,w.rear)
   traverse(512.35,w.outer,512.35,w.rear)
 }
 traverse(438,112.5,434,101.6) // gym accessible entry ramp
 traverse(403,118,descentCenterX(121),121)
 traverse(383,descentCurveEnd,383,205)
 assert.equal(routes,48)
 // Fixtures retained from the model (tabletops, seats, repeated fences).
 for(const [x,z] of tables)hit(x,z)
 for(const [x,z] of courtBenches)hit(x,z)
 for(const z of shelterZ)hit(485.25,z)
 for(const x of [488.9,516.3,531.6])hit(x,109.15)
 for(const [x,z] of [...badminton,...volley,[499.15,16] as [number,number]])hit(x,z)
 for(const [a,b,c,d] of fences)hit((a+c)/2,(b+d)/2)
 for(const [x,z] of [[352,55],[352,90],[434,68],[341,263],[389,252]])hit(x,z)
 // Independent mesh-only nets: middle and both ends, no invented full court obstacle.
 for(const z of [-32.4,-16.7]) {
   for(const x of [496.56,496.56-2.43,496.56+2.43])hit(x,z)
   free(496.56,z-1)
   const [,rz] = walkMove(496.56,z-1,0,2,floor+C.eyeHeight,walls,walk)
   assert(rz<z-.20 && rz>z-.5)
 }
 // Every tennis cage face and corner, and an unobstructed player space inside each cage.
 for(const [x,z] of tennis){
   for(const sx of [-1,1]){
     hit(x+sx*6.17,z-7)
     for(const sz of [-1,1])hit(x+sx*6.17,z+sz*11.6)
     const [rx] = walkMove(x+sx*5,z-7,sx*2,0,floor+C.eyeHeight,walls,walk)
     assert(Math.abs(rx-x)<6.17-.20 && Math.abs(rx-x)>5.5)
   }
   for(const sz of [-1,1])hit(x+2.5,z+sz*11.6)
   free(x+2,z-5)
   // Height-aware mesh collision cannot obstruct a hypothetical lower walkway.
   assert(!blocked(x+6.17,z-7,floor-3,[]))
   assert(!blocked(x+6.17,z-7,floor+3.2,[]))
 }
 // Exact six stone bounds, middle opening, and true height instead of infinite columns.
 for(const z of [-4.8,-3.2,-1.6,1.6,3.2,4.8]) {
   hit(470.36,z); hit(470.56,z+.20)
   const obj=corridorKit.solids.find(s=>s.area[0]===470.36&&s.area[1]===z)!
   near(obj.height,.768)
   assert(!blocked(470.36,z,obj.base+obj.height+.01,[]))
   const [rx]=walkMove(469.5,z,1.7,0,walk(469.5,z)+C.eyeHeight,walls,walk)
   assert(rx<470.36-.45)
 }
 free(470.36,0)
} finally {clearExplicit();clearParts()}
// Mesh-only obstacles are removed when the owning scene is unmounted.
assert(!blocked(496.56,-32.4,floor,[]))
assert(!blocked(552.83,88,floor,[]))
assert(!blocked(470.36,-4.8,walk(470.36,-4.8),[]))
console.log(`PASS: sports actual mounted collision: ${routes} bidirectional traversals; ${parts.length} model solids; tables, benches, buildings, fence midpoints, 2 net bands, 8 cage panels and 6 stone bollards; proper unmount.`)

