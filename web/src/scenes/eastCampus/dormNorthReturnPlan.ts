import type { Footprint } from '../../config/sitePlan'

// Photo fit, video 03:09–03:56 and satellite image 05/orthophoto 17.
// Coordinates are plan units (1 unit = 1.2 m); vertical dimensions are metres.
// These are image-derived estimates, not survey measurements.
export const returnSouthZ=-87.45
export const returnNorthZ=-185.6
export const returnHut={x:641.85,z:-139.4,w:5.10,d:25.0,h:2.88}
const smooth=(lo:number,hi:number,x:number)=>{
 const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
 return t*t*(3-2*t)
}
export const returnCenter=(z:number)=>639.15
 -3.65*smooth(102,129,-z)
 +.2*smooth(151,171,-z)
 -.72*smooth(174,185.6,-z)
export const returnWidth=(z:number)=>4.8
 +.55*(1-smooth(87.45,95,-z))
 +.36*smooth(177,185.6,-z)
export const returnWest=(z:number)=>returnCenter(z)-returnWidth(z)/2
export const returnEast=(z:number)=>returnCenter(z)+returnWidth(z)/2
export const returnY=(x:number,z:number,ground:number)=>{
 // The eastbound asphalt crown terminates at y=.126 at x=639.
 const nearSouth=1-smooth(87.45,94,-z)
 let y=ground+.111
 if(Math.abs(z+114)<2.55) y+=.009*(1-smooth(625,631,x))
 if(Math.abs(z+148)<2.55) y+=.004*(1-smooth(625,631,x))
 return y*(1-nearSouth)+.126*nearSouth
}
export const returnWallX=(z:number)=>{
 const old=644.10+.94*smooth(87.45,111,-z)+.11*smooth(183,216.8,-z)
 const fit=smooth(87.45,96,-z)*(1-smooth(126.3,130.2,-z))
 return old*(1-fit)+(returnEast(z)+.56)*fit
}

const eastTreesZ=[-94.5,-100.8,-107.3,-121.1,-127.3,-133.5,-140.1,-157.2,-164.0,-171.1,-177.7]
export const returnTrees: [number,number][] = eastTreesZ.map((z,i)=>[returnWest(z)-1.5-.27*Math.sin(i*1.83),z])
export const northVergeTrees: [number,number][] = [
 ...Array.from({length:9},(_,i):[number,number]=>[551.7+i*5.35,-181.15+.36*Math.sin(i*2.3)]),
 [556.1,-177.0],[568.4,-176.4],[582.2,-177.1],[604.3,-182.4],[612.8,-182.1],
 [624.8,-181.95],[630.2,-178.8],
]
// Short oriented boxes preserve the curved face without the old 4-unit
// AABB's conservative intrusion into the paved edge. 0.85 units are enough
// on straight parts; the closer photographed brick curve uses 0.55.
function returnWallColliders():Footprint[]{
 const out:Footprint[]=[]
 for(let z=-87.45;z>-216.8;){
  const step=z<=-92&&z>=-132?.55:.85
  const b=Math.max(-216.8,z-step),x1=returnWallX(z),x2=returnWallX(b)
  out.push([(x1+x2)/2,(z+b)/2,.29,Math.hypot(x1-x2,z-b)+.015,Math.atan2(x1-x2,z-b)])
  z=b
 }
 return out
}
export const returnColliders:Footprint[]=[
 [returnHut.x,returnHut.z,returnHut.w,returnHut.d],
 ...returnWallColliders(),
 ...[...returnTrees,...northVergeTrees].map(([x,z]):Footprint=>[x,z,.29,.29]),
 ...[-159,-164.7,-170.5,-176.3,-182.0].map((z,i):Footprint=>[641.45+.22*Math.sin(i*2.2),z,.29,.29]),
 [returnWest(-158.4)-.95,-158.4,.30,.30],
 [588.5,-182.85,.30,.30],
 [604.7,-194.72,9.6,.32],
 [599.1,-194.72,1.4,.40],
]
