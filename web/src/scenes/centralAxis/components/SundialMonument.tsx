import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, Vector2, LatheGeometry, BoxGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { dialDeckY, shaftHeight, sundialSteps } from '../sundialPlazaPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'

// The real dial shaft is two straight, gently tapering cut-stone fins, with
// a recessed charcoal slot. Its broad and narrow elevations are different.
// Build the cross-sections rather than scaling or distorting an image-to-3D mesh.
const baseY=sundialSteps[2].y
function fin(centerX:number,baseX:number,baseZ:number,topX:number,topZ:number,height:number,centerZ=0,topCenterZ=centerZ){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 const profile=(y:number)=>{const t=Math.min(1,Math.max(0,(y-baseY)/height)),hx=(baseX+(topX-baseX)*t)/2,hz=(baseZ+(topZ-baseZ)*t)/2,b=.032,cz=centerZ+(topCenterZ-centerZ)*t
  return [[centerX-hx+b,y,cz-hz],[centerX+hx-b,y,cz-hz],[centerX+hx,y,cz-hz+b],[centerX+hx,y,cz+hz-b],[centerX+hx-b,y,cz+hz],[centerX-hx+b,y,cz+hz],[centerX-hx,y,cz+hz-b],[centerX-hx,y,cz-hz+b]]
 }
 const a=profile(baseY),b=profile(baseY+height)
 for(let j=0;j<8;j++){
  const k=(j+1)%8,s=p.length/3,len=Math.hypot(a[k][0]-a[j][0],a[k][2]-a[j][2])
  // Planar side normals and full height joint coordinates; no pinched polygons.
  p.push(...a[j],...b[j],...b[k],...a[k]);uv.push(0,0,0,height,len,height,len,0);idx.push(s,s+1,s+2,s,s+2,s+3)
 }
 const s=p.length/3;for(const t of b){p.push(...t);uv.push(t[0],t[2])}
 for(let j=1;j<7;j++)idx.push(s,s+j+1,s+j)
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const main=fin(-.475,.91,2.84,.82,1.08,shaftHeight-.34,-.035)
const backA=fin(.55,.86,1.14,.76,.415,shaftHeight-.6,.787,.3395)
const backB=fin(.55,.86,1.14,.76,.415,shaftHeight-.73,-.693,-.2455)
const rearWeb=fin(.34,.34,.36,.25,.185,shaftHeight-.78,.047)
const slot=fin(.037,.31,2.20,.26,.70,shaftHeight-.48)
const crown=fin(-.475,.76,.71,.72,.67,shaftHeight,-.035)
// One continuous revolve with three positive stone risers and narrow bevels.
const outline:Vector2[]=[new Vector2(0,dialDeckY-.035),new Vector2(sundialSteps[0].r,dialDeckY-.035)]
for(let i=0;i<sundialSteps.length;i++){
 const {r,y}=sundialSteps[i]
 const next=sundialSteps[i+1]
 outline.push(new Vector2(r,y-.021),new Vector2(r-.034,y))
 if(next)outline.push(new Vector2(next.r,y))
}
outline.push(new Vector2(0,baseY))
const plinth=new LatheGeometry(outline,128)
plinth.computeVertexNormals()
function stoneGrain(){
 const n=256,data=new Uint8Array(n*n*4);let seed=8321
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const f=seed/4294967296, fleck=(f-.5)*16, joint=(i<2||j<2)?-24:(i<3||j<3)?-8:0
  const k=4*(j*n+i),base=203+fleck+joint+2.6*Math.sin(i*.06)*Math.cos(j*.09)
  data[k]=base+7;data[k+1]=base+3;data[k+2]=base-6;data[k+3]=255
 }
 const tex=new DataTexture(data,n,n);tex.colorSpace=SRGBColorSpace;tex.wrapS=tex.wrapT=RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=LinearMipmapLinearFilter;tex.anisotropy=8;tex.repeat.set(0.92,0.75);tex.needsUpdate=true;return tex
}
const granite=stoneGrain()
// The small metal shadow pin beside the upper slit is visible in the real views.
const bars:BoxGeometry[]=[]
function bar(x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
 const g=new BoxGeometry(w,h,d);g.rotateZ(rz);g.translate(x,y,z);bars.push(g)
}
const pinY=baseY+shaftHeight-1.22
bar(-1.03,pinY,.10,.20,.22,.19)
bar(-1.16,pinY-.025,.10,.42,.066,.11,.17)
bar(-1.31,pinY+.067,.10,.17,.07,.17,.67)
const marker=mergeGeometries(bars)!;bars.forEach(g=>g.dispose())
// keep all source geometry deterministic and renderable without remote assets
export function SundialMonument(){
 return <group name="sundial-true-stone-monument">
  <mesh geometry={plinth} castShadow receiveShadow><CampusSurface id="concrete_pavement" color="#c4c3b9" repeat={[10,1.4]}/></mesh>
  <mesh geometry={slot} castShadow receiveShadow><meshStandardMaterial color="#393a34" roughness={.93}/></mesh>
  <mesh geometry={main} castShadow receiveShadow><meshStandardMaterial map={granite} roughness={.87}/></mesh>
  <mesh geometry={rearWeb} castShadow receiveShadow><meshStandardMaterial color="#383b37" roughness={.92}/></mesh>
  <mesh geometry={backA} castShadow receiveShadow><meshStandardMaterial map={granite} color="#eae5da" roughness={.88}/></mesh>
  <mesh geometry={backB} castShadow receiveShadow><meshStandardMaterial map={granite} color="#dedbd2" roughness={.88}/></mesh>
  <mesh geometry={crown} castShadow receiveShadow><meshStandardMaterial map={granite} roughness={.84}/></mesh>
  <mesh geometry={marker} castShadow receiveShadow><meshStandardMaterial color="#383b37" roughness={.66} metalness={.45}/></mesh>
 </group>
}
