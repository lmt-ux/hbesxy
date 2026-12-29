import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { metresPerUnit } from '../src/config/planScale'
import { vehicleGeometry } from '../src/engine/components/ParkedCar'
import { scooterModels } from '../src/engine/components/scooterGeometry'
import type { VehicleModel } from '../src/engine/components/vehicleGeometry'
import { vehicleSolids, treeTrunkSolids, setVehiclePose, registerVisualEntities, trunkRootRatio } from '../src/service/physicalEntityCollision'
import { blocked, registerSolids, walkMove } from '../src/service/walkCollision'

const near=(a:number,b:number,t=1e-5)=>assert(Math.abs(a-b)<t,a+' vs '+b)
const parent=new Matrix4().makeScale(1.2,1,1.2)
const rotated=new Matrix4().compose(new Vector3(121,2,-30),new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.48),new Vector3(1.2,1,1.2))
const variants:VehicleModel[]=[vehicleGeometry,...Object.values(scooterModels).map(v=>v.near)]
let corners=0
for(const m of variants){
 m.body.computeBoundingBox();m.trim.computeBoundingBox()
 const b=new Box3().copy(m.body.boundingBox!).union(m.trim.boundingBox!)
 const items=[{x:12.5,y:.3,z:5.75,yaw:.83,color:'#888888'},{x:19,y:1,z:7,yaw:-.35,color:'#eeeeee'}]
 const solids=vehicleSolids(items,m,rotated,.039)
 for(const [i,s] of solids.entries()){
  const pose=new Object3D()
  const world=new Matrix4().multiplyMatrices(rotated,setVehiclePose(pose,items[i],i,.039))
  const [x,z,w,d,a=0]=s.area,c=Math.cos(a),sn=Math.sin(a)
  for(const u of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const v of [b.min.z,b.max.z]){
   const p=new Vector3(u,y,v).applyMatrix4(world),dx=p.x/metresPerUnit-x,dz=p.z/metresPerUnit-z
   assert(Math.abs(dx*c-dz*sn)<=w/2+1e-6&&Math.abs(dx*sn+dz*c)<=d/2+1e-6,'vehicle footprint misses actual transformed corner')
   assert(p.y>=s.base-1e-6&&p.y<=s.base+s.height+1e-6)
   corners++
  }
 }
}
const cars=[{x:100,y:0,z:50,yaw:0,color:'#666666'},{x:103,y:0,z:50,yaw:0,color:'#eeeeee'}]
const car=vehicleSolids(cars,vehicleGeometry,parent)
const [, ,cw,cd]=car[0].area
assert(cw>1.7&&cw<1.9&&cd>3.7&&cd<3.9)
const undoPrimary=registerSolids([car[0]])
const undo=registerVisualEntities(car)
const empty=[]
assert(blocked(100,50,0,empty)&&blocked(103,50,0,empty))
assert(!blocked(101.5,50,0,empty),'parking aisle must remain open')
const [ix,iz]=walkMove(101.5,47,0,6,CAMERA_CONFIG.eyeHeight,empty,()=>0)
near(ix,101.5);near(iz,53)
const [stop]=walkMove(96,50,5,0,CAMERA_CONFIG.eyeHeight,empty,()=>0)
assert(stop<99.1&&stop>98.5,'walk must stop at visible body plus body clearance')
const dup=[{minX:99,maxX:101,minZ:47.9,maxZ:51.9}]
assert(blocked(100,50,0,dup))
undoPrimary()
assert(blocked(100,50,0,empty),'exact duplicate still has visual reference')
// Visibility/LOD does not dispose the registered physical shape.
const instance=new Object3D();instance.visible=false
assert(blocked(100,50,0,empty))
undo();undo()
assert(!blocked(100,50,0,empty)&&!blocked(103,50,0,empty),'visual unmount leaves no ghost')
assert(blocked(100,50,0,dup),'existing static obstruction remains independent')
const elevated=vehicleSolids([{x:120,y:4,z:80,yaw:0,color:'#555555'}],vehicleGeometry,parent)
const leaveElevated=registerVisualEntities(elevated)
assert(!blocked(120,80,0,empty)&&blocked(120,80,4,empty)&&!blocked(120,80,6,empty))
leaveElevated();assert(!blocked(120,80,4,empty))
// Actual bark radius, independent of crown and insignificant landscaping.
const trunks=treeTrunkSolids([[310,0,100,7.8,7.5,0],[313,0,100,7.8,7.5,0],[316,0,100,1.1,.7,0]],'garden',parent)
assert.equal(trunks.length,2)
near(trunks[0].area[2]/2,7.5*trunkRootRatio.garden/metresPerUnit)
assert.equal(trunks[0].shape,'circle')
const leaveTrunks=registerVisualEntities(trunks)
assert(blocked(310,100,0,empty)&&blocked(313,100,0,empty))
assert(!blocked(311.5,100,0,empty)&&!blocked(316,100,0,empty),'no canopy or tiny planting collision')
assert(!blocked(310.4,100.4,0,empty),'root should not block the crown corner')
const [tx,tz]=walkMove(311.5,97,0,6,CAMERA_CONFIG.eyeHeight,empty,()=>0)
near(tx,311.5);near(tz,103)
leaveTrunks();assert(!blocked(310,100,0,empty))
// Both React mount paths call the same physical helpers, and their disposers
// live outside the LOD callback. This is a lifecycle contract, not a claim
// that every possible campus placement has been visually visited.
const vehicleSource=readFileSync('src/engine/components/VehicleBatch.tsx','utf8')
const treeSource=readFileSync('src/engine/components/TreeStand.tsx','utf8')
assert(vehicleSource.includes('registerVisualEntities(vehicleSolids(items,model.near,body.matrixWorld,lengthVariation))'))
assert(vehicleSource.includes('return()=>{removeLod();removeCollision()}'))
assert(treeSource.includes('if(silhouetteOnly||!root.current)return'))
assert(treeSource.includes('return registerVisualEntities(treeTrunkSolids(plants,id,root.current.matrixWorld))'))
assert(treeSource.includes('[plants,id,silhouetteOnly]'))
console.log('PASS: exact transformed near vehicle corners',corners,'parking gaps, elevated solids, static overlap/refcounts, LOD/unmount and measured tree roots.')

