import assert from 'node:assert/strict'
import { aisleY,frontageHeight,marketUpperBounds,sharedMarketBounds,terrace,tower,upperShops } from '../src/config/marketPlan'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { terrainService } from '../src/service/terrainService'
import { blocked, registerSolids, walkMove } from '../src/service/walkCollision'
import { makeBoxPlazaUpperDetail } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaUpperDetail'
import { cafeDimensions,upperBluePanel,upperCafeChairs,upperCafeLayout,upperClearLanes,upperSoloChair,upperTowerWest,upperTowerWindows } from '../src/scenes/shuangzhiAvenue/components/boxPlazaUpperPlan'
const model=makeBoxPlazaUpperDetail()
assert.equal(upperCafeLayout.length,4)
assert.equal(model.collisionKit.solids.length,25)
const y=terrace.y,eye=y+CAMERA_CONFIG.eyeHeight
const walls=[...marketUpperBounds,...sharedMarketBounds]
const clear=registerSolids(model.collisionKit.solids)
const walk=terrainService.getWalkHeight.bind(terrainService)
const near=(a:number,b:number)=>assert(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
let clearSamples=0
try {
 // Actual merged geometry is finite, on the established deck, and all fabric
 // remains above the player's head free of the doorway/lightwell/tower volume.
 model.furniture.computeBoundingBox();model.cloth.computeBoundingBox()
 for(const geom of [model.furniture,model.cloth]){
   const b=geom.boundingBox!;assert(b.min.x>=terrace.west && b.max.x<=terrace.east)
   assert(b.min.z>=terrace.north && b.max.z<=terrace.south)
   assert(b.min.y>=y-1e-5)
   assert(geom.attributes.position.count>0)
   assert(Array.from(geom.attributes.position.array).every(Number.isFinite))
 }
 assert(model.cloth.boundingBox!.min.y>eye+.45)
 for (const c of upperCafeLayout) {
   const [x,z]=c.table,[mx,mz]=c.mast
   assert(Math.hypot(mx-x,mz-z)>1.4) // never a centre umbrella pole
   assert(blocked(x,z,y,[]));assert(blocked(mx,mz,y,[]))
   for(const chair of upperCafeChairs(c))assert(blocked(chair.x,chair.z,y,[]))
   // Check the canopy has genuinely unobstructed walking space beneath its
   // cloth, rather than treating the entire broad shade area as a solid column.
   let freeUnder=0
   for(let i=0;i<24;i++){
     const theta=i*Math.PI/12,u=x+1.34*Math.sin(theta),v=z+1.34*Math.cos(theta)
     if(!blocked(u,v,y,[]))freeUnder++
   }
   assert(freeUnder>3)
   // None of these furniture obstacles should block the old ground floor.
   assert(!blocked(x,z,aisleY,[]));assert(!blocked(mx,mz,aisleY,[]))
 }
 assert(blocked(...upperSoloChair.point,y,[]))
 for(const r of upperClearLanes) {
   for(let x=r.x0;x<=r.x1+.0001;x+=.10)for(let z=r.z0;z<=r.z1+.0001;z+=.10){
     assert(!blocked(x,z,y,walls),`blocked 1.2-plan furniture clearance ${x},${z}`)
     near(walk(x,z,eye),y);clearSamples++
   }
 }
 // Traversal of the actual new furniture-adjacent outer and bridge corridors.
 function traverse(x:number,z:number,u:number,v:number){
   for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]) {
     const [rx,rz]=walkMove(a,b,c-a,d-b,eye,walls,walk);near(rx,c);near(rz,d)
   }
 }
 traverse(211,-117.65,230.6,-117.65)
 traverse(235.2,-132.38,235.2,-125.6)
 // Upper panel and four window surfaces stay within the existing closed
 // body footprint; never extend a lower-floor obstruction or alter a stair.
 const [cx,cz,w,d]=upperShops[3]
 assert(upperBluePanel.x-cx-w/2<.25)
 assert(upperBluePanel.z0>=cz-d/2&&upperBluePanel.z1<=tower[1]-tower[3]/2)
 assert.equal(upperBluePanel.blueHeight,1.32)
 assert(upperTowerWindows[0].w>upperTowerWindows[1].w*2.5)
 assert(upperTowerWest===tower[0]-tower[2]/2)
 // Existing stair floor profiles still match at upper landing.
 near(frontageHeight(213.7,-130.5,eye)!,y)
} finally {clear();model.furniture.dispose();model.cloth.dispose()}
for(const c of upperCafeLayout)assert(!blocked(...c.table,y,[]))
console.log(`PASS: four side-mast cantilever canopies, 13 armchairs, 4 tables, 25 individual elevated solids/cleanup, ${clearSamples} sampled clear walkway points across two continuous 1.2-plan lanes, bidirectional walks and original stair/deck height.`)
