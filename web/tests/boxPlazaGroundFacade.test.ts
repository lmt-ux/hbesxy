import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { boxGroundModules, boxGroundInteriorWalk, boxInnerFaces } from '../src/config/boxGroundFacadePlan'
import { lightwell, stair } from '../src/config/marketPlan'
import { metresPerUnit } from '../src/config/planScale'
import { SHUANGZHI_COLLIDERS as boxes } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { buildBoxPlazaAndRoundaboutKit } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCompound'
import { boxPlazaStructureKit } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaStructure'
import { buildBoxCraftLayout } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCraft'
import { buildBoxPlazaGroundFloorDetail } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaGroundFloorDetail'
import { registerKitSolids } from '../src/service/modelCollision'
import { blocked, walkMoveWithFoot } from '../src/service/walkCollision'
import { terrainService } from '../src/service/terrainService'

const near = (a:number,b:number,eps=1e-6) => assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`)
const walk = (x:number,z:number,e:number) => terrainService.getWalkHeight(x,z,e)
const hit = (x:number,z:number,e=1.98) => blocked(x,z,walk(x,z,e),boxes)
const move = (x:number,z:number,dx:number,dz:number,e=1.98) => walkMoveWithFoot(x,z,dx,dz,e,boxes,walk)
near((boxInnerFaces.east-boxInnerFaces.west)*metresPerUnit,8.76)
assert.equal(boxGroundModules.length,9)
// Check that no newly-deepened store touches either the actual lightwell
// footprint or the central steel stair flight (all paths on the same datum).
for(const m of boxGroundModules){
  const intersects=(x0:number,x1:number,z0:number,z1:number)=>m.x0<x1&&m.x1>x0&&m.z0<z1&&m.z1>z0
  assert.equal(intersects(lightwell.west,lightwell.east,lightwell.north,lightwell.south),false)
  assert.equal(intersects(stair.top,stair.foot,stair.z-stair.width/2,stair.z+stair.width/2),false)
}
assert.equal(boxGroundInteriorWalk(210,-123),undefined,'west-side outside approach remains outside shop')
near(boxGroundInteriorWalk(220.65,-140.5)!, .62)
near(boxGroundInteriorWalk(230.6,-138.1)!, .53)

// Real mounted geometry, not fixture boxes: the compound shell, actual stair
// + roof structure, surrounding craft and the photographed stall furniture.
const shell = buildBoxPlazaAndRoundaboutKit(false)
const craft = buildBoxCraftLayout()
const details=buildBoxPlazaGroundFloorDetail()
const matrix=new Matrix4().makeScale(metresPerUnit,1,metresPerUnit)
const cleanup=[shell.kit,boxPlazaStructureKit,craft.kit,details.kit].map(k=>registerKitSolids(k,matrix))
try {
  assert.ok(shell.panes.length>=10,'actual translucent glazing, not opaque front cubes')
  for(const p of shell.panes) assert.ok(hit(p.x,p.z),`closed glazing ${p.x},${p.z}`)
  // All four genuine access doors/adjacent counter passage remain enterable
  // both ways. Test actual thresholds and the model of the cabinet itself.
  const openings=[
    {x:228.3,z:-142.65,dx:2.5,floor:.53,through:229.65}, // Badong
    {x:228.4,z:-138.1,dx:2.2,floor:.53,through:230.2}, // Zhang Liang
    {x:223.15,z:-140.5,dx:-2.5,floor:.62,through:221.3}, // Xianglaban side door
    {x:223.15,z:-138.7,dx:-2.5,floor:.62,through:221.3}, // wooden counter side access
  ]
  for(const q of openings){
    const p=move(q.x,q.z,q.dx,0)
    assert.ok(q.dx>0?p[0]>q.through:p[0]<q.through,`open door stopped at ${p}`)
    near(p[2],q.floor)
    const back=move(p[0],p[1],q.x-p[0],0,p[2]+1.75)
    near(back[0],q.x);near(back[1],q.z);near(back[2],.23)
  }
  const counter=move(223.15,-137.35,-2.5,0)
  assert.ok(counter[0]>222.1,'real wooden counter remains an obstacle')
  for(const [x,z] of [[229.4,-144.6],[229.4,-140],[222.1,-134.6],
    [222.1,-143.5],[240.23,-143],[209.28,-142.5]])assert.ok(hit(x,z),`wall or closed facade ${x},${z}`)
  for(const [x,z] of [[223,-147.4],[226,-132],[224,-130.5],[223.6,-140],
    [224.4,-138],[227,-130.5]])assert.equal(hit(x,z),false,`clear public lane ${x},${z}`)
  // Five parallel full-length routes representing the right-hand aisle.
  for(const x of [223.6,224,224.4,224.7,225.1]){
    const p=move(x,-147.5,0,22.9);near(p[1],-124.6)
    near(move(p[0],p[1],0,-22.9,p[2]+1.75)[1],-147.5)
  }
  // Four complete east-west routes through the real central opening.
  for(const z of [-131.5,-130.5,-129.8,-128.5]){
    const p=move(223.5,z,15.8,0);near(p[0],239.3)
    near(move(p[0],p[1],-15.8,0,p[2]+1.75)[0],223.5)
  }
} finally { cleanup.forEach(f=>f());shell.skins.dispose() }
console.log('PASS: Box Plaza 8.76 m ground aisle, actual open bays and cabinet/closed glass, five 2-way aisles and four 2-way cross routes.')
