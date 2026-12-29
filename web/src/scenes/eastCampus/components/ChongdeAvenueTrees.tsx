import {BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Vector3} from 'three'
import {dormFourFace, corridorEdges, courtBedY, prunedRow, northWallZ, courtBank, westCorridorTrunks, westLawnY} from '../../../config/northCurve'

// Small avenue-specific stand: fine open winter crowns and a coat of lime on
// real trunk geometry (the fallback tree billboards do not carry limewash).
const wood:number[]=[],wCol:number[]=[],leaf:number[]=[],lCol:number[]=[]
let n=51397
const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
const axis=new Vector3(0,1,0), bark=['#544d41','#655a49','#494736','#756e59'].map(c=>new Color(c))
const lime=new Color('#eeeade')
function add(out:number[],col:number[],v:Vector3,c:Color,m=1){out.push(v.x,v.y,v.z);col.push(c.r*m,c.g*m,c.b*m)}
function limb(a:Vector3,b:Vector3,r:number,r2:number,c:Color,count=6){
 const dy=b.clone().sub(a).normalize(), ref=Math.abs(dy.y)>.91?new Vector3(0,0,1):axis
 const e=dy.clone().cross(ref).normalize(),f=dy.clone().cross(e).normalize()
 const ring=(o:Vector3,rr:number,i:number)=>o.clone().addScaledVector(e,rr*Math.cos(i*2*Math.PI/count)).addScaledVector(f,rr*Math.sin(i*2*Math.PI/count))
 for(let i=0;i<count;i++){const p=ring(a,r,i),q=ring(a,r,i+1),u=ring(b,r2,i),v=ring(b,r2,i+1),t=.92+.1*Math.sin(i*2.17)
  for(const pt of [p,q,u,q,v,u])add(wood,wCol,pt,c,t)}
}
const spring=['#627b48','#718951','#76834a','#8a9357','#536540'].map(c=>new Color(c))
const winter=['#766e47','#7f7b4b','#98875d','#777a4c','#8d825b'].map(c=>new Color(c))
function spray(o:Vector3,scale:number,palette:Color[],density:number) {
 for(let k=0;k<density;k++){const a=random()*6.28,b=random()*2-1,l=Math.pow(random(),.41)*scale
  const p=o.clone().add(new Vector3(Math.cos(a)*l, b*.65*scale,Math.sin(a)*l))
  const yaw=random()*6.28,w=.030+.027*random(),len=.076+.077*random(),y=.02+.075*random()
  const u=new Vector3(Math.cos(yaw)*len,y,Math.sin(yaw)*len)
  const v=new Vector3(-Math.sin(yaw)*w,.02,Math.cos(yaw)*w)
  const mid=p.clone().addScaledVector(u,.55),c=palette[(random()*palette.length)|0]
  for(const point of [p,mid.clone().add(v),p.clone().add(u),p,p.clone().add(u),mid.clone().sub(v)])add(leaf,lCol,point,c,.85+.18*random())
 }
}
westCorridorTrunks.forEach(([x,z],i)=>{
 const onLawn=z<corridorEdges(x).dorm,base=onLawn?westLawnY(x,z):courtBedY(x,z)
 const h=(onLawn?9.4:8)+(.4+.6*random())*2.2,az=random()*6.28,treeBark=bark[i%bark.length],lo=new Vector3(x,base-(onLawn?.24:.105),z),r=.106+random()*.053
 const spine=(u:number)=>new Vector3(x+(.11*u+.46*u*u)*Math.cos(az)+.10*Math.sin(u*4)*u,base+u*h,z+.5*u*u*Math.sin(az))
 const wash=(onLawn?1.36:1.12)/h
 limb(lo,spine(wash),r+.025,r*.95,lime,9)
 const heights=[wash,.26,.41,.56,.72,.88,1];for(let j=1;j<heights.length;j++){
  const u=heights[j-1],v=heights[j];limb(spine(u),spine(v),r*(1-u)+.006,r*(1-v)+.004,treeBark,7)}
 for(let j=0;j<13;j++){
  const u=.28+j*.046+random()*.025,root=spine(u),ang=az+2.39*j+random()*.4
  const spread=((1-u)*2.4+.7)*(.8+.35*random()),rise=1.35+(1-u)*1.85
  const near=root.clone().add(new Vector3(Math.cos(ang)*spread*.40,rise*.42,Math.sin(ang)*spread*.40))
  const tip=near.clone().add(new Vector3(Math.cos(ang+.22)*spread*.62,rise*.59,Math.sin(ang+.22)*spread*.62))
  // Reserve the wall, including all window returns and the canopy of leaves.
  if(onLawn)tip.z=Math.max(tip.z,dormFourFace+1.18)
  limb(root,near,r*(1-u)*.65+.012,.037,treeBark);limb(near,tip,.037,.012,treeBark)
  for(let twig=0;twig<5;twig++){const t=.17+twig*.17,off=(twig%2?1:-1)*(.37+random()*.64),ang2=ang+off
   const from=near.clone().lerp(tip,t),end=from.clone().add(new Vector3(Math.cos(ang2)*(.42+.38*random()),.43+.57*random(),Math.sin(ang2)*(.42+.42*random())))
   if(onLawn)end.z=Math.max(end.z,dormFourFace+1.1)
   limb(from,end,.016,.003,treeBark,4)
   spray(end,onLawn?.51:.61,onLawn?winter:spring,onLawn?17:36)
  }
 }
})
// Low, pollarded trees on the crest below the dorm windows.
for(const [x,z] of prunedRow){
 const base=westLawnY(x,z),fork=new Vector3(x+.04*(random()-.5),base+1.10+random()*.15,z)
 const angle=random()*6.28,spread=.78+random()*.44
 limb(new Vector3(x,base-.105,z),fork,.065,.052,lime)
 for(let i=0;i<5;i++){
  const a=angle+i*2.4+random()*.4,dx=Math.cos(a)*spread,dz=Math.sin(a)
  const elbow=fork.clone().add(new Vector3(dx*.40,.49+random()*.18,dz*.22))
  const tip=elbow.clone().add(new Vector3(dx*.19,.57+random()*.22,dz*.12))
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
