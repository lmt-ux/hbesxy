import {BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Vector3} from 'three'
import {dormFourFace, corridorEdges, courtBedY, prunedRow, northWallZ, courtBank, westCorridorTrunks, westLawnY} from '../../../config/northCurve'

// Small avenue-specific stand: fine open winter crowns and a coat of lime on
// real trunk geometry (the fallback tree billboards do not carry limewash).
const wood:number[]=[],wCol:number[]=[],leaf:number[]=[],lCol:number[]=[]
let n=51397
const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
const axis=new Vector3(0,1,0), bark=['#6f6557','#897d6d','#60594c','#8b7e67'].map(c=>new Color(c))
const lime=new Color('#f2efe4'), olderLime=new Color('#c6c3ae')
function add(out:number[],col:number[],v:Vector3,c:Color,m=1){out.push(v.x,v.y,v.z);col.push(c.r*m,c.g*m,c.b*m)}
function limb(a:Vector3,b:Vector3,r:number,r2:number,c:Color,count=6){
 const dy=b.clone().sub(a).normalize(), ref=Math.abs(dy.y)>.91?new Vector3(0,0,1):axis
 const e=dy.clone().cross(ref).normalize(),f=dy.clone().cross(e).normalize()
 const ring=(o:Vector3,rr:number,i:number)=>{const a=i*2*Math.PI/count,k=1+.075*Math.sin(a*3+o.y*.52);return o.clone().addScaledVector(e,rr*k*Math.cos(a)).addScaledVector(f,rr*k*Math.sin(a))}
 for(let i=0;i<count;i++){const p=ring(a,r,i),q=ring(a,r,i+1),u=ring(b,r2,i),v=ring(b,r2,i+1),t=.91+.13*Math.sin(i*2.17)+.07*Math.cos(i*5.1+a.y*.7)
  for(const pt of [p,q,u,q,v,u])add(wood,wCol,pt,c,t)}
}
const spring=['#78894d','#7e9657','#9a9c60','#afac72','#657c51'].map(c=>new Color(c))
const winter=['#88815b','#87865c','#a48b6b','#8b895d','#ab9b75'].map(c=>new Color(c))
function spray(o:Vector3,scale:number,palette:Color[],density:number) {
 for(let k=0;k<density;k++){const a=random()*6.28,b=random()*2-1,l=Math.pow(random(),.41)*scale
  const p=o.clone().add(new Vector3(Math.cos(a)*l, b*.65*scale,Math.sin(a)*l))
  const yaw=random()*6.28,w=.021+.022*random(),len=.050+.064*random(),y=.008+.042*random()
  const u=new Vector3(Math.cos(yaw)*len,y,Math.sin(yaw)*len)
  const v=new Vector3(-Math.sin(yaw)*w,.02,Math.cos(yaw)*w)
  const mid=p.clone().addScaledVector(u,.55),c=palette[(random()*palette.length)|0]
  for(const point of [p,mid.clone().add(v),p.clone().add(u),p,p.clone().add(u),mid.clone().sub(v)])add(leaf,lCol,point,c,.85+.18*random())
 }
}
// A ridged, flared limewashed trunk with an irregular paint-to-bark boundary.
function washedTrunk(spine:(t:number)=>Vector3,lo:Vector3,wash:number,r:number,barkColor:Color,seed:number){
 const steps=12,segments=12,pts:Vector3[][]=[],colors:Color[][]=[]
 const col=new Color()
 for(let i=0;i<=steps;i++){
   const t=i/steps,p=i===0?lo:spine(t*wash),rr=r*(1.21-.23*t)+.034*Math.exp(-9*t)
   const row:Vector3[]=[],cs:Color[]=[]
   for(let j=0;j<segments;j++){
     const a=j/segments*Math.PI*2,rough=1+.09*Math.sin(a*3+seed+t*2)+.055*Math.sin(a*7-t*4)
     const topEdge=.89+.045*Math.sin(a*3+seed)+.025*Math.cos(a*7)
     const paint=1-Math.min(1,Math.max(0,(t-topEdge)/.115))
     row.push(p.clone().add(new Vector3(Math.cos(a)*rr*rough,0,Math.sin(a)*rr*rough)))
     const washCol=olderLime.clone().lerp(lime,.7+.21*Math.sin(a*5+t*5+seed))
     col.copy(barkColor).lerp(washCol,paint*(.95-.10*Math.max(0,Math.sin(a*7+t*13))))
     cs.push(col.clone().multiplyScalar(.92+.09*Math.sin(a*4+seed+t*5)))
   }
   pts.push(row);colors.push(cs)
 }
 for(let i=0;i<steps;i++)for(let j=0;j<segments;j++){
   const k=(j+1)%segments
   for(const [m,n] of [[i,j],[i+1,j],[i,k],[i,k],[i+1,j],[i+1,k]])add(wood,wCol,pts[m][n],colors[m][n])
 }
}
westCorridorTrunks.forEach(([x,z],i)=>{
 const onLawn=z<corridorEdges(x).dorm,base=onLawn?westLawnY(x,z):courtBedY(x,z)
 const h=(onLawn?7.3:7.0)+random()*3.05,az=random()*6.28,treeBark=bark[i%bark.length],lo=new Vector3(x,base-.085,z),r=.111+random()*.060
 const spine=(u:number)=>new Vector3(x+(.20*u+.39*u*u)*Math.cos(az)+.14*Math.sin(u*5+i)*u,base+u*h,z+(.42*u*u+.08*Math.sin(u*8))*Math.sin(az))
 const wash=((onLawn?1.22:1.15)+.16*random())/h
 washedTrunk(spine,lo,wash,r,treeBark,i)
 const heights=[wash,.25,.34,.43,.52,.64,.74,.83,.92,1];for(let j=1;j<heights.length;j++){
  const u=heights[j-1],v=heights[j];limb(spine(u),spine(v),r*(1-u)+.006,r*(1-v)+.004,treeBark,10)}
 for(let j=0;j<13;j++){
  const u=.28+j*.046+random()*.025,root=spine(u),ang=az+2.39*j+random()*.4
  const spread=((1-u)*2.5+.55)*(.65+.70*random()),rise=.95+(1-u)*1.75
  const near=root.clone().add(new Vector3(Math.cos(ang)*spread*.40,rise*.42,Math.sin(ang)*spread*.40))
  const tip=near.clone().add(new Vector3(Math.cos(ang+.22)*spread*.62,rise*.59,Math.sin(ang+.22)*spread*.62))
  // Reserve the wall, including all window returns and the canopy of leaves.
  if(onLawn)tip.z=Math.max(tip.z,dormFourFace+1.18)
  limb(root,near,r*(1-u)*.65+.012,.037,treeBark);limb(near,tip,.037,.012,treeBark)
  for(let twig=0;twig<6;twig++){const t=.17+twig*.17,off=(twig%2?1:-1)*(.37+random()*.64),ang2=ang+off
   const from=near.clone().lerp(tip,t),end=from.clone().add(new Vector3(Math.cos(ang2)*(.42+.38*random()),.43+.57*random(),Math.sin(ang2)*(.42+.42*random())))
   if(onLawn)end.z=Math.max(end.z,dormFourFace+1.1)
   limb(from,end,.012,.0027,treeBark,5)
   for(const sign of [-1,1]){
     const prong=end.clone().add(new Vector3(Math.cos(ang2+sign*.72)*(.14+.21*random()),.16+.33*random(),Math.sin(ang2+sign*.72)*(.18+.19*random())))
     if(onLawn)prong.z=Math.max(prong.z,dormFourFace+1.07)
     limb(end,prong,.0045,.0015,treeBark,4)
   }
   const evergreen=onLawn&&(i===0||i===3||i===7)
   const density=evergreen?28:onLawn?9:25
   if(evergreen||random()>(onLawn?.50:.34))spray(end,evergreen?.60:onLawn?.32:.49,evergreen||!onLawn?spring:winter,density)
  }
 }
})
// Low, pollarded trees on the crest below the dorm windows.
for(const [x,z] of prunedRow){
 const base=westLawnY(x,z),fork=new Vector3(x+.10*(random()-.5),base+1.01+random()*.26,z)
 const angle=random()*6.28,spread=.78+random()*.44
 const origin=new Vector3(x,base-.055,z)
 washedTrunk(t=>origin.clone().lerp(fork,t/.95),origin,.95,.052,bark[0],x*.39)
 for(let i=0;i<5;i++){
  const a=angle+i*2.4+random()*.7,dx=Math.cos(a)*spread*(.6+.7*random()),dz=Math.sin(a)*spread
  const elbow=fork.clone().add(new Vector3(dx*.40,.35+random()*.35,dz*.28))
  const tip=elbow.clone().add(new Vector3(dx*.31,.33+random()*.45,dz*.18))
  limb(fork,elbow,.033,.021,bark[0]);limb(elbow,tip,.021,.012,bark[1])
  for(const s of [-1,1]){
   const bud=tip.clone().add(new Vector3(s*.21,.18+random()*.23,dz*.10))
   limb(tip,bud,.012,.003,bark[0],4)
   for(let j=0;j<6;j++){
    const from=tip.clone().lerp(bud,j/5)
    const tiplet=from.clone().add(new Vector3(.39*(random()-.5),.05+random()*.28,.23*(random()-.5)))
    limb(from,tiplet,.008,.002,bark[1],3)
    if(j%2===0){
     const end=tiplet.clone().add(new Vector3(.19*(random()-.5),.04+random()*.13,.11*(random()-.5)))
     limb(tiplet,end,.004,.0015,bark[0],3)
    }
   }
  }
 }
}
// Trailing bamboo sprays over the coping, stopping at the end of the stone.
for(let x=468;x<courtBank.start-.24;x+=.32+random()*.53){
 const z=northWallZ(x),length=.23+random()**2*1.3
 let prev=new Vector3(x,4.13,z+.09)
 for(let j=0;j<=6;j++){
  const p=new Vector3(x+.09*Math.sin(j*.8+x),3.94-length*j/6,z-.43-.08*random())
  limb(prev,p,.008,.005,bark[2],4)
  spray(p,.17,spring,10)
  prev=p
 }
}
function geometry(p:number[],col:number[]){
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('color',new Float32BufferAttribute(col,3))
 g.computeVertexNormals();g.computeBoundingSphere();return g
}
const woodMesh=geometry(wood,wCol),leafMesh=geometry(leaf,lCol)
export function ChongdeAvenueTrees(){return <group name="field-wall-limewashed-avenue">
 <mesh geometry={woodMesh} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
 <mesh geometry={leafMesh} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.87} side={DoubleSide}/></mesh>
 </group>}
