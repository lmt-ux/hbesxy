import { BufferGeometry,Color,DataTexture,Float32BufferAttribute,RepeatWrapping,RGBAFormat,SRGBColorSpace } from 'three'
import { zhishanLane,rearLane,zhishanBeds,zhishanBikes,zhishanPoolTrees } from '../../../config/zhishanParkingPlan'
import { local } from '../../../config/planScale'
import { Parking,StreetParking } from '../../../engine/components/StreetParking'
import { SiteKit,Kit } from '../../../engine/components/SiteKit'
import { TreeStand,type Plant } from '../../../engine/components/TreeStand'
import { Detail,DetailMesh } from '../../../engine/components/CampusDetail'
import { Plantings,type Placement } from '../../../engine/schoolKit/Plantings'
import { strip,surface } from '../../../service/landscapeGeometry'

const lane=zhishanLane, road=rearLane
const kit=new Kit(),detail=new Detail(),parking=new Parking()
const noise=(i:number)=>{const n=Math.sin(i*73.137+13.21)*43758.5453;return n-Math.floor(n)}
const plate=(x0:number,x1:number,z0:number,z1:number)=>strip([[x0,z0],[x0,z1]],[[x1,z0],[x1,z1]])
const laneGeo=surface([plate(lane.west,lane.east,lane.north,lane.south),plate(road.west,road.east,road.north,road.south)],()=>lane.y,.72)
const sz=128, pixels=new Uint8Array(sz*sz*4)
for(let i=0;i<sz*sz;i++){
 const px=i%sz,pz=(i/sz)|0,v=232+6*Math.sin(px*.13+pz*.08)*Math.cos(pz*.19)+(noise(i)-.5)*18
 pixels[i*4]=v;pixels[i*4+1]=v-1;pixels[i*4+2]=v-3;pixels[i*4+3]=255
}
const mineral=new DataTexture(pixels,sz,sz,RGBAFormat)
mineral.wrapS=mineral.wrapT=RepeatWrapping;mineral.repeat.set(.31,.48);mineral.colorSpace=SRGBColorSpace;mineral.needsUpdate=true
const roadY=lane.y
// Faint concrete slab separations match the real brushed surface, not dark
// asphalt paint or an arbitrary rectangular paving pattern.
for(let z=33.8;z<lane.south-.15;z+=5.1){
 kit.slab([(lane.west+lane.east)/2,z,lane.east-lane.west-.015,.022],'#a5a39d',roadY+.003,.008)
}
for(let x=98;x<194;x+=4.5)
 kit.slab([x,(road.north+road.south)/2,.021,road.south-road.north-.02],'#a4a39c',roadY+.003,.008)
// Segmented yellow parking lines. The east/west aisle never loses the
// centre clear path, including the route to the library and rear T-junction.
const yellow=['#d7b74d','#dabe53','#c9ad45']
for(const side of [-1,1]){
 const outer=side<0?lane.west:lane.east, inner=outer-side*lane.bay
 const runs=side<0?[[36.05,54.35],[59.65,83.95]]:[[30.65,54.35],[59.65,83.95]]
 for(const [a,b] of runs){
   kit.slab([inner,(a+b)/2,.072,b-a],yellow[0],roadY+.009,.009)
   const count=Math.round((b-a)/.95)
   for(let i=0;i<=count;i++){
     const z=a+(b-a)*i/count
     kit.slab([(outer+inner)/2,z,lane.bay-.014,.061],yellow[i%3],roadY+.01,.009)
   }
 }
}
const rearInner=road.parkingInner,rearOuter=road.parkingOuter,rearEnd=lane.west-.22,rearStart=102
kit.slab([(rearStart+rearEnd)/2,rearInner,rearEnd-rearStart,.086],yellow[0],roadY+.01,.009)
for(let i=0;i<=80;i++){
 const x=rearStart+(rearEnd-rearStart)*i/80
 kit.slab([x,(rearInner+rearOuter)/2,.061,rearInner-rearOuter],yellow[i%3],roadY+.01,.009)
}
// Low edges only where road meets the green verge; the mouth is open.
// Existing rear kerb continues at road.north/south in ZhishanSouth.
for(const x of [lane.west-.10,lane.east+.10]) for(const [a,b] of [[29.8,54.15],[59.85,85.95]]){
 kit.slab([x,(a+b)/2,.20,b-a],'#bbb8ae',.245,.23)
}
// Grounded leaf bed and pale block walls. Soil stays behind the capstone;
// the small front-corner planter is low, trimmed and clear of the lane.
const soilP:number[]=[],soilU:number[]=[],soilI:number[]=[]
function soil(x0:number,x1:number,z0:number,z1:number,y:number){
 const i=soilP.length/3
 for(const x of [x0,x1])for(const z of [z0,z1]){soilP.push(x,y,z);soilU.push(x,-z)}
 soilI.push(i,i+1,i+2,i+2,i+1,i+3)
}
const hues=['#b5b1a5','#c1bcb0','#aca99f','#b8b4aa','#a8a69b']
function castWall(b:typeof zhishanBeds[number]){
 const d=.22,mid=(b.top+.12)/2,h=b.top-.12-.075
 for(const x of [b.west+d/2,b.east-d/2]){
  kit.boxes.push([x,mid-.035,(b.north+b.south)/2,d,h,b.south-b.north,'#a8a69e'])
  const n=Math.ceil((b.south-b.north)/1.13)
  for(let i=0;i<n;i++){
   const len=(b.south-b.north)/n,z=b.north+len*(i+.5)
   for(let r=0;r<2;r++)kit.boxes.push([x,.12+.106+r*.19,z,d+.012,.185,len-.014,hues[(i+r)%hues.length]])
  }
  kit.slab([x,(b.north+b.south)/2,d+.09,b.south-b.north+.045],'#bdb8ac',b.top,.079)
 }
 for(const z of [b.north+d/2,b.south-d/2]){
  kit.boxes.push([(b.west+b.east)/2,mid-.035,z,b.east-b.west-2*d,h,d,'#a8a69e'])
  const n=Math.ceil((b.east-b.west-2*d)/1.13),run=(b.east-b.west-2*d)/n
  for(let i=0;i<n;i++)for(let r=0;r<2;r++)
    kit.boxes.push([b.west+d+run*(i+.5),.12+.106+r*.19,z,run-.014,.185,d+.012,hues[(i+r+1)%hues.length]])
  kit.slab([(b.west+b.east)/2,z,b.east-b.west-2*d+.01,d+.09],'#bdb8ac',b.top,.079)
 }
 soil(b.west+.23,b.east-.23,b.north+.23,b.south-.23,b.soil)
}
for(const b of zhishanBeds)castWall(b)
function buffer(p:number[],uv:number[],idx:number[],colors?:number[]){
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3))
 if(uv.length)g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 if(colors)g.setAttribute('color',new Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g
}
const soilGeo=buffer(soilP,soilU,soilI)
const leafTexSize=256,litterPixels=new Uint8Array(leafTexSize*leafTexSize*4)
for(let i=0;i<leafTexSize*leafTexSize;i++){
 const t=noise(i*4.7),v=19*t
 litterPixels[i*4]=84+v;litterPixels[i*4+1]=58+v*.7;litterPixels[i*4+2]=42+v*.48;litterPixels[i*4+3]=255
}
// Irregular overlapping leaf silhouettes, twin tones and curved midribs.
// At eye level the real geometry fragments stand proud of this dense litter.
for(let n=0;n<680;n++){
 const cx=Math.floor(noise(n*3.01)*leafTexSize),cy=Math.floor(noise(n*4.23+7)*leafTexSize)
 const rx=4+noise(n*6.7)*4,ry=7+noise(n*5.1+14)*6
 const a=noise(n*2.61+19)*6.28318,c=Math.cos(a),s=Math.sin(a)
 const base=[96+58*noise(n+.7),67+48*noise(n+4.4),47+34*noise(n+12.7)]
 const r=Math.ceil(ry+rx*.4)
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
  const u=(x*c+y*s)/rx,v=(y*c-x*s)/ry
  if(Math.abs(v)>1 || Math.abs(u)>Math.pow(Math.max(0,1-v*v),.66)*(.90+.1*Math.sin(v*8+n)))continue
  const j=((cy+y+leafTexSize)%leafTexSize*leafTexSize+(cx+x+leafTexSize)%leafTexSize)*4
  const rib=Math.abs(u+.13*Math.sin(v*2+n))<.085?13:0
  const shade=u>0?1.09:.90
  litterPixels[j]=base[0]*shade+rib;litterPixels[j+1]=base[1]*shade+rib*.78;litterPixels[j+2]=base[2]*shade+rib*.49
 }
}
const litter=new DataTexture(litterPixels,leafTexSize,leafTexSize,RGBAFormat)
litter.wrapS=litter.wrapT=RepeatWrapping;litter.repeat.set(.95,.95);litter.colorSpace=SRGBColorSpace;litter.needsUpdate=true
const leafP:number[]=[],leafC:number[]=[],leafI:number[]=[]
const autumn=['#8d674b','#9e7956','#b69469','#71563f','#826048','#bf9c74','#73583e'].map(x=>new Color(x))
const b=zhishanBeds[1]
for(let i=0;i<4100;i++){
 const x=b.west+.29+noise(i+.13)*(b.east-b.west-.58)
 const z=b.north+.29+noise(i+43.8)*(b.south-b.north-.58)
 const a=noise(i+17)*6.28318,len=.038+.075*noise(i*2+3),wid=.014+.033*noise(i*3+8)
 const y=b.soil+.007+.013*noise(i*7+2),tint=autumn[i%autumn.length],s=leafP.length/3
 for(const [u,v,h] of [[-1,0,0],[-.33,1,.002],[.54,.65,0],[1,0,.001],[.49,-.76,.003],[-.42,-.83,0],[0,0,.008+.01*noise(i)]]) {
   leafP.push(x+u*len*Math.cos(a)-v*wid*Math.sin(a),y+h,z+u*len*Math.sin(a)+v*wid*Math.cos(a))
   const shade=.91+.12*noise(i+v)
   leafC.push(tint.r*shade,tint.g*shade,tint.b*shade)
 }
 for(let j=0;j<6;j++)leafI.push(s+6,s+(j+1)%6,s+j)
}
const leaves=buffer(leafP,[],leafI,leafC)
const plants:Plant[]=[]
type BranchPoint=[number,number,number]
// The large bed in the source clip is a winter deciduous grove, with a
// few evergreen crowns and white-painted exposed trunks. Model the forks
// and fine branches on four trees, instead of obscuring the bed in foliage.
for(const [i,[x,y,z,ht,w,a]] of zhishanPoolTrees.entries()){
 if(i===0||i===1||i===4){plants.push([x,y,z,ht,w,a]);continue}
 const p=detail.poles,rad=.15+ht*.009
 const at=(h:number):BranchPoint=>[
  x+local(.16*Math.sin(h*.7+i)*Math.max(0,h-1)/ht),
  y+h,z+local(.23*Math.sin(h*.57+i*1.77)*h/ht)
 ]
 p.stem(at(0),at(1.10),rad,rad*.84,'#e7e4db',12)
 p.stem(at(1.10),at(1.165),rad*.85,rad*.84,'#d8c72c',12)
 const bark=['#5a5147','#695e51','#544c43'][i%3]
 let prev=1.165
 for(const h of [ht*.39,ht*.61,ht*.81,ht]){
  p.stem(at(prev),at(h),rad*(1-.87*prev/ht),rad*Math.max(.035,1-.95*h/ht),bark,9);prev=h
 }
 for(let k=0;k<11;k++){
  const h=ht*(.34+.054*k),angle=i*1.5+k*2.40,sx=at(h)
  const size=ht*(.33-.013*k)*(.80+.26*noise(i*30+k))
  const vec=(start:BranchPoint,len:number,az:number,rise:number):BranchPoint=>[
    start[0]+local(Math.cos(az)*len),start[1]+len*rise,start[2]+local(Math.sin(az)*len)
  ]
  const mid=vec(sx,size*.46,angle,.48+.30*noise(i+k)),tip=vec(mid,size*.54,angle+.16,.58)
  const r0=.052*(1-.055*k)
  p.stem(sx,mid,r0,r0*.57,bark,7);p.stem(mid,tip,r0*.57,.011,bark,6)
  for(let j=0;j<3;j++){
   const t0=.4+j*.23,q:BranchPoint=[mid[0]+(tip[0]-mid[0])*t0,mid[1]+(tip[1]-mid[1])*t0,mid[2]+(tip[2]-mid[2])*t0]
   const aa=angle+(j%2?-.77:.82),u=vec(q,size*.32*(1-j*.16),aa,.72)
   p.stem(q,u,.017-j*.003,.005,bark,5)
   for(let e=0;e<2;e++){
    const v=vec(u,size*(.14+.06*noise(k*12+j*4+e)),aa+(e===0?-.42:.56),.9)
    p.stem(u,v,.0053,.0022,bark,4)
   }
  }
 }
}
const hedge:Placement[]=[]
const h=zhishanBeds[0]
for(let x=h.west+.43;x<h.east-.34;x+=.44)for(const z of [h.north+.42,h.south-.42])
 hedge.push([x,h.soil,z,.55,x+z])
for(let z=h.north+.82;z<h.south-.75;z+=.48)for(const x of [h.west+.45,h.east-.45])
 hedge.push([x,h.soil,z,.58,x+z])
for(const [i,z] of [62.3,73.15,82.5].entries()){
 const x=189.30
 kit.slab([x,z,1.55,1.5],'#b2aea2',.255,.22)
 kit.slab([x,z,1.27,1.22],'#526345',.253,.03)
 plants.push([x,.25,z,5.7+i*.38,3.1+i*.43,i+8.2])
 for(let j=0;j<3;j++){
  const a=j*Math.PI*2/3+.3
  detail.poles.stem([x+.61*Math.cos(a),.18,z+.60*Math.sin(a)],[x,.25+1.34,z],.028,.028,'#38856c')
 }
}
for(const [x,y,z,ht] of plants){
 const d=.17+ht*.013
 kit.cylinders.push([x,y+1.17,z,d,.085,d,'#d8c932'])
}
// Existing scooter geometry and instanced LOD, with separately merged cloth
// skirts for the distinctive blue shared-bike wind shields in the clip.
const cp:number[]=[],cc:number[]=[],ci:number[]=[]
const cloth=['#2475ad','#2a82bc','#2a78a5','#347eb2','#226da0'].map(x=>new Color(x))
for(const [i,bike] of zhishanBikes.entries()){
 const {x,z,heading,seed,color}=bike
 parking.scooter(x,roadY+.008,z,heading,seed,color)
 if(!bike.cover)continue
 const yaw=heading+Math.sin(seed*13.7)*.105,c=Math.cos(yaw),s=Math.sin(yaw)
 const rows=12,cols=10,first=cp.length/3,col=cloth[i%cloth.length]
 for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
  const t=j/rows,u=k/cols*2-1
  const half=.26+.11*Math.sin(t*Math.PI*.95),a=u*half
  const fold=.018*Math.sin(u*12+t*3+i)*Math.sin(t*Math.PI)
  const y=roadY+1.13-.82*t+.045*Math.cos(u*Math.PI)*Math.sin(t*Math.PI)+fold
  const f=.54-(.16*t)+.054*u*u+.027*Math.sin(u*3+t*8+i)
  cp.push(x+local(a*c+f*s),y,z+local(f*c-a*s))
  const val=.94+.13*Math.sin(u*5+t*18+i)*Math.sin(t*Math.PI)
  cc.push(col.r*val,col.g*val,col.b*val)
  if(j&&k){
   const n=first+j*(cols+1)+k
   ci.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
  }
 }
}
const covers=buffer(cp,[],ci,cc)
export const zhishanParkingLayout=parking
export const zhishanParkingRoadGeometry=laneGeo
export function ZhishanParkingLane(){
 return <group name="Zhishan east scooter avenue and autumn leaf planter">
  <mesh geometry={laneGeo} receiveShadow><meshStandardMaterial color="#c0beb8" map={mineral} roughness={.97}/></mesh>
  <SiteKit kit={kit}/><DetailMesh layout={detail}/>
  <mesh geometry={soilGeo} receiveShadow><meshStandardMaterial map={litter} color="#b5a28d" roughness={.98}/></mesh>
  <mesh geometry={leaves} receiveShadow><meshStandardMaterial vertexColors roughness={.99} side={2}/></mesh>
  <TreeStand plants={plants} limewash/>
  <Plantings name="shrub_03" items={hedge}/>
  <StreetParking layout={parking}/>
  <mesh name="Blue textile scooter wind covers" geometry={covers} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.96} side={2}/></mesh>
 </group>
}
