import type { Point, Footprint } from './sitePlan'

// A 00:49–01:04, west of the medical lab. Measured relative to the
// orthophoto lab roof/campus road; all dimensions are fitted estimates.
// This plan has no render or terrain import, so the common terrain hook can
// consume it without introducing dependency cycles.
export const medicalSouthWest = {
  roadStart: 322.4, roadEnd: 378, north: 113.8, south: 120.2,
  wallWest: 321.3, wallEast: 372.4, wallZ: 122.0,
  grassParkingWest: 326.2, grassParkingEast: 375.5, grassParkingBack: 108.65,
} as const
const { roadStart, roadEnd, north, south } = medicalSouthWest
const smooth=(a:number,b:number,v:number)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export function medicalSouthRoadY(x:number,z=117){
  return 2.03+.035*smooth(316,325,x)-.018*(z-117)
}
export function medicalYardY(x:number,z:number){
  const west=1.93+.1*smooth(305.2,316,x)
  return lerp(west,medicalSouthRoadY(x,z),smooth(316,roadStart,x))
}
export function medicalParkingY(x:number,z:number){
  const lane=medicalSouthRoadY(x,north)+.095
  return lerp(2.085,lane,smooth(107.0,north,z))
}
export const medicalFrontageY=(x:number,z:number)=>lerp(2.081,medicalParkingY(x,z),smooth(103.6,108.65,z))
// Retain the established low western side passage until z98.3, then connect
// only its terminal segment to the video-fitted retained parking bench.
export const medicalWestLink={west:314.55,east:317.45,from:98.3,to:108.1} as const
export function medicalWestLinkY(x:number,z:number){
 const {from,to}=medicalWestLink,L=to-from,e=.45,d=Math.min(L,Math.max(0,z-from))
 const f=d<e?d*d/(2*e*(L-e)):d>L-e?1-(L-d)**2/(2*e*(L-e)):(d-e/2)/(L-e)
 return lerp(.121,medicalYardY(x,to),f)
}
export const medicalWestYardOutline:Point[]=[
 [roadStart,north],[roadStart,south],[320.65,120.55],[316.4,120.82],
 [311.35,120.76],[307.6,120.40],[305.65,119.12],[305.2,116.55],
 [305.35,112.40],[306.8,109.15],[309.10,108.05],[314.55,108.10],[317.45,108.10],
 [318.95,108.15],[320.65,109.35],[321.65,111.6],
]
const rect=(a:number,b:number,l:number,r:number):Point[]=>[[a,l],[b,l],[b,r],[a,r]]
const road=rect(roadStart,roadEnd,north,south)
const parking=rect(326.2,375.5,108.65,north)
const front=rect(326.2,375.5,103.0,108.65)
const house=rect(317.65,324.80,101.75,108.35)
const link=rect(medicalWestLink.west,medicalWestLink.east,medicalWestLink.from,medicalWestLink.to)
const shed=rect(328.9,337.2,101.65,106.10)
const toe:Point[]=[[321.15,120.1],[372.4,120.1],[373.1,121.35],[372.35,122.6],[321.35,122.6]]
function distanceToPolygon(x:number,z:number,poly:Point[]){
 let inside=false,d=Infinity
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[j],[c,e]=poly[i]
  if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)inside=!inside
  const u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
  d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v))
 }
 return inside?-d:d
}
function blendShape(old:number,x:number,z:number,poly:Point[],target:number,feather:number){
 const d=distanceToPolygon(x,z,poly)
 return lerp(old,target,1-smooth(0,feather,d))
}
// Local support only: do not broadly raise the laboratory or the forest. The
// west yard and house are on the existing roadside bench, with a soft berm
// to the surrounding natural terrain outside the surveyed hardstand.
export function medicalSouthWestGround(x:number,z:number,original:number){
 if(x<298.5||x>379.8||z<98.3||z>127.6)return original
 let g=original
 g=blendShape(g,x,z,house,2.015,3.15)
 g=blendShape(g,x,z,shed,medicalFrontageY(x,z)-.105,1.25)
 g=blendShape(g,x,z,front,medicalFrontageY(x,z)-.105,1.65)
 g=blendShape(g,x,z,parking,medicalParkingY(x,z)-.105,1.4)
 g=blendShape(g,x,z,toe,medicalSouthRoadY(x,south)-.07,3.3)
 g=blendShape(g,x,z,medicalWestYardOutline,medicalYardY(x,z)-.105,5.2)
 g=blendShape(g,x,z,road,medicalSouthRoadY(x,z)-.105,1.2)
 // The parking surface is raised behind a real 9.5 cm curb: do not let the
 // road's outward feather cut away its support.
 if(z<north-.0001&&x>=326.2&&x<=375.5)g=blendShape(g,x,z,parking,medicalParkingY(x,z)-.105,.10)
 g=blendShape(g,x,z,link,medicalWestLinkY(x,z)-.105,.47)
 return g
}
export function medicalSouthWestWalk(x:number,z:number){
 if(x>=medicalWestLink.west&&x<=medicalWestLink.east&&z>=medicalWestLink.from&&z<=medicalWestLink.to)return medicalWestLinkY(x,z)
 if(x>=roadStart&&x<=roadEnd&&z>=north&&z<=south)return medicalSouthRoadY(x,z)
 if(distanceToPolygon(x,z,medicalWestYardOutline)<=0)return medicalYardY(x,z)
 if(x>=326.2&&x<=375.5&&z>=108.65&&z<north)return medicalParkingY(x,z)
 if(x>=326.2&&x<=375.5&&z>=103.0&&z<108.65)return medicalFrontageY(x,z)
}
export const medicalSouthWestObstacles:Footprint[]=[
 [346.85,122.0,51.1,.44], [372.4,122.0,.70,.61], [321.3,122.0,.65,.62],
 [321.2,104.65,6.5,4.5], [333.0,104.1,7.8,4.4], [317.72,104.45,.20,5.7],
 [314.0,120.75,17.2,.20],
 ...[308.70,311.70,318.90,320.00].map((x):Footprint=>[x,109.25,.40,.37]),
]

// Explicit terrain breakpoints (including the fill feather and west link).
// The terrain grid owner consumes these to avoid a coarse triangle across a
// low original parking shoulder and the newly retained yard.
export const medicalSouthWestTerrainX=[
 ...medicalWestYardOutline.map(p=>p[0]),roadStart,roadEnd,roadStart-1.2,roadEnd+1.2,
 298.8,300.0,305.2,308.6,314.08,314.55,316,317.45,317.72,317.92,318.0,
 321.2,324.45,324.8,326.2,328.9,333.0,337.2,375.5,372.4,378,
 ...Array.from({length:25},(_,i)=>303+i),
]
export const medicalSouthWestTerrainZ=[
 ...medicalWestYardOutline.map(p=>p[1]),98.3,98.75,101.75,102.4,103,104.65,106.9,
 107.51,108.1,108.35,108.65,111.75,north,south,medicalSouthWest.wallZ,122.6,127.6,
 ...Array.from({length:31},(_,i)=>97.8+i),
]

