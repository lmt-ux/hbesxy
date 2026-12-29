import { BufferGeometry,Color,Float32BufferAttribute } from 'three'
import { eastDormBankY,eastDormWallStart,eastDormWallEnd,eastDormWallSection } from '../../../config/eastDormPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
type V=[number,number,number]
type Mesh={p:number[];uv:number[];c:number[];i:number[]}
const mesh=():Mesh=>({p:[],uv:[],c:[],i:[]})
const shade=(col:string)=>new Color(col)
const noise=(i:number)=>{const a=Math.sin(i*53.761+21.2)*43758.5453;return a-Math.floor(a)}
const wall=mesh(),cap=mesh(),lawn=mesh()
function quad(m:Mesh,points:[V,V,V,V],col:Color,tint=1,grass=false) {
  const k=m.p.length/3
  for(const [x,y,z] of points){m.p.push(x,y,z);m.uv.push(x,grass?-z:y);m.c.push(col.r*tint,col.g*tint,col.b*tint)}
  m.i.push(k,k+1,k+2,k,k+2,k+3)
}
function wallAt(x:number) {
 const s=eastDormWallSection(x)
 // Shallow chamfer along the cap catches soft daylight, forms one continuous
 // in-situ cast concrete profile, not a row of identical blocks.
 const h=Math.max(.035,s.top-s.bottom)
 return [
  [x,s.bottom,s.wallFront],
  [x,s.top-Math.min(.055,h*.23),s.wallFront],
  [x,s.top,s.wallFront+.028],
  [x,s.top,s.wallBack-.018],
  [x,s.top-Math.min(.044,h*.23),s.wallBack],
  [x,s.bottom,s.wallBack],
 ] as V[]
}
let from=eastDormWallStart
for(let i=0;from<eastDormWallEnd-1e-4;i++){
 const to=Math.min(eastDormWallEnd,from+2.08+.51*noise(i)), panelTone=shade('#b3b3ad').lerp(shade('#8e918b'),noise(i+45)*.20)
 const a=wallAt(from+.004),b=wallAt(to-.004),tint=.94+.06*noise(i)
 // A dark recess behind each hairline construction joint, closed at the
 // base so the foot of the wall neither floats nor admits light.
 const A=wallAt(from),B=wallAt(to)
 quad(wall,[A[0],B[0],B[1],A[1]].map(([x,y,z])=>[x,y,z+.014]) as [V,V,V,V],shade('#81827f'),.89)
 for(let j=0;j<5;j++){
   const target=j===0||j===4?wall:cap
   const color=j===0||j===4?panelTone:shade('#c8c9c1')
   quad(target,[a[j],b[j],b[j+1],a[j+1]],color,tint)
 }
 if(i===0)quad(wall,[A[0],A[1],A[4],A[5]],panelTone,tint)
 if(to===eastDormWallEnd)quad(wall,[B[0],B[5],B[4],B[1]],panelTone,tint)
 // Cast-in-place panel face irregular pale silt line at its toe, very subtle.
 const splash=(v:V,p:V,f:number)=>[v[0]+.0,v[1]+(p[1]-v[1])*f,v[2]-.004] as V
 quad(wall,[splash(a[0],a[1],.025),splash(b[0],b[1],.025),splash(b[0],b[1],.18+.05*noise(i)),splash(a[0],a[1],.19)],shade('#acaea4'),.90)
 // Thin irregular moisture runnels underneath the coping; avoid regular thick black joints.
 for(let j=0;j<3;j++){
   const u=from+(to-from)*(.13+.27*j+.07*noise(i*17+j)),w=.024+.028*noise(i*11+j)
   const P=wallAt(Math.max(from+.006,u-w)),Q=wallAt(Math.min(to-.006,u+w))
   const fade=.12+.35*noise(i*13+j+9)
   const p=(v:V,q:V,t:number)=>[v[0],v[1]+(q[1]-v[1])*t,v[2]-.005] as V
   quad(wall,[p(P[1],P[0],.008),p(Q[1],Q[0],.005),p(Q[1],Q[0],fade*.71),p(P[1],P[0],fade)],shade('#a2a69c'),.96)
 }
 from=to
}
// Explicit finely sampled shoulder; matches the analytic terrain and touches
// both the wall's rear and the sports surface. Color is muted native turf.
const xN=132,zN=22
const colors=[shade('#a6a26c'),shade('#c0b687'),shade('#909b68')]
for(let i=0;i<=xN;i++){
 const x=eastDormWallStart+(eastDormWallEnd-eastDormWallStart)*i/xN,s=eastDormWallSection(x)
 for(let j=0;j<=zN;j++){
   const t=j/zN,z=s.wallBack+(s.crestZ-s.wallBack)*t
   const rgb=colors[0].clone().lerp(colors[1],.48+.20*Math.sin(x*.21+z*.93)).lerp(colors[2],.23+.12*Math.cos(x*.75-z*.54))
   const y=eastDormBankY(x,z)+.007
   lawn.p.push(x,y,z);lawn.uv.push(x,-z);lawn.c.push(rgb.r,rgb.g,rgb.b)
   if(i&&j){const k=i*(zN+1)+j,a=k-1,b=a-zN-1,c=b+1
     lawn.i.push(b,k,a,b,c,k)}
 }
}
function geometry(m:Mesh){
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(m.p,3))
 g.setAttribute('uv',new Float32BufferAttribute(m.uv,2))
 g.setAttribute('color',new Float32BufferAttribute(m.c,3))
 g.setIndex(m.i);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
const wallGeo=geometry(wall),capGeo=geometry(cap),lawnGeo=geometry(lawn)
export function EastDormRoadDetail(){
 return <group name="Dorm 8 / east stadium low concrete lawn shoulder">
   <mesh name="Continuous cast concrete toe wall" geometry={wallGeo} castShadow receiveShadow>
     <CampusSurface id="concrete_pavement" repeat={[.48,.75]} vertices double />
   </mesh>
   <mesh name="Chamfered wall coping" geometry={capGeo} castShadow receiveShadow>
     <CampusSurface id="concrete_pavement" repeat={[.5,.8]} vertices double />
   </mesh>
   <mesh name="Low grass shoulder from wall to track" geometry={lawnGeo} receiveShadow>
     <CampusSurface id="grass_worn" repeat={[.86,.86]} vertices double />
   </mesh>
 </group>
}
