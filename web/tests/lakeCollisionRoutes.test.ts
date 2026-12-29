
// Actual Ruqin lake collision regression: existing geometric footprints,
// navigation step-by-step, and preserved dry-island/water separation.
import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { terrainService } from '../src/service/terrainService'
import { modelSolids } from '../src/service/modelCollision'
import { registerSolids, blocked, walkMoveWithFoot } from '../src/service/walkCollision'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { lakesideKit } from '../src/scenes/eastCampus/components/Lakeside'
import { waterfrontKit,ruqinBoulderSolids } from '../src/scenes/eastCampus/components/RuqinLakeAndPlaza'
import { boardwalkRailSolids } from '../src/scenes/eastCampus/waterfrontPlan'
import { lakeShoreRockSolids,isletRockSolid } from '../src/scenes/eastCampus/components/Waterfront'
import { lakeSpecimenSolids } from '../src/scenes/eastCampus/components/LakeSpecimens'
import { buildCraftLayout } from '../src/scenes/eastCampus/components/LakeBridgeCraft'
import { southBankCollisionKit } from '../src/scenes/eastCampus/components/SouthBank'
import {
  decks,deckX,deckHalfAt,boardwalkRailPoint,eastTrail,westTrail,gateSteps,linkSteps,
  islet,islandSignedDistance,islandSurfaceOffset,section,bridgeTreadSpans,
} from '../src/config/lakePlan'
import { pavilionJoinX,pavilionBridgeJoin,pavilionPoint,pavilionPierCenters,pavilionFurniture } from '../src/config/northPavilionPlan'
import { southBasin,terraceSeats } from '../src/config/southTerrace'
import { shore,bridgeWalkHeight,bridgeHeight } from '../src/config/axisLevels'
import { CAMERA_CONFIG } from '../src/config/campusConfig'

const boxes=[...EAST_CAMPUS_COLLIDERS,...CENTRAL_AXIS_COLLIDERS]
const tr=new Matrix4().makeScale(1.2,1,1.2)
const craft=buildCraftLayout()
const kits=[lakesideKit,waterfrontKit,craft.kit,southBankCollisionKit]
const auto=kits.flatMap(k=>modelSolids(k,tr))
const explicit=[
  ...kits.flatMap(k=>k.solids),...boardwalkRailSolids,
  ...lakeShoreRockSolids,isletRockSolid,...lakeSpecimenSolids,...ruqinBoulderSolids,
]
const releaseAuto=registerSolids(auto,true),releaseExplicit=registerSolids(explicit)
const walk=terrainService.getWalkHeight.bind(terrainService)
const eye=CAMERA_CONFIG.eyeHeight
const near=(a:number,b:number,e=.00001)=>assert(Math.abs(a-b)<=e,a+' != '+b)
type Point=[number,number]
const line=(a:number,b:number,g:(v:number)=>Point):Point[]=>{
  const n=Math.max(1,Math.ceil(Math.abs(b-a)/.055))
  return Array.from({length:n+1},(_,i)=>g(a+(b-a)*i/n))
}
let maxRise=0
function traverse(name:string,points:Point[]){
  for(const way of [points,points.slice().reverse()]){
    let [x,z]=way[0],foot=walk(x,z)
    assert(!blocked(x,z,foot,boxes),name+' blocked entry')
    for(const [u,v] of way.slice(1)){
      const next=walk(u,v,foot+eye)
      maxRise=Math.max(maxRise,Math.abs(next-foot))
      assert(Math.abs(next-foot)<=.320001,name+' discontinuous elevation')
      const [rx,rz,y]=walkMoveWithFoot(x,z,u-x,v-z,foot+eye,boxes,walk)
      near(rx,u,.006);near(rz,v,.006);near(y,next,.001)
      x=rx;z=rz;foot=y
    }
  }
}
// The visible east shore walk is replaced here by a curved boardwalk.
// Preserve the real shrub/stone arrangement: a large stone at the exit
// obstructs a straight spine but the eastern paved side remains passable.
const deck=decks[0]
const knots=[[-66,0],[-54.5,0],[-53.8,.42],[-53.4,.48],[-53.15,.55],[-52.9,.70],
  [-52.5,.82],[-52.2,.84],[-52.0,.70],[-51.7,.43],[-51.5,.10],[-51.3,0],[-11,0]]
const offset=(z:number)=>{
  for(let i=1;i<knots.length;i++){
    const [a,c]=knots[i-1],[b,d]=knots[i]
    if(z<=b)return c+(d-c)*(z-a)/(b-a)
  }
  return 0
}
try {
  traverse('red pavilion join + real S-boardwalk + paved east bank around stone',[
    ...line(pavilionBridgeJoin.north,deck.from,z=>[pavilionJoinX(z),z]),
    ...line(deck.from,deck.to,z=>[deckX(deck,z)+offset(z),z]),
    ...line(deck.to,-11,z=>[eastTrail(z)+offset(z),z]),
  ])
  assert(blocked(325.4,-52.6,walk(325.4,-52.6),boxes),'real exit boulder must remain solid')
  let minCenterWidth=Infinity
  for(let z=-54.4;z<=-51.6;z+=.025){
    const cx=z<=deck.to?deckX(deck,z):eastTrail(z),h=z<=deck.to?deckHalfAt(deck,z):1.06
    const x=cx+offset(z)
    assert(!blocked(x,z,walk(x,z),boxes),'boulder bypass is blocked')
    let lo=x,hi=x
    while(lo-.01>cx-h+.10&&!blocked(lo-.01,z,walk(lo-.01,z),boxes))lo-=.01
    while(hi+.01<cx+h-.10&&!blocked(hi+.01,z,walk(hi+.01,z),boxes))hi+=.01
    minCenterWidth=Math.min(minCenterWidth,(hi-lo)*1.2)
  }
  // This is the permitted center-position interval after collision margins,
  // not a claim of the physical walkway's width.
  assert(minCenterWidth>=.30,'narrowed below usable player position interval')
  traverse('west north shore',line(-87,-5,z=>[westTrail(z),z]))
  traverse('west south shore',line(5,36,z=>[westTrail(z),z]))
  traverse('east south shore',line(10.5,36,z=>[eastTrail(z),z]))
  traverse('north L west half-riser walking aisle',line(-85.1,-73.85,z=>[301.6,z]))
  traverse('north L full-height terrace treads',line(-85.1,-73.85,z=>[311.8,z]))
  traverse('east L return stairs',line(329.1,321.2,x=>[x,-72.7]))
  traverse('dorm link steps and both landings',line(330.1,339.4,x=>[x,linkSteps.center]))
  traverse('gate steps and both landings',line(eastTrail(gateSteps.center)+.9,339.3,x=>[x,gateSteps.center]))
  traverse('24-riser grand lakeside flight',line(332.7,343.8,x=>[x,0]))
  traverse('Zhiyin bridge center 6+6 steps',line(shore.bridgeStart-.8,shore.bridgeEnd+.8,x=>[x,0]))
  traverse('Zhiyin bridge smooth flank',line(shore.bridgeStart-.8,shore.bridgeEnd+.8,x=>[x,2.1]))

  // The step function must correspond to actual visible Kit paving top faces.
  const bridgePaving=lakesideKit.paving.filter(p=>p[6]==='#cbc9c0'||p[6]==='#bfbdb4')
  assert.equal(bridgePaving.length,12)
  for(const p of bridgePaving)near(walk(p[0],p[2]),p[1]+p[4]/2)
  for(const t of bridgeTreadSpans(shore.bridgeStart,shore.bridgeEnd))
    near(bridgeWalkHeight((t.from+t.to)/2,0),bridgeHeight(t.highX)+.03)
  near(walk(shore.bridgeEnd,0)-walk(shore.east,0),.02)

  // Verify real rail protection with no static water boxes involved: the
  // mounted oriented tube segments themselves must stop sideways traversal.
  assert.equal(boardwalkRailSolids.length,300)
  for(const s of boardwalkRailSolids)assert(blocked(s.area[0],s.area[1],s.base,[]),'missing real boardwalk rail')
  const [railX,railZ]=boardwalkRailPoint(deck,72,1),cx=deckX(deck,railZ),y=walk(cx,railZ)
  const [stopX]=walkMoveWithFoot(cx,railZ,railX-cx+.8,0,y+eye,[],walk)
  assert(stopX>cx+.10&&stopX<railX-.10,'walk through real side rail')
  const archX=(shore.bridgeStart+shore.bridgeEnd)/2
  assert(blocked(archX,3.25,walk(archX,3.25),boxes),'missing masonry bridge parapet')
  const [,archStop]=walkMoveWithFoot(archX,0,0,4,walk(archX,0)+eye,boxes,walk)
  assert(archStop<3.25,'walk through masonry parapet')

  // The island has a real dry surface, with no artificial walking connection.
  near(walk(islet.x,islet.z),shore.water+islandSurfaceOffset(islet.x,islet.z))
  assert(!blocked(islet.x,islet.z,walk(islet.x,islet.z),boxes),'dry island blocked by water')
  traverse('dry island patch',line(islet.x-.60,islet.x+.45,x=>[x,islet.z]))
  const [islandStop,iz]=walkMoveWithFoot(islet.x,islet.z,-12,0,walk(islet.x,islet.z)+eye,boxes,walk)
  assert(islandSignedDistance(islandStop,iz)>.10,'left the dry island into water')
  const wz=islet.z,bankX=section(wz,2)+1.15
  assert(blocked((islet.x+section(wz,2))/2,wz,shore.water,boxes),'open water is not blocked')
  const [bankStop]=walkMoveWithFoot(bankX,wz,islet.x-bankX,0,walk(bankX,wz)+eye,boxes,walk)
  assert(bankStop>islet.x+islet.rx,'could walk from bank onto unconnected island')
  assert(blocked(southBasin.x,southBasin.z,walk(southBasin.x,southBasin.z),boxes),'circular basin should stay blocked')

  // Test registered objects against their actual object positions/height.
  for(const [x,z] of pavilionPierCenters)assert(blocked(x,z,walk(x,z),boxes),'red pavilion pier')
  for(const f of Object.values(pavilionFurniture)){
    const [x,z]=pavilionPoint(f.u,f.v)
    assert(blocked(x,z,walk(x,z),boxes),'red pavilion furniture')
  }
  for(const {x,z} of terraceSeats)assert(blocked(x,z,walk(x,z),boxes),'terrace bench')
  for(const s of [...ruqinBoulderSolids,...lakeShoreRockSolids,isletRockSolid,...lakeSpecimenSolids])
    assert(blocked(s.area[0],s.area[1],s.base+s.height*.22,[]),'raw lake rock/tree missing its actual collision')
  // Custom retaining meshes carry actual, segmented 3D collision instead of
  // a broad invisible rectangular obstacle. The remaining valid paths above
  // demonstrate that no staircase opening has been filled.
  const arcs=[
    ...southBankCollisionKit.solids.filter(s=>Math.abs(s.area[3]-.46)<1e-6),
    ...craft.kit.solids.filter(s=>Math.abs(s.area[3]-.32)<1e-6||Math.abs(s.area[3]-.39)<1e-6),
  ]
  assert(arcs.length>=80)
  for(const s of arcs)assert(blocked(s.area[0],s.area[1],s.base+s.height*.22,[]),'raw retaining face')
  console.log('PASS: lake 11 routes both ways, step tops, handrails, true island/water boundary and object collisions;',
    'maximum stair rise=',maxRise.toFixed(3),'m; minimum permitted center-position bypass=',minCenterWidth.toFixed(3),'m')
} finally {
  releaseExplicit();releaseAuto()
}
