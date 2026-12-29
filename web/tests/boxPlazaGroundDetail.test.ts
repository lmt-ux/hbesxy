import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { modelSolids,registerKitSolids } from '../src/service/modelCollision'
import { blocked,walkMoveWithFoot } from '../src/service/walkCollision'
import { terrainService } from '../src/service/terrainService'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { buildBoxPlazaGroundFloorDetail,boxGroundTableGroups } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaGroundFloorDetail'
const {kit,rods,displayGlass}=buildBoxPlazaGroundFloorDetail()
const matrix=new Matrix4().makeScale(1.2,1,1.2), models=modelSolids(kit,matrix), remove=registerKitSolids(kit,matrix)
const colliders=[...SHUANGZHI_COLLIDERS,...CENTRAL_AXIS_COLLIDERS,...EAST_CAMPUS_COLLIDERS]
const walk=terrainService.getWalkHeight.bind(terrainService)
assert.equal(boxGroundTableGroups.length,8)
let blockedItems=0
for(const {area,base,height} of kit.solids){const [x,z,w,d,yaw=0]=area;assert([x,z,w,d,yaw,base,height].every(Number.isFinite)&&w>0&&d>0&&height>0);assert(blocked(x,z,base,[]),'missing entity');blockedItems++}
const paths=[
['west north/south 1',[223.35,-147.2],[223.35,-113.15]],
['west north/south 2',[224.35,-147.2],[224.35,-113.15]],
['west north/south 3',[225.35,-147.2],[225.35,-113.15]],
['east-west cross',[220.9,-130.5],[240.45,-130.5]],
['stair approach',[224.35,-130.5],[219.7,-130.5]],
['noodle entry',[228.0,-142.65],[229.60,-142.65]],
['zhang South entry',[228.0,-138.05],[229.60,-138.05]],
['west orange side entry',[223.4,-138.58],[222.00,-138.58]],
['west earlier entry',[223.4,-140.5],[222.0,-140.5]],
] as const
let passed=0,maxRise=0
for(const [name,a,b] of paths)for(const reverse of [false,true]){
 const [s,e]=reverse?[b,a]:[a,b], n=Math.ceil(Math.hypot(e[0]-s[0],e[1]-s[1])/.035)
 let x=s[0],z=s[1],foot=walk(x,z)
 for(let i=1;i<=n;i++){
   const tx=s[0]+(e[0]-s[0])*i/n,tz=s[1]+(e[1]-s[1])*i/n
   const p=walkMoveWithFoot(x,z,tx-x,tz-z,foot+1.75,colliders,walk)
   assert(Math.hypot(p[0]-tx,p[1]-tz)<1e-6, name+' '+reverse+' blocked at '+[tx,tz])
   maxRise=Math.max(maxRise,Math.abs(p[2]-foot));[x,z,foot]=p
 }
 assert(Math.hypot(x-e[0],z-e[1])<1e-6,name+' did not reach endpoint');passed++
}
let badSupport=[]
for(const {area,base,height} of kit.solids){const [x,z]=area,ground=walk(x,z);if(Math.abs(ground-base)>.02&&height>.35)badSupport.push({x,z,base,ground,height})}
assert.equal(passed,18)
assert.equal(blockedItems,54)
assert(models.length>100)
assert(maxRise<=.32)
// The hinged door deliberately hangs 8 cm above its supporting threshold.
assert.equal(badSupport.length,1)
assert(Math.abs(badSupport[0].x-222.445)<1e-6&&Math.abs(badSupport[0].z+137.77)<1e-6&&Math.abs(badSupport[0].base-badSupport[0].ground-.08)<.001)
assert(rods.index!.count/3<40000&&displayGlass.index!.count/3===20)
console.log('PASS: box ground detail 18 bidirectional routes, 54 actual object solids, maximum riser '+maxRise.toFixed(5)+'m.')
remove();rods.dispose();displayGlass.dispose()
