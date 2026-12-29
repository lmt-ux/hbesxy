import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { CAMERA_CONFIG } from '../src/config/campusConfig'
import { metresPerUnit } from '../src/config/planScale'
import { aisleHalf, crossWalk, frontWalk, rearDoor, rearWellCopingTop, standSteps, tiers, upperStandStair, wings } from '../src/config/standPlan'
import { floor } from '../src/config/sportsPlan'
import { terrainService } from '../src/service/terrainService'
import { blocked, walkMoveWithFoot } from '../src/service/walkCollision'
import { registerKitSolids } from '../src/service/modelCollision'
import { Kit } from '../src/engine/siteKit/kitBuilder'
import { EAST_CAMPUS_COLLIDERS as walls } from '../src/scenes/eastCampus/eastCampus.config'
import { makeStadium } from '../src/scenes/eastCampus/components/Stadium'

const E=CAMERA_CONFIG.eyeHeight,walk=terrainService.getWalkHeight.bind(terrainService)
const kit=makeStadium(false),world=new Matrix4().makeScale(metresPerUnit,1,metresPerUnit)
const release=registerKitSolids(kit,world)
const upper=tiers[9].back,lower=crossWalk.back
const isUpper=(z:number)=>standSteps.filter(t=>t.z===z&&t.left>=upper-1e-7&&t.right<=lower+1e-7)
const rearTreads=(z:number)=>standSteps.filter(t=>t.z===z&&t.left>=rearDoor.x-1e-7&&t.right<=lower+1e-7)
const eq=(a:number,b:number,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
let steps=0,paths=0,probes=0,peak=0,sideStops=0,sky=0
type Pt=readonly[number,number]
function travel(pts0:Pt[]){
  for(const dir of [0,1]){
    const pts=dir?[...pts0].reverse():pts0
    let [x,z]=pts[0],foot=walk(x,z)
    assert(!blocked(x,z,foot,walls),'initial stair position blocked '+[x,z,foot])
    for(const target of pts.slice(1)){
      const a=[x,z],b=target,n=Math.ceil(Math.hypot(b[0]-x,b[1]-z)/.043)
      for(let i=1;i<=n;i++){
        const tx=a[0]+(b[0]-a[0])*i/n,tz=a[1]+(b[1]-a[1])*i/n
        const [nx,nz,y]=walkMoveWithFoot(x,z,tx-x,tz-z,foot+E,walls,walk)
        assert(Math.hypot(nx-tx,nz-tz)<1e-6,'real stair obstructed '+[tx,tz,nx,nz,foot,y])
        peak=Math.max(peak,Math.abs(y-foot));[x,z,foot]=[nx,nz,y];steps++
      }
      eq(x,b[0]);eq(z,b[1]);eq(foot,walk(x,z))
    }
    paths++
  }
}
try{
  eq(rearDoor.lintel,upper)
  eq(rearDoor.half,aisleHalf)
  eq(rearWellCopingTop(upper),tiers[9].y+.145)
  eq(rearWellCopingTop(lower),crossWalk.y+.145)
  for(const w of wings){
    eq(w.rear,w.midAisle)
    const central=rearTreads(w.rear)
    assert.equal(central.length,16,'central well must have just its real rear 16 steps')
    assert.equal(rearTreads(w.oldRear).length,0,'misplaced old rear stair remained')
    assert.equal(isUpper(w.outer).length,upperStandStair.count,'independent outer stair removed')
    assert.equal(isUpper(w.stage).length,upperStandStair.count,'independent stage stair removed')
    const run=(lower-rearDoor.x)/16
    for(let i=0;i<central.length;i++){
      const t=central[i],x=(t.left+t.right)/2
      eq(t.left,rearDoor.x+i*run);eq(t.right,rearDoor.x+(i+1)*run)
      eq(t.width,rearDoor.half*2)
      eq(t.y,.05+(crossWalk.y-.05)*(i+1)/16)
      assert(kit.boxes.some(([px,py,pz,pw,ph,pd])=>Math.abs(px-x)<1e-7&&pz===w.rear&&
        Math.abs(pw-(t.right-t.left))<1e-7&&Math.abs(py+ph/2-floor-t.y)<1e-7&&Math.abs(pd-t.width)<1e-7))
      for(const dz of [-.55,0,.55]){
        const z=w.rear+dz,y=walk(x,z)
        eq(y,floor+t.y)
        assert(!blocked(x,z,y,walls),'well tread overlaps a physical wall/seat '+[x,z])
        const overhead=kit.boxes.filter(([px,py,pz,pw,ph,pd,,yaw=0,pitch=0,roll=0])=>
          !yaw&&!pitch&&!roll&&Math.abs(x-px)<pw/2&&Math.abs(z-pz)<pd/2&&py-ph/2>y+.32)
        for(const [,py,,,ph] of overhead)assert(py-ph/2>=y+E-1e-7,'rear stair headroom violated')
        // Beyond the actual doorway lintel/back-wall thickness, no hidden
        // upper stair, suspended seat slab or opaque deck spans the well.
        if(x>rearDoor.lintel+.16){
          assert(!overhead.length,'new open well has an overhead covering '+[x,z])
          sky++
        }
        probes++
      }
    }
    // Existing exterior gallery is a real single level. Verify five
    // available centre lines (not an invented teleport) connecting the old
    // entrance's gallery position to the central rear door.
    for(const x of [502.9,503.15,503.4,503.65,503.9])
      travel([[x,w.oldRear],[x,w.rear]])
    travel([[503.15,w.oldRear],[503.15,w.rear],[519,w.rear]])
    for(const dz of [-.55,0,.55])travel([[503.15,w.rear+dz],[519,w.rear+dz]])
    travel([[519,w.outer],[505.75,w.outer]])
    travel([[519,w.stage],[505.75,w.stage]])
    for(const row of tiers.slice(2)){
      assert(blocked(row.x,w.oldRear,floor+row.y,walls),'restored old rear seats not solid')
      assert(kit.boxes.some(([x,y,z,width,h,d])=>Math.abs(x-row.x)<.001&&Math.abs(z-w.oldRear)<=.55&&
        Math.abs(y-floor-row.y-.167)<.001&&width===.43&&h===.083&&d===.49),'old rear seat missing')
      for(const sign of [-1,1])assert(blocked(row.x,w.rear+sign*(aisleHalf+.28),floor+row.y,walls),'adjacent seat row not blocked')
    }
    // The actual side wall must stop the avatar even without the static
    // surrounding-seat barrier. Check several lower stair heights.
    for(const t of central.filter((_,i)=>i>=2&&i%4===2)){
      const x=(t.left+t.right)/2,y=floor+t.y
      for(const sign of [-1,1]){
        const [nx,nz]=walkMoveWithFoot(x,w.rear,0,sign*2,y+E,[],()=>y)
        eq(nx,x)
        assert(Math.abs(nz-w.rear)>.55&&Math.abs(nz-w.rear)<rearDoor.half+.08,'well cheek failed to stop player '+[x,nz])
        sideStops++
      }
    }
    eq(walk(512.35,w.outer),floor+crossWalk.y)
    eq(walk(515,w.outer),floor+frontWalk.y)
  }
  assert(peak<=.200001,'unexpected vertical step '+peak)
}finally{release()}

// Isolate the actual black upper guard rails above the lower well: adjacent
// seat blocks or concrete cheeks cannot accidentally satisfy this check.
// The guard rail needs to stop an upper-level player from falling in, but
// must not block lower-level circulation merely because the X/Z coincide.
const railOnly=new Kit(),railOffset=rearDoor.half+.085
for(const w of wings)for(const sign of [-1,1]){
  const z=w.rear+sign*railOffset
  const members=kit.boxes.filter(([x,,pz,,,,color])=>Math.abs(pz-z)<1e-8&&x>=upper-1e-6&&x<=lower+1e-6&&color==='#222930')
  assert(members.length>35,'black railing missing or not densely modelled')
  railOnly.boxes.push(...members)
  assert(!kit.boxes.some(([x,,pz,,,,color])=>Math.abs(pz-(w.oldRear+sign*railOffset))<1e-8&&x>=upper-1e-6&&x<=lower+1e-6&&color==='#222930'),'old visible black well remained')
}
const off=registerKitSolids(railOnly,world)
let railChecks=0
try{
  for(const w of wings)for(const x of [506.1,507.6,509.0,510.5]){
    const y=floor+rearWellCopingTop(x)-.145
    for(const sign of [-1,1]){
      const z=w.rear+sign*railOffset
      assert(blocked(x,z,y,[]),'actual black top rail missing at '+[x,z,y])
      assert(!blocked(x,z,y-3,[]),'upper rail creates a ghost at lower height')
      const from=z+sign*.75
      const [nx,nz]=walkMoveWithFoot(x,from,0,-sign*1.8,y+E,[],()=>y)
      eq(nx,x)
      assert(Math.abs(nz-w.rear)>railOffset,'crossed top rail into shaft '+[x,z,nz])
      railChecks++
    }
  }
}finally{off()}
for(const w of wings)assert(!blocked(508.5,w.rear+railOffset,floor+rearWellCopingTop(508.5),[]),'rail collision leaked')
console.log('PASS: central open rear well, '+probes+' actual yellow tread probes / '+sky+' uncovered rays, '+paths+' bidirectional routes / '+steps+' steps, '+sideStops+' lower cheek + '+railChecks+' isolated top rail stops; peak '+peak.toFixed(3)+'m, restored old seats and gallery connections.')
