import { BufferGeometry, BoxGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Polygon } from 'polygon-clipping'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D } from '../../../service/planarGeometry'
import { terrainService } from '../../../service/terrainService'
import { CorridorConcrete } from './ChongdeCorridor'
import { northDormNorthEdge as northRoadNorth, northDormSouthEdge as northRoadSouth } from './NorthDormWestLane'
import {
 returnCenter,returnWest,returnEast,returnSouthZ,returnNorthZ,returnY,returnWallX,returnHut,
 returnTrees,northVergeTrees
} from '../dormNorthReturnPlan'

const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const y=(x:number,z:number)=>returnY(x,z,ground(x,z))
const northY=(x:number,z:number)=>ground(x,z)+.111
const s=(t:number)=>Math.max(0,Math.min(1,t))
const rect=(x1:number,z1:number,x2:number,z2:number):Polygon=>[[[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]]
const samples=(a:number,b:number,step=.45)=>{
 const n=Math.ceil(Math.abs(b-a)/step)
 return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}
const zs=samples(returnSouthZ,returnNorthZ-.44,.36)
const l=zs.map((z):Point=>[returnWest(z),z]),r=zs.map((z):Point=>[returnEast(z),z])
// Exactly one mesh for the two court mouths and the northbound concrete leg.
// South seam joins the old asphalt at x639,z=-87.45; no duplicate underlay.
const outline=clipPolygons2D('union',strip(l,r),
 rect(639,returnSouthZ,returnEast(returnSouthZ),-81.35),
 rect(625,-116.5,returnCenter(-114),-111.5),
 rect(625,-150.5,returnCenter(-148),-145.5),
 rect(625,-153.1,631.5,-145.5))
const horizontalX=samples(624.5,642.5,.22)
const horizontalSouth=strip(horizontalX.map((x):Point=>[x,-188]),horizontalX.map((x):Point=>[x,northRoadSouth(x)]))
const northbound=clipPolygons2D('difference',outline,horizontalSouth)
const straightRoad=surface(northbound,y,.52)
// The upper service return, outside the transfer station's apron.
const upperXs=samples(635.05,642,.25)
const upperService=surface([strip(upperXs.map((x):Point=>[x,-217.9]),upperXs.map((x):Point=>[x,northRoadNorth(x)]))],northY,.52)
const detail=new Kit(), streets=new Streetscape(detail), parking=new Parking()
const cars:Vehicle[]=[]
const box=(x:number,yy:number,z:number,w:number,h:number,d:number,c:string,yaw=0)=>detail.boxes.push([x,yy,z,w,h,d,c,yaw])
const rowPolys:Polygon[]=[]
function seam(points:Point[],width:number){
 const left:Point[]=[],right:Point[]=[]
 for(let i=0;i<points.length;i++){
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
   const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1
   const nx=(b[1]-a[1])*width/(2*len),nz=(a[0]-b[0])*width/(2*len)
   left.push([points[i][0]+nx,points[i][1]+nz]);right.push([points[i][0]-nx,points[i][1]-nz])
 }
 rowPolys.push(strip(left,right))
}
// Subtle physical concrete joints, not printed paving tiles.
for(let z=-94.2,i=0;z>-184.8;z-=4.7+.6*Math.sin(i++*1.27)){
 const a=returnWest(z)+.10,b=returnEast(z)-.10
 seam(Array.from({length:6},(_,j):Point=>[a+(b-a)*j/5,z+.027*Math.sin(i*8.2+j*3.6)]),.018+.013*(i%3)/2)
}
for(let i=0;i<7;i++){
 const from=-93.1-i*13.05,to=Math.max(-184.5,from-10.4)
 seam(samples(from,to,1.2).map((z,j)=>[returnCenter(z)-.38+.11*Math.sin(z*.24)+.035*Math.sin(j*4),z]),.021)
}
// A few thin age fissures beside the longitudinal pour seam.
for(const [z,x] of [[-105.4,0],[-121.2,-.55],[-137.9,.66],[-176.3,-.37]]){
 seam(Array.from({length:5},(_,j):Point=>[returnCenter(z)+x+j*.28,z+.25*Math.sin(j*3.7)+j*.17]),.013)
}
const joints=surface(rowPolys.map(p=>p),(x,z)=>y(x,z)+.006,.32)

const curbParts:BufferGeometry[]=[]
function segment(x1:number,z1:number,x2:number,z2:number,h=.095,w=.14,topY=(x:number,z:number)=>y(x,z)){
 const len=Math.hypot(x2-x1,z2-z1),mx=(x1+x2)/2,mz=(z1+z2)/2
 const yy=topY(mx,mz)
 const q=getRoundedBoxGeometry(w,h+.045,len+.018,.022,1).clone()
 q.rotateY(Math.atan2(x2-x1,z2-z1));q.translate(mx,yy+h/2-.019,mz);curbParts.push(q)
}
for(let i=0;i+1<zs.length;i++){
 const a=zs[i],b=zs[i+1],m=(a+b)/2
 // Curbs open at the two documented westward courtyard branches.
 if(Math.abs(m+114)<3.12 || Math.abs(m+148)<3.15 ||m<-183.7||m>-92.5)continue
 segment(returnWest(a)-.07,a,returnWest(b)-.07,b,.105,.16)
}
for(const z of [-114,-148]){
 for(const side of [-1,1]){
  const p:Point[]=[[626.1,z+side*2.56],[returnWest(z)-1.65,z+side*2.56],
   [returnWest(z)-.58,z+side*2.73],[returnWest(z)-.08,z+side*3.14]]
  for(let i=0;i<p.length-1;i++)segment(...p[i],...p[i+1],.105,.16)
 }
}
// Dry grass slopes, with the low edge of the grass at road level, borrowing
// the original surveyed terrain rise rather than inventing a retaining bank.
const vergePolys:Polygon[]=[]
for(const [a,b] of [[-93.2,-110.8],[-117.1,-144.8],[-151.1,-181.7]]){
 const ts=samples(a,b,.45)
 const far=ts.map((z):Point=>[Math.max(626.0, returnWest(z)-6.0),z])
 const near=ts.map((z):Point=>[returnWest(z)-.16,z])
 vergePolys.push(strip(far,near))
}
const grassY=(x:number,z:number)=>{
 const d=returnWest(z)-x
 const edge=y(returnWest(z),z)+.046
 return edge*(1-s((d-.16)/1.06))+Math.max(ground(x,z),edge+.025)*s((d-.16)/1.06)+.006
}
const shoulder=surface(vergePolys,grassY,.43)

// East enclosing wall: white render at the bend, weathered warm, exposed brick
// along the long northbound leg, with fine mortar and stained damp toe.
// The lightweight PBR batched geometry has separate coping and end returns.
const brick:BufferGeometry[]=[],plaster:BufferGeometry[]=[],caps:BufferGeometry[]=[],toes:BufferGeometry[]=[]
function wallPiece(parts:BufferGeometry[],x1:number,z1:number,x2:number,z2:number,base:number,h:number,w:number){
 const len=Math.hypot(x2-x1,z2-z1)
 const g=new BoxGeometry(w,h,len+.015);g.rotateY(Math.atan2(x2-x1,z2-z1));g.translate((x1+x2)/2,base+h/2,(z1+z2)/2);parts.push(g)
}
for(const [a,b,raw] of [[-87.45,-99.2,0],[-99.2,-126.6,1],[-126.6,-151.95,1],[-151.95,-185.1,0],[-185.1,-216.8,0]]){
 const ts=samples(a,b,3.8)
 for(let i=0;i<ts.length-1;i++){
  const za=ts[i],zb=ts[i+1],mid=(za+zb)/2,xa=returnWallX(za),xb=returnWallX(zb)
  const base=Math.min(ground(xa,za),ground(xb,zb))-.09,top=2.19+.10*Math.sin(mid*.072)
  wallPiece(raw?brick:plaster,xa,za,xb,zb,base,top,.265)
  wallPiece(caps,xa,za,xb,zb,base+top-.055,.105,.42)
  wallPiece(toes,xa-.021,za,xb-.021,zb,base+.015,.13,.289)
  if(!raw || i%2===0){
   const z=za,x=returnWallX(z),gy=ground(x,z)
   box(x,gy+1.12,z,raw?.32:.45,2.24,raw?.30:.44,raw?'#918478':'#c1c1b6')
   box(x,gy+2.29,z,raw?.45:.60,.13,raw?.44:.58,'#8e9186')
  }
 }
}
// Recessed hand-laid bond along the photographed 03:09–03:17 stretch.
// Single mesh for the complete face: approximately 4,300 visible bricks,
// not 4,300 separate meshes. Narrow gaps expose the darker PBR wall body.
const bp:number[]=[],bc:number[]=[],bi:number[]=[]
const brickColors=['#ab927c','#b09a83','#9f8973','#b49b85','#a49483','#997c69'].map(c=>new Color(c))
for(let row=0;row<30;row++){
 const hh=.073,low=row*hh+.005
 for(let z=-98.95+(row%2)*.094;z>-126.40;z-=.188){
  const a=z-.007,b=Math.max(-126.46,z-.18),m=(a+b)/2
  if(a>-98.94||b>=a)continue
  const base=ground(returnWallX(m),m)-.09,top=2.19+.10*Math.sin(m*.072)
  if(low+hh>top-.08)continue
  const p=bp.length/3
  const color=brickColors[Math.abs(Math.floor(z*171.31+row*13.7))%brickColors.length]
  const shade=.82+.17*Math.min(1,row/6)+.03*Math.sin(row*2.7+z*47.1)
  for(const [u,v] of [[a,low],[b,low],[b,low+hh-.012],[a,low+hh-.012]]){
   bp.push(returnWallX(u)-.138,base+v,u);bc.push(color.r*shade,color.g*shade,color.b*shade)
  }
  bi.push(p,p+1,p+2,p,p+2,p+3)
 }
}
const brickFace=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(bp,3)).setAttribute('color',new Float32BufferAttribute(bc,3))
brickFace.setIndex(bi);brickFace.computeVertexNormals()
const soilZ=samples(-96,-126.4,.42)
const brickToeGround=surface([strip(soilZ.map((z):Point=>[returnEast(z),z]),soilZ.map((z):Point=>[returnWallX(z)-.12,z]))],
 (x,z)=>Math.max(ground(x,z)+.022,y(x,z)-.025),.42)
// Thin, irregular old vine stems descend on the indoor face of exposed brick.
for(const z of [-104,-109.6,-117.3,-123.5]){
 const base=ground(returnWallX(z),z),hx=returnWallX(z)-.15
 let prev: [number,number,number]=[hx,base+.16,z]
 for(let i=1;i<=8;i++){
  const q:[number,number,number]=[hx-.009,base+.16+i*.244,z+.14*Math.sin(i*.81+z)]
  streets.stem(prev,q,.012-i*.0009,.009-i*.00065,'#68594b',5)
  if(i>2&&i%2===0)streets.stem(q,[hx-.014,q[1]+.24,q[2]+.26*Math.sin(i*1.63+z)],.006,.0025,'#68594b',4)
  prev=q
 }
}

const hut=returnHut,hy=ground(hut.x,hut.z)+.09,west=hut.x-hut.w/2,north=hut.z-hut.d/2,south=hut.z+hut.d/2
// White-grey maintenance prefab visible for 196–203 s. Slender real reveals,
// metal rain edge, individual barred windows and a weathered ground plinth.
detail.boxes.push([hut.x,hy+hut.h/2,hut.z,hut.w,hut.h,hut.d,'#b9c4c8'])
box(hut.x,hy+.17,hut.z,hut.w+.055,.34,hut.d+.055,'#8c9390')
box(hut.x,hy+hut.h+.04,hut.z,hut.w+.35,.12,hut.d+.45,'#667780')
const roofPieces:BufferGeometry[]=[]
for(const side of [-1,1]){
 const q=new BoxGeometry(hut.w*.525+.13,.085,hut.d+.56)
 q.rotateZ(-side*.052);q.translate(hut.x+side*hut.w*.252,hy+hut.h+.12,hut.z);roofPieces.push(q)
}
for(let i=0;i<8;i++){
 const z=south-1.62-i*2.99
 if(i===2||i===6){
  box(west-.020,hy+1.08,z,.085,1.98,.94,'#78898f')
  box(west-.071,hy+1.09,z,.026,1.89,.046,'#455b64')
  box(west-.081,hy+1.02,z+.35,.026,.07,.08,'#454e53')
 }else{
  const ww=.84,hh=1.40,wy=hy+1.62
  box(west-.022,wy,z,.065,hh+.07,ww+.08,'#879697')
  detail.glass.push([west-.068,wy,z,.065,hh,ww,'#384d55'])
  for(const zz of [-.40,-.21,0,.21,.40])box(west-.115,wy,z+zz,.043,hh+.08,.026,'#909d9e')
  for(const yy of [-.69,-.23,.26,.69])box(west-.12,wy+yy,z,.041,.026,ww+.045,'#a3acab')
  box(west-.10,wy-hh/2-.035,z,.23,.09,ww+.18,'#aeb6b2')
 }
}
for(let z=north+.9;z<south;z+=3.65)box(west-.025,hy+hut.h/2,z,.032,hut.h-.32,.024,'#9faeaf')
// Narrow concrete gutter at the bottom of the wall and an exposed drain pipe.
const gutterZ=samples(north-.35,south+.15,.35)
const gutter=surface([strip(gutterZ.map((z):Point=>[returnEast(z),z]),
 gutterZ.map((z):Point=>[west+.03,z]))],(x,z)=>y(x,z),.42)
streets.stem([west-.30,hy+.13,south-.15],[west-.30,hy+.13,south-4.7],.055,.055,'#8d9692',10)
streets.stem([west-.3,hy+.13,south-4.7],[west-.31,hy+1.12,south-4.7],.055,.055,'#8d9692',10)

// A white painted limewash base on the winter avenue trunks, with individual
// tapered branches and fine asymmetric twig silhouettes; no sphere trees.
let seed=6137
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const canopyP:number[]=[],canopyC:number[]=[]
const canopyColors=['#627b49','#738451','#7a8c54','#596f42','#81905c'].map(c=>new Color(c))
function tree(x:number,z:number,i:number,foliate=false){
 const base=ground(x,z)+.012, h=6.9+rnd()*2.55, travel=rnd()*6.283,rr=.105+rnd()*.057
 const point=(t:number):[number,number,number]=>[x+.34*t*t*Math.cos(travel),base+h*t,z+.38*t*t*Math.sin(travel)]
 const wash=Math.min(.21,1.23/h)
 streets.stem([x,base-.12,z],point(wash),rr+.015,rr*.83,'#e8e5d9',9)
 let a=point(wash)
 const bark=['#564a3c','#6f6557','#615644','#4f4b42'][i%4]
 for(const t of [.33,.52,.69,.85,1]){
  const b=point(t)
  streets.stem(a,b,rr*(1-(a[1]-base)/h)+.007,rr*(1-t)+.004,bark,8);a=b
 }
 for(let j=0;j<11;j++){
  const u=.29+j*.054+rnd()*.02,r=point(u),ang=travel+j*2.399+rnd()*.42
  const scope=((1-u)*2.4+.35)*(.72+.66*rnd()),dx=Math.cos(ang)*scope,dz=Math.sin(ang)*scope
  const m:[number,number,number]=[r[0]+dx*.43,r[1]+.29+(.7-u)*.75+rnd()*.28,r[2]+dz*.43]
  const e:[number,number,number]=[r[0]+dx,r[1]+.91+(1-u)*1.15+rnd()*.53,r[2]+dz]
  streets.stem(r,m,.045*(1-u)+.011,.027,bark,7);streets.stem(m,e,.027,.006,bark,6)
  for(let k=1;k<=5;k++){
   const t=k/6,f:[number,number,number]=[m[0]+(e[0]-m[0])*t,m[1]+(e[1]-m[1])*t,m[2]+(e[2]-m[2])*t]
   const a2=ang+(k%2?1:-1)*(.43+rnd()*.64),len=.38+rnd()*.43
   const to:[number,number,number]=[f[0]+Math.cos(a2)*len,f[1]+.29+rnd()*.54,f[2]+Math.sin(a2)*len]
   streets.stem(f,to,.009,.0021,bark,4)
   if(foliate){
    for(let l=0;l<30;l++){
     const aa=rnd()*6.283,bb=rnd()*2-1,rd=Math.sqrt(rnd())*.64
     const x0=to[0]+Math.cos(aa)*rd,z0=to[2]+Math.sin(aa)*rd,y0=to[1]+bb*rd*.72
     const rot=rnd()*6.283,w=.026+rnd()*.034,len=.064+rnd()*.053
     const dx=Math.cos(rot),dz=Math.sin(rot),c=canopyColors[Math.floor(rnd()*canopyColors.length)]
     for(const [a,b] of [[0,0],[.53,-1],[1,0],[0,0],[1,0],[.53,1]]){
      canopyP.push(x0+dx*a*len-dz*b*w,y0+.024*Math.sin(a*3),z0+dz*a*len+dx*b*w);canopyC.push(c.r,c.g,c.b)
     }
    }
   }
  }
 }
}
returnTrees.forEach(([x,z],i)=>tree(x,z,i))
for(const [i,z] of [-159,-164.7,-170.5,-176.3,-182.0].entries())tree(641.45+.22*Math.sin(i*2.2),z,i+45)
northVergeTrees.forEach(([x,z],i)=>tree(x,z,i+16,i%7===3))
// A few taller evergreen silhouettes mix with the sparse winter planting.
for(const [i,[x,z]] of [[632.0,-123.9],[629.0,-160],[585.1,-177.9],[551.9,-177.6]].entries()) tree(x,z,i+64,true)
streets.hydrant(returnWest(-158.4)-.95,ground(returnWest(-158.4)-.95,-158.4),-158.4)
streets.hydrant(588.5,ground(588.5,-182.85),-182.85)

// Northbound approach: a few narrow low soil beds; trike & white car at
// the side opening, reflecting the permanent parking geometry in the video.
parking.deliveryTrike(629.6,y(629.6,-149.45),-149.45,true,'#b43d34')
cars.push({x:626.8,y:y(626.8,-146.4),z:-146.4,yaw:Math.PI*.5,color:'#eae9e3'})
// Transfer station side white wall and blue mobile-gate post, seen as the
// camera turns from the loading bays into the westbound passage at 03:38.
const wallZ=-194.72,wallH=1.78
for(let i=0;i<4;i++){
 const x=601.1+i*2.4,yy=ground(x,wallZ)
 box(x,yy+wallH/2,wallZ,2.4,wallH,.28,'#d4d2c7')
 box(x,yy+wallH+.04,wallZ,2.42,.11,.37,'#8f948b')
}
for(const x of [599.85,604.65,609.55])box(x,ground(x,wallZ)+.98,wallZ,.27,1.96,.34,'#b8b8ae')
box(599.10,ground(599.1,wallZ)+.96,wallZ,.44,1.92,.38,'#477ca0')
box(598.45,ground(598.45,wallZ)+.79,wallZ,1.17,1.58,.12,'#6f8a98')
for(let i=0;i<8;i++)box(597.92+i*.14,ground(598.45,wallZ)+.80,wallZ+.075,.031,1.53,.043,'#566e7b')

// Campus shuttle at transfer yard, a rounded white electric cart with
// open glazed benches and slender roof supports, not a generic cube.
const busX=603.7,busZ=-193.18,busY=northY(busX,busZ)
const busShell=getRoundedBoxGeometry(4.3,.31,1.60,.10,3)
for(const h of [.47,1.82])box(busX,busY+h,busZ,4.34,h<1?.13:.08,1.63,'#e1e1dc')
box(busX+1.78,busY+.76,busZ,.58,.43,1.42,'#d7dddd')
box(busX+2.13,busY+.57,busZ,.12,.15,1.46,'#39494f')
for(const dz of [-.52,.52])box(busX+2.2,busY+.77,busZ+dz,.042,.13,.22,'#ebe3c9')
detail.glass.push([busX+2.09,busY+1.30,busZ,.045,.81,1.28,'#526a75'])
for(let i=0;i<4;i++){
 const x=busX-1.45+i*.89
 box(x,busY+.64,busZ,.58,.10,1.30,'#716d66')
 box(x-.25,busY+.92,busZ,.085,.42,1.28,'#77736a')
 for(const dz of [-.68,.68])box(x,busY+1.26,busZ+dz,.046,1.14,.035,'#aeb5b6')
}
for(const xx of [-1.51,1.41])for(const zz of [-.72,.72]){
 detail.cylinders.push([busX+xx,busY+.26,busZ+zz,.48,.155,.48,'#282c2e',0,Math.PI/2,0])
 detail.cylinders.push([busX+xx,busY+.26,busZ+zz+.085*Math.sign(zz),.27,.033,.27,'#a0a8ab',0,Math.PI/2,0])
}
parking.deliveryTrike(618.8,northY(618.8,-195.75),-195.75,false,'#aa332d')
parking.deliveryTrike(626.5,northY(626.5,-193.95),-193.95,true,'#bd3d36')

// Westbound north dorm road: scooters on the *north* side in the gap
// alongside block 11, on the south side only in the widened paved bays.
const parkingStrips:Polygon[]=[]
parkingStrips.push(strip(samples(548.1,591.05,.45).map((x):Point=>[x,northRoadNorth(x)]),
 samples(548.1,591.05,.45).map((x):Point=>[x,-191.54])))
for(let i=0;i<38;i++){
 const x=548.55+i*1.11
 if([560.4,574.15,582.2].some(u=>Math.abs(x-u)<.77))continue
 const n=northRoadNorth(x),z=(n-191.54)/2
 parking.scooter(x,northY(x,z)+.009,z,Math.PI*.43+(i%3-.8)*.11,76+i)
}
for(const [a,b] of [[551.7,561.9],[575.5,581.1]]){
 const xs=samples(a,b,.48)
 const from=xs.map((x):Point=>[x,northRoadSouth(x)])
 const to=xs.map((x):Point=>[x,northRoadSouth(x)+1.68])
 parkingStrips.push(strip(from,to))
 for(let i=0,x=a+.60;x<b-.4;x+=1.05,i++){
  const z=northRoadSouth(x)+.94
  parking.scooter(x,northY(x,z)+.01,z,Math.PI*.72,119+i)
 }
}
for(let x=548.0;x<594;x+=.49){
 const a=northRoadSouth(x),b=northRoadSouth(x+.49)
 if((x>551.1&&x<562.1)||(x>575.1&&x<581.5))continue
 segment(x,a+.07,x+.49,b+.07,.105,.14,northY)
}
for(let x=595.0;x<629.0;x+=.5){
 // The station approach turn is deliberately open; do not fence its mouth.
 if(x>=614.8)continue
 const a=northRoadSouth(x),b=northRoadSouth(x+.5)
 segment(x,a+.07,x+.5,b+.07,.091,.14,northY)
}
const parkingPave=surface(parkingStrips,(x,z)=>northY(x,z)+.009,.48)
const lawnXs=samples(548.25,627.9,.48)
const lawnBorder=strip(lawnXs.map((x):Point=>[x,northRoadSouth(x)+.15]),
 lawnXs.map((x):Point=>[x,-175.10-.22*Math.sin(x*.18)]))
const northLawnPlan=clipPolygons2D('difference',lawnBorder,...parkingStrips)
const northLawn=surface(northLawnPlan,(x,z)=>ground(x,z)+.009,.49)
// Dry fallen leaves are painted in small irregular patches along the south
// grass verge, kept out of the roadway and beneath sparse winter crowns.
const pp:number[]=[],cc:number[]=[]
for(let j=0;j<950;j++){
 const x=547.3+rnd()*81.1,z=-181.8+rnd()*3.25
 if(z<northRoadSouth(x)+2.05)continue
 const yy=ground(x,z)+.013
 const ang=rnd()*6.28,len=.041+rnd()*.058,w=.026+rnd()*.018
 const dx=Math.cos(ang),dz=Math.sin(ang)
 const c=new Color(['#ba9765','#a3834e','#967845','#d3b17b'][j%4])
 for(const [a,b] of [[0,0],[.45,-1],[1,0],[0,0],[1,0],[.45,1]]){
  pp.push(x+dx*len*a-dz*w*b,yy+.002*Math.sin(a*3),z+dz*len*a+dx*w*b);cc.push(c.r,c.g,c.b)
 }
}
const treeCanopy=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(canopyP,3)).setAttribute('color',new Float32BufferAttribute(canopyC,3))
treeCanopy.computeVertexNormals()
const leaves=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pp,3)).setAttribute('color',new Float32BufferAttribute(cc,3))
leaves.computeVertexNormals()
const curb=mergeGeometries(curbParts),brickMesh=mergeGeometries(brick),plasterMesh=mergeGeometries(plaster),capMesh=mergeGeometries(caps),toeMesh=mergeGeometries(toes),roof=mergeGeometries(roofPieces)
const thin=streets.geometry()

export function DormNorthReturn(){return <group name="photo-fitted-north-dorm-return-03m09-to-03m56">
 <mesh geometry={straightRoad} receiveShadow><CorridorConcrete/></mesh>
 <mesh geometry={upperService} receiveShadow><CorridorConcrete/></mesh>
 <mesh geometry={joints} receiveShadow><meshStandardMaterial color="#a09a8d" roughness={1} transparent opacity={.66} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
 <mesh geometry={shoulder} receiveShadow><CampusSurface id="grass_worn" color="#b6ad87" repeat={[.68,.68]} double/></mesh>
 <mesh geometry={northLawn} receiveShadow><CampusSurface id="grass_worn" color="#b8aa78" repeat={[.68,.68]} double/></mesh>
 <mesh geometry={curb} castShadow receiveShadow><CampusSurface id="concrete_pavement" color="#a39b89" repeat={[.8,.8]} /></mesh>
 <mesh geometry={brickMesh} castShadow receiveShadow><CampusSurface id="red_brick" color="#a99c8a" repeat={[1.45,.92]} /></mesh>
 <mesh geometry={brickFace} receiveShadow><meshStandardMaterial vertexColors roughness={.96} side={DoubleSide}/></mesh>
 <mesh geometry={brickToeGround} receiveShadow><CampusSurface id="brown_soil" color="#998d79" repeat={[.8,.8]} double/></mesh>
 <mesh geometry={plasterMesh} castShadow receiveShadow><CampusSurface id="dirty_concrete" color="#c9c9bf" repeat={[1.08,.82]}/></mesh>
 <mesh geometry={toeMesh} receiveShadow><meshStandardMaterial color="#716a57" roughness={1}/></mesh>
 <mesh geometry={capMesh} castShadow receiveShadow><CampusSurface id="dirty_concrete" color="#787a70" repeat={[.6,.7]}/></mesh>
 <mesh geometry={roof} castShadow receiveShadow><CampusSurface id="metal_plate" color="#75858c" repeat={[.6,.75]}/></mesh>
 <mesh geometry={gutter} receiveShadow><CorridorConcrete/></mesh>
 <mesh geometry={parkingPave} receiveShadow><CampusSurface id="precast_stone_paving" color="#b4b3ab" repeat={[.68,.68]} double/></mesh>
 <mesh geometry={thin} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
 <mesh geometry={treeCanopy} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.91} side={DoubleSide}/></mesh>
 <mesh geometry={leaves} receiveShadow><meshStandardMaterial vertexColors roughness={1} side={DoubleSide}/></mesh>
 <mesh geometry={busShell} position={[busX,busY+.48,busZ]} castShadow receiveShadow><meshStandardMaterial color="#dfdfd6" roughness={.65}/></mesh>
 <SiteKit kit={detail}/><StreetParking layout={parking}/><ParkedCars cars={cars} isNight={false}/>
 
 </group>}
