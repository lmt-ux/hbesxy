import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { metresPerUnit } from '../src/config/planScale'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { residenceGrade, residenceStairs, belowDeck, indoorBounds, deckBounds } from '../src/config/residenceGrade'
import { dormTwoStairLayout, dormTwoStairStations } from '../src/config/dormCollisionPlan'
import { sceneDorms, type Point } from '../src/config/sitePlan'
import { bikeCourt, lakeDoor } from '../src/config/axisLevels'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { Kit } from '../src/engine/siteKit/kitBuilder'
import { addNorthDorm } from '../src/scenes/eastCampus/components/NorthDormBuilder'
import { residenceKit } from '../src/scenes/eastCampus/components/ResidenceTerraces'
import { westDormInnerKit } from '../src/scenes/eastCampus/components/WestDormInnerStreet'
import { dormCourtLandscapeKit } from '../src/scenes/eastCampus/components/DormCourtLandscape'
import { dormEntryKit } from '../src/scenes/eastCampus/components/DormEntryParking'
import { lakesideDormCourtKit } from '../src/scenes/eastCampus/components/LakesideDorms'
import { dormLakeApproachKit } from '../src/scenes/eastCampus/components/DormLakeApproach'
import { dormSouthCourtKit } from '../src/scenes/eastCampus/components/DormSouthCourtWalk'
import { buildCommercialStreet } from '../src/scenes/eastCampus/components/commercialStreetKit'
import { terrainService } from '../src/service/terrainService'
import { blocked, registerSolids, walkMove } from '../src/service/walkCollision'
import { registerKitSolids } from '../src/service/modelCollision'

const foot = terrainService.getWalkHeight.bind(terrainService)
const eyeHeight=CAMERA_CONFIG.eyeHeight
const ground=terrainService.getHeight.bind(terrainService)
const high=residenceGrade(405,-145)+3.28
const tr=new Matrix4().makeScale(metresPerUnit,1,metresPerUnit)
const shell=new Kit()
for(const id of [3,4,5,6,7,8,9,10,11,14] as const)addNorthDorm(shell,id,false)
const commercial=buildCommercialStreet(false)
const kits=[shell,commercial.kit,commercial.parking.pieces,residenceKit,westDormInnerKit,dormCourtLandscapeKit,
  dormEntryKit,lakesideDormCourtKit,dormLakeApproachKit,dormSouthCourtKit]
const lowBoxes=EAST_CAMPUS_COLLIDERS.concat(indoorBounds)
const highBoxes=EAST_CAMPUS_COLLIDERS.concat(deckBounds)

// Same collision registration and disposal entry used by SiteKit's mounted
// effect. Use actual generated pieces, not substitute boxes.
const clean=kits.map(kit=>registerKitSolids(kit,tr))
let totalSteps=0
function march(label:string,from:Point,to:Point,expectClear=true){
  const dx=to[0]-from[0],dz=to[1]-from[1]
  let [x,z]=from,eye=foot(x,z)+eyeHeight,maxStep=0,stops=0
  const count=Math.ceil(Math.hypot(dx,dz)/.05)
  for(let i=0;i<count;i++){
    const [u,v]=walkMove(x,z,dx/count,dz/count,eye,belowDeck(eye)?lowBoxes:highBoxes,foot)
    if(Math.hypot(u-x,v-z)<.001)stops++
    const next=foot(u,v,eye)
    maxStep=Math.max(maxStep,Math.abs(next-(eye-eyeHeight)))
    eye=next+eyeHeight;x=u;z=v
  }
  const miss=Math.hypot(x-to[0],z-to[1])
  if(expectClear){
    assert(miss<1e-6&&stops===0,label+' interrupted at '+x+','+z)
    assert(maxStep<=.32,label+' excessive rise '+maxStep)
    totalSteps+=count
  }
  else assert(miss>=.45&&stops>0,label+' crossed a guardrail')
  return {x,z,y:eye-eyeHeight,maxStep}
}
try{
  for(const s of residenceStairs){
    const d=s.run*2+s.landing
    const at=(u:number):Point=>s.axis==='east'?[s.x+u,s.z]:[s.x,s.z-u]
    const a=march('public '+s.axis+' ascent',at(-.5),at(d+.25))
    const b=march('public '+s.axis+' descent',at(d+.25),at(-.5))
    assert(Math.abs(a.y-s.to)<.001 && Math.abs(b.y-s.from)<.001)
    // Compare every physical tread's top against the actual sampled floor.
    for(const [begin,len,count] of [[0,s.run,s.steps],[s.run,s.landing,1],[s.run+s.landing,s.run,s.steps]]){
      if(!len)continue
      for(let i=0;i<count;i++){
        const pitch=len/count,[x,z]=at(begin+(i+.5)*pitch)
        const item=residenceKit.paving.find(p=>Math.abs(p[0]-x)<1e-7&&Math.abs(p[2]-z)<1e-7&&
          Math.abs(p[3]-(s.axis==='east'?pitch:s.width))<1e-7&&Math.abs(p[5]-(s.axis==='east'?s.width:pitch))<1e-7)
        assert(item,'public stair tread missing')
        const y=item[1]+item[4]/2
        assert(Math.abs(foot(x,z,y+eyeHeight)-y)<1e-8,'public tread walk offset')
      }
    }
  }
  const oneUp=march('#1 short stair ascent',[436.34,-116.7],[436.34,-113.5])
  const oneDown=march('#1 short stair descent',[436.34,-113.5],[436.34,-116.7])
  assert(Math.abs(oneUp.y-5.41)<.001 && Math.abs(oneDown.y-4.65)<.001)
  let treads=0
  for(const st of dormTwoStairStations){
    const a=dormTwoStairLayout(st,ground,high)
    assert.equal(a.n,19)
    const low:[number,number]=[a.lowX-.3,a.z],top:[number,number]=[a.highX+.5,a.z]
    const up=march('#2 steel ascent '+a.highX,low,top)
    const down=march('#2 steel descent '+a.highX,top,low)
    assert(Math.abs(up.y-a.high)<1e-8&&Math.abs(down.y-a.low)<1e-8)
    assert(up.maxStep<.185&&down.maxStep<.185)
    const before=totalSteps
    const door=march('#2 landing '+a.highX,top,[a.highX+.5,-153.45])
    assert(Math.abs(door.y-a.high)<1e-8)
    totalSteps=before // Count stair movements separately from the landing.
    for(const side of [-1,1])march('#2 handrail '+a.highX, [a.highX-2.5,a.z],[a.highX-2.5,a.z+side*.95],false)
    for(let j=0;j<a.n;j++){
      const x=a.lowX+(j+.5)*a.pitch,z=a.z
      const p=westDormInnerKit.boxes.filter(p=>Math.abs(p[0]-x)<1e-8&&p[2]===z&&Math.abs(p[3]-(a.pitch+.018))<1e-7&&p[5]===a.w)
      assert.equal(p.length,1,'steel tread missing')
      const y=p[0][1]+p[0][4]/2
      assert(Math.abs(foot(x,z,y+eyeHeight)-y)<1e-8)
      treads++
    }
    const under=ground(a.highX-1,a.z)+.12
    assert(Math.abs(foot(a.highX-1,a.z,under+eyeHeight)-under)<1e-8,'upper flight lifted lower pedestrian')
  }
  assert.equal(treads,38)
  assert.equal(totalSteps,1424)
  const approachUp=march('dorm 12 courtyard entrance ascent',[bikeCourt.door,-83.2],[bikeCourt.door,-81.72])
  const approachDown=march('dorm 12 courtyard entrance descent',[bikeCourt.door,-81.72],[bikeCourt.door,-83.2])
  assert(Math.abs(approachUp.y-.675)<1e-8&&Math.abs(approachDown.y-.255)<1e-8)
  const lakeUp=march('dorm link lake entrance ascent',[340.3,lakeDoor.z],[342.55,lakeDoor.z])
  const lakeDown=march('dorm link lake entrance descent',[342.55,lakeDoor.z],[340.3,lakeDoor.z])
  assert(Math.abs(lakeUp.y-.58)<1e-8&&Math.abs(lakeDown.y-.02)<1e-8)
  assert.equal(totalSteps,1574)
  for(const [id,[x,z]] of Object.entries(sceneDorms)){
    assert(blocked(x,z,foot(x,z),EAST_CAMPUS_COLLIDERS),'dorm shell walk-through '+id)
  }
  for(const [x,z] of [[458.3,-153.05],[571,-119.2],[611,-119.2],[364.55,-144.2],[364.55,-140.4],[477.5,-117.96],[500.2,-117.96],[522.9,-117.96],[462.5,-120.2]]){
    assert(blocked(x,z,foot(x,z),[]),'dorm bench walk-through '+x)
  }
}finally{clean.forEach(f=>f())}

// Each individually visible covered vehicle and each rack tube has a
// matching oriented footprint; neighboring rack lanes remain unobstructed.
let covers=0,rods=0,total=0
for(const k of [westDormInnerKit,dormCourtLandscapeKit,dormEntryKit,lakesideDormCourtKit]){
  const unregister=registerSolids(k.solids)
  try{
    for(const s of k.solids){
      assert(s.area.every(Number.isFinite)&&s.area[2]>0&&s.area[3]>0&&s.height>0&&Number.isFinite(s.base))
      assert(blocked(s.area[0],s.area[1],s.base-.30,[]),'solid is missing')
      total++
      if(s.height>1.2&&s.area[2]>.4&&s.area[3]>1.2){
        assert(blocked(s.area[0],s.area[1],s.base,[]),'covered vehicle is missing')
        covers++
      }
      if(s.area[3]<.09&&s.height<.35)rods++
    }
    if(k===dormCourtLandscapeKit){
      for(let x=535.1;x<=538.4;x+=.05){
        const z=-124.12
        assert(!blocked(x,z,ground(x,z)+.12,[]),'rack passage blocked')
      }
    }
  }finally{unregister()}
}
assert.equal(covers,49)
assert.equal(rods,802)
assert.equal(total,852)
console.log('PASS: dorm collision 7 stairs / 14 directions / 1574 movements, 38 steel treads, rail stops, 49 covered bikes, 802 rack tube segments; no rack passage blockage.')

