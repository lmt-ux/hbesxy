import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { terrainService } from '../src/service/terrainService'
import { gymSouthRoadMesh, gymSouthMiddleMeshSet } from '../src/scenes/eastCampus/components/GymSouthCorridor'
import { upperDescentRoad, upperDescentWalk } from '../src/scenes/eastCampus/components/Descent'
import {
 gymSouthRoadY,gymSouthRoadNorth,gymSouthRoadSouth,gymSouthTeeX,gymSouthSpeedBumps,
 descentTop,descentCurveEnd,descentBottom,descentCenterX,descentRoadY,descentFootY,descentRoadHalfAt,descentWalkHalfAt,
} from '../src/config/southCampusRoadPlan'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { buildTerrainGeometry } from '../src/scenes/environment/terrain/buildTerrainGeometry'
import { TERRAIN_XS,TERRAIN_ZS } from '../src/scenes/environment/terrain/terrainGrid'

const near=(a:number,b:number,tol=1e-6)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`)
const clear=(x:number,z:number)=>!EAST_CAMPUS_COLLIDERS.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ)
const T=terrainService
assert.equal(gymSouthRoadNorth,113.8);assert.equal(gymSouthRoadSouth,120.2)
assert.equal(gymSouthTeeX,403)
near(descentCenterX(descentTop),403)
near(descentCenterX(descentCurveEnd),383)
near(descentRoadY(descentTop),gymSouthRoadY(gymSouthTeeX,gymSouthRoadSouth))
near(descentRoadY(descentCurveEnd),-7.0975)
near(descentRoadY(descentCurveEnd),T.getHeight(383,descentCurveEnd)+.09)
near(descentRoadY(descentBottom),-11.41)
near(T.getHeight(383,descentBottom),-11.5)
assert.deepEqual(gymSouthSpeedBumps,[466.5,411])
assert(gymSouthMiddleMeshSet.bumpBlack.attributes.position.count>100&&gymSouthMiddleMeshSet.bumpYellow.attributes.position.count>100)
// Exact new route replaces the old z109->135 dogleg and trimmed north stem.
const academic=readFileSync('src/scenes/eastCampus/components/AcademicAndGymCluster.tsx','utf8')
assert(!academic.includes('[477, 135]')&&!academic.includes('[316, 109]'))
const dorm=readFileSync('src/scenes/eastCampus/components/DormitoriesAndStadium.tsx','utf8')
assert(dorm.includes('[[477, 25], [477, 100]]')&&!dorm.includes('[[477, 25], [477, 109]]'))
let peak=0,minWidth=Infinity
for(let z=descentTop+.05;z<descentCurveEnd-.05;z+=.10){
 const a=descentCenterX(z-.05),b=descentCenterX(z+.05)
 const len=Math.hypot(.1,b-a)*1.2
 assert(descentRoadY(z-.05)>descentRoadY(z+.05))
 peak=Math.max(peak,(descentRoadY(z-.05)-descentRoadY(z+.05))/len)
 minWidth=Math.min(minWidth,2*descentRoadHalfAt(z)*1.2/(len/.12))
}
assert(peak<.185&&minWidth>=9.3)
const terrain=buildTerrainGeometry(),p=terrain.attributes.position
const X=TERRAIN_XS.map(Math.fround),Z=TERRAIN_ZS.map(Math.fround),cols=X.length
assert(X.every((v,i)=>!i||v>X[i-1])&&Z.every((v,i)=>!i||v>Z[i-1]))
function bracket(a:number[],v:number){
 let lo=0,hi=a.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=v)lo=m;else hi=m}
 return lo
}
function realEarth(x:number,z:number){
 const i=bracket(X,x),j=bracket(Z,z),u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j])
 const a=p.getY(j*cols+i),b=p.getY(j*cols+i+1),c=p.getY((j+1)*cols+i),d=p.getY((j+1)*cols+i+1)
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
}
const mat=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster()
let count=0,gap=Infinity
for(const kind of ['main','descent','walk'] as const){
 const geom=kind==='main'?gymSouthRoadMesh:kind==='descent'?upperDescentRoad:upperDescentWalk
 const mesh=new Mesh(geom,mat)
 const a=kind==='main'?378:descentTop,b=kind==='main'?484.5:descentCurveEnd
 for(let t=a+.06;t<b-.05;t+=kind==='main'?.9:.63){
  const cx=kind==='main'?t:descentCenterX(t),half=kind==='main'?3.2:kind==='walk'?descentWalkHalfAt(t):descentRoadHalfAt(t)
  for(let u=-half+.09;u<half-.08;u+=.55){
   if(kind==='walk'&&Math.abs(u)<descentRoadHalfAt(t)+.1)continue
   const x=kind==='main'?cx:cx+u,z=kind==='main'?117+u:t
   const expected=kind==='main'?gymSouthRoadY(x,z):kind==='walk'?descentFootY(x,z):descentRoadY(z)
   ray.set(new Vector3(x,80,z),new Vector3(0,-1,0))
   const hit=ray.intersectObject(mesh,false)[0]
   assert(hit,'road mesh hole '+x+','+z)
   near(hit.point.y,expected,kind==='walk'?.035:.012)
   near(T.getWalkHeight(x,z),expected)
   if(kind!=='walk')assert(clear(x,z),'road collision '+x+','+z)
   const margin=hit.point.y-realEarth(x,z)
   assert(margin>.035,'terrain intersects road '+x+','+z)
   count++;gap=Math.min(gap,margin)
  }
 }
}
mat.dispose();terrain.dispose()
assert(count>1800)
console.log('PASS: south road/T actual mesh and terrain samples',count,'minimum clearance',gap.toFixed(3),'peak slope',peak.toFixed(4),'net width',minWidth.toFixed(3))

