import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, DataTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { courtBank, chongdeSouthGrade, northWallTop, northWallZ } from '../../../config/northCurve'

type P=[number,number]
const mat=['#746f61','#8a8270','#837c6f','#756f60','#918b7a','#706e62','#898576','#827d69'].map(v=>new Color(v))
const positions:number[]=[], colors:number[]=[]
function vertex(x:number,y:number,face:number,c:Color,k:number){
 positions.push(x,y,northWallZ(x)-face)
 colors.push(c.r*k,c.g*k,c.b*k)
}
let seed=817667
const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const base=(x:number)=>chongdeSouthGrade(x)-.02
// Cut a convex polygon by a perpendicular bisector. Neighbouring cells share
// their entire mortar edge, unlike horizontal rows of overlapping pebbles.
function clip(poly:P[],ax:number,ay:number,cut:number){
 const out:P[]=[]
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],dp=ax*p[0]+ay*p[1]-cut,dq=ax*q[0]+ay*q[1]-cut
  if(dp<=0)out.push(p)
  if((dp<0)!==(dq<0)){const t=dp/(dp-dq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}
 }
 return out
}
const mortar=new Color('#797467')
function masonry(a:number,b:number){
 const X=.74,Y=.54,N=Math.ceil((b-a)/X),M=Math.ceil(3.45/Y)
 const sites:P[][]=Array.from({length:N+2},(_,j)=>Array.from({length:M+2},(_,k)=>[a+(j-.5+.72*(noise()-.5))*X,(k-.5+.8*(noise()-.5))*Y]))
 for(let h=0;h<N;h++){
  const x=a+(b-a)*h/N,x2=a+(b-a)*(h+1)/N
  for(const f of [-.25,.246]){
   for(const [u,y] of [[x,base(x)],[x2,base(x2)],[x,northWallTop],[x,northWallTop],[x2,base(x2)],[x2,northWallTop]])vertex(u,y,f,mortar,1)
  }
 }
 for(let j=0;j<N+2;j++)for(let k=0;k<M+2;k++){
  const [cx,cy]=sites[j][k];let poly:P[]=[[a,0],[b,0],[b,3.65],[a,3.65]]
  for(let n=Math.max(0,j-2);n<=Math.min(N+1,j+2)&&poly.length;n++)
   for(let m=Math.max(0,k-2);m<=Math.min(M+1,k+2)&&poly.length;m++){
    if(n===j&&m===k)continue
    const [qx,qy]=sites[n][m];poly=clip(poly,qx-cx,qy-cy,(qx*qx+qy*qy-cx*cx-cy*cy)/2)
   }
  // Clip along sloping road base and under the existing stone coping.
  // cy is measured relative to the same global 0.30m datum for adjacent cells.
  poly=clip(poly,0,1,northWallTop-.3);poly=clip(poly,0,-1,-(base(cx)-.3))
  if(poly.length<3)continue
  const gx=poly.reduce((s,p)=>s+p[0],0)/poly.length,gy=poly.reduce((s,p)=>s+p[1],0)/poly.length
  const hue=mat[Math.floor(noise()*mat.length)],f=.28+.05*noise(),shade=.92+.09*noise(),ax=(noise()-.5)*.10,ay=(noise()-.5)*.12
  const put=(p:P,u:number,off:number,t:number)=>{const x=gx+(p[0]-gx)*u,y=gy+(p[1]-gy)*u;vertex(x,y+.30,f+off+(x-gx)*ax+(y-gy)*ay,hue,t*shade)}
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length]
    put([gx,gy],1,.03,1.02);put(p,.81,.015,.97);put(q,.81,.015,1)
    put(p,.81,.015,.92);put(q,.81,.015,.95);put(q,.969,-.012,.72)
    put(p,.81,.015,.92);put(q,.969,-.012,.72);put(p,.969,-.012,.76)
  }
 }
}
masonry(467.2,courtBank.start);masonry(534.5,556)
const wall=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(positions,3)).setAttribute('color',new Float32BufferAttribute(colors,3))
const uv:number[]=[]
for(let i=0;i<positions.length;i+=3)uv.push(positions[i]*.61,positions[i+1]*.71)
wall.setAttribute('uv',new Float32BufferAttribute(uv,2))
wall.computeVertexNormals()
// Shared seamless mineral grain. The same small tile provides porous relief;
// the individual tessellated stones retain their own faces and mortar depth.
const size=128,pixels=new Uint8Array(size*size*4)
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const k=(j*size+i)*4,a=i*2*Math.PI/size,b=j*2*Math.PI/size
 const stratum=Math.sin(a*5+2*Math.sin(b*4))*.3+Math.cos(a*9-b*5)*.24+Math.sin(b*13+a*3)*.17
 const n=noise(),value=217+stratum*22+(n-.5)*32
 pixels[k]=value;pixels[k+1]=value;pixels[k+2]=value-2;pixels[k+3]=255
}
const mineral=new DataTexture(pixels,size,size,RGBAFormat)
mineral.wrapS=mineral.wrapT=RepeatWrapping;mineral.magFilter=LinearFilter;mineral.minFilter=LinearMipmapLinearFilter
mineral.generateMipmaps=true;mineral.colorSpace=SRGBColorSpace;mineral.needsUpdate=true
export function NorthFieldstoneFace(){return <mesh name="chongde-random-fieldstone" geometry={wall} castShadow receiveShadow>
 <meshStandardMaterial vertexColors map={mineral} bumpMap={mineral} bumpScale={.045} roughness={.96} side={DoubleSide}/>
</mesh>}
