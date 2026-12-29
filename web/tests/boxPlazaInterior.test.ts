import assert from 'node:assert/strict'
import {DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {metresPerUnit} from '../src/config/planScale'
import {CAMERA_CONFIG} from '../src/config/campusConfig'
import {innerAisle,aisleY,lightwell,stair,storefronts,marketGroundBounds,marketUpperBounds} from '../src/config/marketPlan'
import {boxGroundModules} from '../src/config/boxGroundFacadePlan'
import {belowDeck,indoorBounds,deckBounds} from '../src/config/residenceGrade'
import {terrainService} from '../src/service/terrainService'
import {registerKitSolids} from '../src/service/modelCollision'
import {blocked,walkMoveWithFoot} from '../src/service/walkCollision'
import {SHUANGZHI_COLLIDERS} from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config'
import {boxPlazaPavingPatches,boxPlazaPavingY,boxPlazaPavingGeometries} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaGroundPaving'
import {boxPlazaCeilingPatches,boxPlazaInteriorKit} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaInteriorCeiling'
import {boxPlazaStructureKit} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaStructure'
import {boxStairKit} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaStairDetail'
import {buildBoxPlazaAndRoundaboutKit} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCompound'
import {buildBoxCraftLayout} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaCraft'
import {buildBoxPlazaGroundFloorDetail} from '../src/scenes/shuangzhiAvenue/components/BoxPlazaGroundFloorDetail'
import {marketParking} from '../src/scenes/shuangzhiAvenue/components/MarketWalk'
type Rect=readonly[number,number,number,number]
type Point=readonly[number,number]
const area=([a,b,c,d]:Rect)=>(b-a)*(d-c)
const overlap=(a:Rect,b:Rect)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0]))*
  Math.max(0,Math.min(a[3],b[3])-Math.max(a[2],b[2]))
const patches=boxPlazaPavingPatches.flat()
assert(Math.abs(patches.reduce((sum,p)=>sum+area(p),0)-31.6*34.3)<1e-8)
for(let i=0;i<patches.length;i++)for(let j=0;j<i;j++)assert(overlap(patches[i],patches[j])<1e-10,'overlapping floor geometry')
assert(Math.abs((innerAisle.east-innerAisle.west)*metresPerUnit-8.76)<1e-10)
const well:Rect=[lightwell.west,lightwell.east,lightwell.north,lightwell.south]
const flight:Rect=[stair.top,stair.foot,stair.z-stair.width/2,stair.z+stair.width/2]
for(const p of boxPlazaCeilingPatches){
  assert(overlap(p,well)<1e-10,'false roof crosses lightwell')
  assert(overlap(p,flight)<1e-10,'false roof crosses stair')
}
const paving=boxPlazaPavingGeometries.map(g=>new Mesh(g,new MeshBasicMaterial({side:DoubleSide})))
paving.forEach(m=>m.updateMatrixWorld(true))
const sampler=terrainService.getWalkHeight.bind(terrainService),E=CAMERA_CONFIG.eyeHeight
let rayCount=0,maxY=0
for(const p of patches)for(const u of [.12,.5,.88])for(const v of [.12,.5,.88]){
  const x=p[0]+u*(p[1]-p[0]),z=p[2]+v*(p[3]-p[2])
  const hit=new Raycaster(new Vector3(x,1.5,z),new Vector3(0,-1,0)).intersectObjects(paving)[0]
  assert(hit,'missing stone patch '+[x,z])
  maxY=Math.max(maxY,Math.abs(hit.point.y-boxPlazaPavingY));rayCount++
}
assert(maxY<1e-7)
for(const [edge,dir,a,b] of storefronts)for(const u of [.3,.74]){
  const z=(a+b)/2,x=edge+dir*u,y=aisleY+(u<.6?.30:.15)
  assert(Math.abs(sampler(x,z,aisleY+E)-y)<1e-8)
  assert(boxPlazaInteriorKit.paving.some(([px,py,pz,w,h,d])=>Math.abs(x-px)<w/2&&Math.abs(z-pz)<d/2&&Math.abs(py+h/2-y)<1e-8))
}
for(const m of boxGroundModules)
  assert(Math.abs(sampler((m.x0+m.x1)/2,(m.z0+m.z1)/2,m.floor+E)-m.floor)<1e-8)

// All replacement structural and furnished pieces mount through the same
// actual collision path as the rendering. Validate the north lane, cross
// court and south continuation without removing any real furniture or rail.
const kits=[boxPlazaStructureKit,boxPlazaInteriorKit,boxStairKit,buildBoxPlazaAndRoundaboutKit(false).kit,
  buildBoxCraftLayout().kit,buildBoxPlazaGroundFloorDetail().kit,marketParking.pieces]
const matrix=new Matrix4().makeScale(metresPerUnit,1,metresPerUnit)
const disposers=kits.map(k=>registerKitSolids(k,matrix))
const groundSet=new Set(marketGroundBounds)
const ground=SHUANGZHI_COLLIDERS.concat(indoorBounds), upper=SHUANGZHI_COLLIDERS.filter(b=>!groundSet.has(b)).concat(deckBounds,marketUpperBounds)
const layer=(h:number)=>belowDeck(h)?ground:upper
let moves=0,maxStep=0
function march(label:string,points:Point[]){
  for(const reverse of [false,true]){
    const pts=reverse?[...points].reverse():points
    let [x,z]=pts[0],y=sampler(x,z,aisleY+E)
    assert(!blocked(x,z,y,layer(y+E)),label+' start blocked '+[x,z])
    for(const [u,v] of pts.slice(1)){
      const dx=u-x,dz=v-z,n=Math.ceil(Math.hypot(dx,dz)/.04)
      for(let i=0;i<n;i++){
        const [nx,nz,ny]=walkMoveWithFoot(x,z,dx/n,dz/n,y+E,layer,sampler)
        assert(Math.hypot(nx-x-dx/n,nz-z-dz/n)<1e-7,label+' blocked '+[nx,nz,ny])
        maxStep=Math.max(maxStep,Math.abs(ny-y));[x,z,y]=[nx,nz,ny];moves++
      }
      assert(Math.hypot(x-u,z-v)<1e-6,label+' missed '+[x,z,u,v])
    }
  }
}
try{
  march('western steps around real brick pier to central court',[[203.4,-148.9],[220.85,-148.9],[221.1,-148.22],[224,-148.22],[224,-147.45],[224.35,-145.0],[224.35,-130.5]])
  march('central atrium and lower stair from north lane',[[224.35,-130.5],[220.85,-130.5]])
  march('central atrium to south arcade',[[224.35,-130.5],[224.35,-119.5],[224.35,-117.8]])
  for(const [x,z] of [[222.55,-144.15],[228.95,-144.15],[222.55,-125.5],[232.8,-125.1]])
    assert(blocked(x,z,sampler(x,z,aisleY+E),[]),'missing true column '+[x,z])
  assert(maxStep<=.32)
}finally{disposers.forEach(d=>d())}
console.log('PASS: complete nonoverlapping stone paving, '+rayCount+' raycasts; '+moves+' physical connected arcade steps; honest open soffit/stair and '+(maxStep*1000).toFixed(2)+'mm max step.')
