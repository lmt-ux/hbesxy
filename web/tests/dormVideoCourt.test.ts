
import assert from 'node:assert/strict'
import { southCourt,southCourtMeshes,southCourtScooterCount } from '../src/scenes/eastCampus/components/DormSouthCourtWalk'
import { eastDormSeamMeshes } from '../src/scenes/eastCampus/components/ResidenceTerraces'
import { westDormRoadGeometry,westDormLawnPathGeometry,westDormLawnPathPlan,westDormLawnExclusion,westDormFootpathFit } from '../src/scenes/eastCampus/components/WestDormApproach'
import { clipPolygons2D } from '../src/service/planarGeometry'
import { terrainService as T } from '../src/service/terrainService'
import { EAST_CAMPUS_COLLIDERS as boxes } from '../src/scenes/eastCampus/eastCampus.config'
import { DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3 } from 'three'
const p=southCourt, mat=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster()
const surfaces=Object.fromEntries(Object.entries({road:southCourtMeshes.road,apron:southCourtMeshes.apron,sidewalk:southCourtMeshes.sidewalk,branch:eastDormSeamMeshes.road,west:westDormRoadGeometry}).map(([k,g])=>[k,new Mesh(g,mat)]))
const at=(k:string,x:number,z:number)=>{ray.set(new Vector3(x,24,z),new Vector3(0,-1,0));return ray.intersectObject(surfaces[k],false)[0]?.point.y}
let ns=0,holes=0,minGap=Infinity,maxWalkErr=0,collisions=[],worstRoadError=0
for(const [name,a,b,c,d,offset,walk] of [
 ['road',p.from+.04,p.to-.04,p.north+.04,p.south-.04,.12,true],
 ['apron',460.84,533.86,p.south+.04,p.parkSouth-.04,.12,true],
 ['sidewalk',453.09,539.86,p.walkNorth+.04,p.north-.04,.225,true],
 ['branch',542.21,547.79,-145.4,-116.6,.124,true]
] as [string,number,number,number,number,number,boolean][])for(let x=a;x<=b;x+=.4)for(let z=c;z<=d;z+=.25){
 ns++;const hit=at(name,x,z)
 if(hit===undefined){holes++;continue}
 minGap=Math.min(minGap,hit-T.getHeight(x,z))
 worstRoadError=Math.max(worstRoadError,Math.abs(hit-T.getHeight(x,z)-offset))
 if(walk)maxWalkErr=Math.max(maxWalkErr,Math.abs(hit-T.getWalkHeight(x,z)))
}
const path=[[500,-148],[545,-148],[545,-114],[449,-114],[449,-90.8]]
let routeN=0,maxStep=0
for(let i=1;i<path.length;i++){
 const [x,z]=path[i-1],[a,b]=path[i],len=Math.hypot(a-x,b-z),n=Math.ceil(len/.1)
 let prev=T.getWalkHeight(x,z)
 for(let j=0;j<=n;j++){
  const u=x+(a-x)*j/n,v=z+(b-z)*j/n,h=T.getWalkHeight(u,v);routeN++
  if(boxes.some(q=>u>q.minX&&u<q.maxX&&v>q.minZ&&v<q.maxZ)&&collisions.length<8)collisions.push([u,v])
  maxStep=Math.max(maxStep,Math.abs(h-prev));prev=h
 }
}
const interfaces=[]
for(const z of [-116.4,-114,-111.6]){
 const a=at('west',451.84,z),b=at('road',451.86,z),c=at('road',542.14,z),d=at('branch',542.16,z)
 interfaces.push({z,west:[a,b,Math.abs(a-b)],east:[c,d,Math.abs(c-d)]})
}
let maxAxisSlope=0,maxAxisAt=0
for(let z=-165;z<-132;z+=.1){const a=T.getHeight(449,z),b=T.getHeight(449,z+.1),s=Math.abs(b-a)/.12;if(s>maxAxisSlope){maxAxisSlope=s;maxAxisAt=z}}
assert.equal(holes,0,'new courtyard has a missing triangle')
assert(minGap>.085,'new courtyard pavement intersects terrain')
assert(worstRoadError<.025 && maxWalkErr<.025,'new court mesh and walking height diverge')
assert.equal(collisions.length,0,'a new obstacle blocks video route')
assert(maxStep<.06,'step/lip on video route')
for(const i of interfaces)assert(i.west[2]<.012&&i.east[2]<.012,'courtyard seam differs by over 12mm')
assert(southCourtScooterCount>=50&&southCourtScooterCount<90,'estimated one-sided scooter density lost')
assert(maxAxisSlope<.16,'abrupt former dorm road grade has returned')
// User's 129s screenshot: the right slab walkway must follow its actual
// carriageway edge, not become a separately tilted apron.
let curbStepMin=Infinity,curbStepMax=-Infinity
for(let x=453.1;x<539.85;x+=.22){
 const r=at('road',x,-116.498),w=at('sidewalk',x,-116.502)
 assert(r!==undefined&&w!==undefined,'missing adjoining curb triangles')
 const delta=w-r;curbStepMin=Math.min(curbStepMin,delta);curbStepMax=Math.max(curbStepMax,delta)
 assert(delta>.078&&delta<.135,'walkway rim no longer follows drive edge '+x+': '+delta)
}
console.log({curbStepMin,curbStepMax})

console.log(JSON.stringify({surfaceSamples:ns,holes,minGap,worstRoadError,maxWalkErr,routeN,collisions,maxStep,southCourtScooterCount,interfaces,maxAxisSlope,maxAxisAt},null,2))

// Regression for the user's screenshot: do not extend the grass link into
// either carriageway or leave a dead-end. The footage + orthophoto locate
// it at z=-154.5..-152.7 and the narrow #2 east-side walk.
const smallPathMesh=new Mesh(westDormLawnPathGeometry,mat)
smallPathMesh.geometry.computeBoundingBox()
const pathBound=smallPathMesh.geometry.boundingBox!
const hitPath=(x:number,z:number)=>{
 ray.set(new Vector3(x,24,z),new Vector3(0,-1,0))
 return ray.intersectObject(smallPathMesh,false)[0]?.point.y
}
let pathSamples=0,overlapPath=0,minLawnClearance=Infinity
for(let x=pathBound.min.x+.02;x<=pathBound.max.x-.02;x+=.10)
 for(let z=pathBound.min.z+.02;z<=pathBound.max.z-.02;z+=.10){
 const h=hitPath(x,z)
 if(h===undefined)continue
 pathSamples++
 const intoWestCourt=x>375+.006&&x<446.15-.006&&z>-163.5+.006&&z< -158.5-.006
 const intoAxis=at('west',x,z)!==undefined
 if(intoWestCourt||intoAxis)overlapPath++
 minLawnClearance=Math.min(minLawnClearance,h-T.getHeight(x,z))
}
assert(pathSamples>1000,'the real connecting pedestrian walks are absent')
assert.equal(overlapPath,0,'pedestrian path protrudes onto either road')
assert(minLawnClearance>.075,'terrain intersects retained pedestrian link')
assert.equal(westDormLawnPathPlan.length,1,'two pedestrian walks disconnected')
assert.equal(clipPolygons2D('intersection',westDormLawnPathPlan,westDormLawnExclusion).length,0,'lawn path overlaps drive or curb exclusion')
for(let x=440.9;x<446.02;x+=.16)for(let z=-159.4;z<-155.2;z+=.16)assert(hitPath(x,z)===undefined,'orphaned old wedge still rendered')
const {side,west:wx,east:ex}=westDormFootpathFit
let prevSide:number|undefined,maxSideGrade=0
for(let z=side.north+.06;z<side.south-.06;z+=.12){
 const h=hitPath(side.x,z)
 assert(h!==undefined,'gap on #2 east-side footpath')
 assert(Math.abs(h-T.getWalkHeight(side.x,z))<.035)
 if(prevSide!==undefined)maxSideGrade=Math.max(maxSideGrade,Math.abs(h-prevSide)/(.12*1.2))
 prevSide=h
}
let prevCross:number|undefined,maxCrossGrade=0
const span=Math.hypot(ex[0]-wx[0],ex[1]-wx[1]),n=Math.ceil(span/.18)
for(let i=0;i<n;i++){
 const t=i/n,x=wx[0]+(ex[0]-wx[0])*t,z=wx[1]+(ex[1]-wx[1])*t,h=hitPath(x,z)
 assert(h!==undefined,'gap on connecting diagonal footpath')
 if(prevCross!==undefined)maxCrossGrade=Math.max(maxCrossGrade,Math.abs(h-prevCross)/(span/n*1.2))
 prevCross=h
}
assert(maxSideGrade<.085&&maxCrossGrade<.075,'footpath excessively steep')
console.log({pathSamples,overlapPath,minLawnClearance,maxSideGrade,maxCrossGrade})
