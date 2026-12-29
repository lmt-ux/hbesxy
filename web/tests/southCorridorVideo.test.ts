// Video A and B southern corridor: geometry, cross-surface and collision regression, not survey accuracy claims.

import assert from 'node:assert/strict';
import { Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3,Matrix4 } from 'three';
import polygonClipping from 'polygon-clipping';
import { eastConcretePlan,eastGravelPlan,concreteEastRoad,gravelParkingMesh,southBrickWallMesh,southKit,eastSouthWalk,westSouthWalk,eastGateApronPlan,eastGateApronMesh } from '../src/scenes/eastCampus/components/SouthStadiumCorridor';
import { gymSouthRoadMesh } from '../src/scenes/eastCampus/components/GymSouthCorridor';
import { gymSouthRoadNorth, gymSouthRoadSouth,gymSouthRoadSeam,gymSouthRoadEast,gymSouthRoadY,gymSouthWallZ,eastGravelNorth,eastGravelSouth,eastGravelWest,eastGravelEast,eastGravelY,eastGateApronWest,eastGateApronEast,gateApronY,gateApronNorth,gateApronSouth } from '../src/config/southCampusRoadPlan';
import { terrainService } from '../src/service/terrainService'
import { buildTerrainGeometry } from '../src/scenes/environment/terrain/buildTerrainGeometry';
import { TERRAIN_XS,TERRAIN_ZS } from '../src/scenes/environment/terrain/terrainGrid';
import {modelSolids} from '../src/service/modelCollision';
import {registerSolids,blocked,walkMove} from '../src/service/walkCollision';
import {CAMERA_CONFIG} from '../src/config/campusConfig';
import {EAST_CAMPUS_COLLIDERS} from '../src/scenes/eastCampus/eastCampus.config';
import {oldAxisSidewalkY,southJunctionSidewalkY} from '../src/config/southCourtPlan';
const m = new MeshBasicMaterial({side:DoubleSide});
const mesh = g=>{const ob=new Mesh(g,m);ob.updateMatrixWorld(true);return ob};
const road=mesh(concreteEastRoad),gravel=mesh(gravelParkingMesh),west=mesh(gymSouthRoadMesh);
const ray=new Raycaster();
const yAt=(mesh,x,z)=>{
  ray.set(new Vector3(x,30,z),new Vector3(0,-1,0));
  const out=ray.intersectObject(mesh,false);return out[0]?.point.y;
}
const near=(a,b,tol=.003)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=tol, a+' vs '+b);
const area=(mp)=>mp.reduce((tot,p)=>tot+p.reduce((n,r,i)=>n+(i?-1:1)*Math.abs(r.reduce((a,c,j)=>{const q=r[(j+1)%r.length];return a+c[0]*q[1]-q[0]*c[1]},0))/2,0),0);
assert(area(polygonClipping.intersection(eastConcretePlan,eastGravelPlan))<1e-9);
assert(area(polygonClipping.intersection(eastConcretePlan,eastGateApronPlan))<1e-9);
const terrain=buildTerrainGeometry(),pos=terrain.getAttribute('position'),xs=TERRAIN_XS,zs=TERRAIN_ZS;
const cell=(a,v)=>{let lo=0,hi=a.length-1;while(hi-lo>1){const k=(lo+hi)>>1;if(a[k]<=v)lo=k;else hi=k;}return lo;}
const terrainY=(x,z)=>{
 const i=cell(xs,x),j=cell(zs,z),tx=(x-xs[i])/(xs[i+1]-xs[i]),tz=(z-zs[j])/(zs[j+1]-zs[j]);
 const base=j*xs.length+i;
 const a=pos.getY(base),b=pos.getY(base+xs.length),c=pos.getY(base+xs.length+1),d=pos.getY(base+1);
 return tx+tz<=1?a*(1-tx-tz)+b*tz+d*tx:c*(tx+tz-1)+b*(1-tx)+d*(1-tz);
}
let minRoad=Infinity,minGravel=Infinity,maxRoadErr=0,maxGravelErr=0;
for(let x=gymSouthRoadSeam+.05;x<gymSouthRoadEast-.04;x+=.73)
 for(let z=gymSouthRoadNorth+.04;z<gymSouthRoadSouth-.03;z+=.53){
 const y=yAt(road,x,z),expected=gymSouthRoadY(x,z);
 near(y,expected);near(terrainService.getWalkHeight(x,z),expected,.000001);
 minRoad=Math.min(minRoad,y-terrainY(x,z));maxRoadErr=Math.max(maxRoadErr,Math.abs(y-expected));
}
for(let x=eastGravelWest+.04;x<eastGravelEast-.04;x+=.71)
 for(let z=eastGravelNorth+.04;z<eastGravelSouth-.03;z+=.29){
 const y=yAt(gravel,x,z),expected=eastGravelY(x,z);
 near(y,expected);near(terrainService.getWalkHeight(x,z),expected,.000001);
 minGravel=Math.min(minGravel,y-terrainY(x,z));maxGravelErr=Math.max(maxGravelErr,Math.abs(y-expected));
}
const apron=mesh(eastGateApronMesh);
let minApron=Infinity,maxApronErr=0;
for(let x=eastGateApronWest+.06;x<eastGateApronEast-.04;x+=.22)
 for(let z=gateApronNorth(x)+.08;z<gateApronSouth(x)-.07;z+=.29){
   const y=yAt(apron,x,z),expected=gateApronY(x,z);
   near(y,expected,.003);near(terrainService.getWalkHeight(x,z),expected,.000001);
   minApron=Math.min(minApron,y-terrainY(x,z));maxApronErr=Math.max(maxApronErr,Math.abs(y-expected));
 }
assert(minApron>.025,'gate apron terrain poke');
for(let z=gymSouthRoadNorth+.2;z<=gymSouthRoadSouth-.2;z+=.2){
 near(yAt(road,eastGateApronWest-.001,z),yAt(apron,eastGateApronWest+.001,z),.002);
}
console.log({minRoad,minGravel,minApron,maxRoadErr,maxGravelErr,maxApronErr,terrainGrid:[xs.length,zs.length]});
assert(minRoad>.035,'road terrain poke');assert(minGravel>.035,'gravel terrain poke');
for(let z=gymSouthRoadNorth+.12;z<=gymSouthRoadSouth-.10;z+=.20){
 near(yAt(west,gymSouthRoadSeam-.001,z),yAt(road,gymSouthRoadSeam+.001,z),.002)
}
for(let x=eastGravelWest+.12;x<=eastGravelEast-.10;x+=.28){
 near(yAt(x<gymSouthRoadSeam?west:road,x,eastGravelSouth+.001),yAt(gravel,x,eastGravelSouth-.001),.002)
}
assert(yAt(road,520,135)===undefined && yAt(gravel,520,135)===undefined);
southBrickWallMesh.computeBoundingBox();const box=southBrickWallMesh.boundingBox;
near(box.min.z,gymSouthWallZ-.23,.001);near(box.max.z,gymSouthWallZ+.23,.001);
const undoModel=registerSolids(modelSolids(southKit,new Matrix4().makeScale(1.2,1,1.2)),true);
const undoKit=registerSolids(southKit.solids);
const empty=EAST_CAMPUS_COLLIDERS,walk=terrainService.getWalkHeight.bind(terrainService);
for(let x=480.5;x<544.5;x+=.4)assert(!blocked(x,117,walk(x,117),empty),'A1 clear road '+x);
assert(blocked(545.48,117,walk(545.48,117),empty),'gate');
assert(blocked(507,121.75,walk(507,121.75),empty),'wall');
for(const p of [[533.7,112.08],[538,112.08]])assert(blocked(p[0],p[1],walk(...p),empty),'parked car');
const [ex,ez]=walkMove(480,117,63.5,0,walk(480,117)+CAMERA_CONFIG.eyeHeight,empty,walk);
near(ex,543.5,.001);near(ez,117,.001)
undoKit();undoModel();
// The prior axis sidewalks must not acquire an artificial 0.8-m cross slope
// when the south sports pad is lowered; their B-join is now explicit.
const eastWalk=mesh(eastSouthWalk),westWalk=mesh(westSouthWalk);
for(const [ob,points] of [[eastWalk,[481.15,481.8,482.5]],[westWalk,[470.90,471.7,473.0]]] as const){
 for(let z=59.0;z<=99.8;z+=.55){
   for(const x of points){
     const y=yAt(ob,x,z),expected=oldAxisSidewalkY(x,z);
     near(y,expected,.021);near(walk(x,z),expected,.001);
     assert(y-terrainY(x,z)>.025,'old sidewalk terrain poke at '+x+','+z)
   }
 }
 for(const x of points)near(yAt(ob,x,99.999),southJunctionSidewalkY(x,100),.015);
}
terrain.dispose();
console.log('PASS: A1 mesh area/disjointness, A2 seam, gravel seam, actual terrain mesh clearance, old road removal, walk and mesh/kit obstacles.');
