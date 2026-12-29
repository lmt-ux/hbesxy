import assert from 'node:assert/strict'
import { DoubleSide, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { metresPerUnit } from '../src/config/planScale'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { stair, stairRun, stairRise, aisleY, terrace, lightwell, marketGroundBounds, marketUpperBounds } from '../src/config/marketPlan'
import { belowDeck, indoorBounds, deckBounds } from '../src/config/residenceGrade'
import { SHUANGZHI_COLLIDERS } from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import { boxStairFlight, boxStairKit, boxStairGeometryStats } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaStairDetail'
import { boxPlazaStructureKit } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaStructure'
import { buildBoxPlazaAndRoundaboutKit } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCompound'
import { buildBoxCraftLayout } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCraft'
import { boxPlazaInteriorKit } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaInteriorCeiling'
import { buildBoxPlazaGroundFloorDetail } from '../src/scenes/shuangzhiAvenue/components/BoxPlazaGroundFloorDetail'
import { registerKitSolids } from '../src/service/modelCollision'
import { blocked, walkMoveWithFoot } from '../src/service/walkCollision'
import { terrainService } from '../src/service/terrainService'
import type { Point } from '../src/config/sitePlan'

// Exact current generated plate, sampled in the same plan/metre frame as
// terrainService. Test at three offsets, not the small chamfer on each nose.
const foot=terrainService.getWalkHeight.bind(terrainService),eye=CAMERA_CONFIG.eyeHeight
const plate=new Mesh(boxStairFlight,new MeshBasicMaterial({side:DoubleSide}))
plate.updateMatrixWorld(true)
let maxError=0
for(let i=0;i<stair.count;i++)for(const dz of [-.6,0,.6]){
  const x=stair.foot-(i+.5)*stairRun,z=stair.z+dz,y=aisleY+(i+1)*stairRise
  const hit=new Raycaster(new Vector3(x,terrace.y+2,z),new Vector3(0,-1,0)).intersectObject(plate)[0]
  assert(hit,'missing real steel tread '+i)
  maxError=Math.max(maxError,Math.abs(hit.point.y-y),Math.abs(hit.point.y-foot(x,z,y+eye)))
}
assert(maxError<1e-6,'steel tread height mismatch: '+maxError)
assert.deepEqual(boxStairGeometryStats,{steps:22,slopedPanels:2,balconyPanels:11,solidGuards:61})

// Actual SiteKit's mount/dispose function for the new stair and other local
// scene components as mounted in the first-person campus, no dummy boxes.
const compound=buildBoxPlazaAndRoundaboutKit(false)
const craft=buildBoxCraftLayout()
const furnishings=buildBoxPlazaGroundFloorDetail()
const kits=[boxStairKit,boxPlazaStructureKit,compound.kit,craft.kit,boxPlazaInteriorKit,furnishings.kit]
const tr=new Matrix4().makeScale(metresPerUnit,1,metresPerUnit)
const cleanup=kits.map(kit=>registerKitSolids(kit,tr))
const groundSet=new Set(marketGroundBounds),lower=SHUANGZHI_COLLIDERS.concat(indoorBounds)
const upper=SHUANGZHI_COLLIDERS.filter(b=>!groundSet.has(b)).concat(deckBounds,marketUpperBounds)
const boxes=(height:number)=>belowDeck(height)?lower:upper
let moves=0
function march(label:string,from:Point,to:Point,startY:number,clear=true){
  let [x,z]=from,y=startY,stops=0,maxStep=0
  assert(!blocked(x,z,y,boxes(y+eye)),label+' starts obstructed')
  const dx=to[0]-x,dz=to[1]-z,n=Math.ceil(Math.hypot(dx,dz)/.04)
  for(let i=0;i<n;i++){
    const [u,v,f]=walkMoveWithFoot(x,z,dx/n,dz/n,y+eye,boxes,foot)
    if(Math.hypot(u-x,v-z)<.001)stops++
    maxStep=Math.max(maxStep,Math.abs(f-y));x=u;z=v;y=f
  }
  const miss=Math.hypot(x-to[0],z-to[1])
  if(clear){
    assert(miss<1e-6&&stops===0,label+' stopped at '+x+','+z+' foot '+y)
    assert(maxStep<=.32,label+' jump')
    moves+=n
  } else assert(miss>=.35&&stops>0,label+' was crossed')
  return {x,z,y,maxStep}
}
try{
  for(const dz of [-.6,0,.6]){
    const low:Point=[stair.foot+.45,stair.z+dz],high:Point=[stair.top-.45,stair.z+dz]
    const up=march('steel stair ascent '+dz,low,high,aisleY)
    const down=march('steel stair descent '+dz,high,low,terrace.y)
    assert(Math.abs(up.y-terrace.y)<1e-8&&Math.abs(down.y-aisleY)<1e-8)
    assert(Math.abs(up.maxStep-stairRise)<1e-8&&Math.abs(down.maxStep-stairRise)<1e-8)
  }
  assert.equal(moves,1080)
  const entrance:Point=[223,-130.5],base:Point=[stair.foot+.45,stair.z]
  assert(Math.abs(march('central atrium to lower stair',entrance,base,aisleY).y-aisleY)<1e-8)
  assert(Math.abs(march('lower stair to central atrium',base,entrance,aisleY).y-aisleY)<1e-8)
  const sx=(stair.top+stair.foot)/2,h=foot(sx,stair.z,aisleY+(stair.count/2+1)*stairRise+eye)
  march('north stair side railing',[sx,stair.z],[sx,stair.z-2],h,false)
  march('south stair side railing',[sx,stair.z],[sx,stair.z+2],h,false)
  march('upper void east guard',[stair.foot+.9,stair.z],[stair.foot-.8,stair.z],terrace.y,false)
  march('upper lightwell west guard',[lightwell.west-.8,-129],[lightwell.west+.85,-129],terrace.y,false)
  march('upper lightwell east guard',[lightwell.east+.8,-129],[lightwell.east-.85,-129],terrace.y,false)
  march('upper lightwell north guard',[227.5,lightwell.north-.9],[227.5,lightwell.north+.7],terrace.y,false)
  march('upper lightwell south guard',[227.5,lightwell.south+.8],[227.5,lightwell.south-.7],terrace.y,false)
  assert(Math.abs(march('floor beneath overhead lightwell guard',[lightwell.west-.8,-129],
    [lightwell.west+.85,-129],aisleY).y-aisleY)<1e-8)
  // Mounted rail blocks even without static AABB approximation, and does not
  // turn the open lower atrium into an invisible wall.
  assert(blocked(lightwell.west,-129,terrace.y,[]))
  assert(!blocked(lightwell.west,-129,aisleY,[]))
  assert(blocked(stair.foot,stair.z,terrace.y,[]))
  assert(!blocked(stair.foot,stair.z,aisleY+stairRise,[]))
}finally{cleanup.forEach(f=>f())}
assert(!blocked(lightwell.west,-129,terrace.y,[]),'unmounted guard leaked collision')
console.log('PASS: box plaza 22 real steel treads x3 raycasts, 1080 ascent/descent movements, atrium clearance, upper and lower distinct guard collision.')

