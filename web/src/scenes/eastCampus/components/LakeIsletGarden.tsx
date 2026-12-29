import { getPbrTextureSet } from '../../../service/pbrTextureService'
import * as T from 'three'
import { islet,island,islandRadialRadius,islandSurfaceOffset,islandSignedDistance } from '../../../config/lakePlan'
import { shore } from '../../../config/axisLevels'
import { meadowWind,type Shader } from './lakeGust'

function localLight(mode:'sand'|'turf'|'leaves'|'rock'|'wood'){
  return (s:Shader)=>{
    if(mode==='leaves') meadowWind(s)
    if(mode==='turf'||mode==='sand') s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
      vec3 grains=texture2D(map,vMapUv).rgb;
      float yGrain=dot(grains,vec3(.2126,.7152,.0722));
      float grainShade=clamp(pow(yGrain/${mode==='turf'?'.223':'.232'},${mode==='turf'?'1.34':'1.48'}),.37,1.58);
      diffuseColor.rgb*=grainShade*mix(vec3(1.),clamp(grains/max(.015,yGrain),vec3(.62),vec3(1.48)),${mode==='turf'?'.63':'.44'});
      #endif`)
    s.vertexShader='varying vec3 vIsletP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vIsletP=position;')
    s.fragmentShader='varying vec3 vIsletP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 ip=vIsletP.xz; float depth=vIsletP.y;
      float broad=.51*sin(ip.x*2.93+ip.y*1.57)+.49*cos(ip.y*2.27-ip.x*1.89);
      float grain=sin(ip.x*76.5+8.4*sin(ip.y*17.7))*cos(ip.y*59.8-ip.x*28.3);
      float fine=1.-smoothstep(.018,.078,max(fwidth(ip.x),fwidth(ip.y)));
      diffuseColor.rgb*=1.+broad*${mode==='turf'?'.11':'.06'}+grain*fine*${mode==='rock'||mode==='sand'?'.16':'.06'};
      ${mode==='rock'?'float pale=smoothstep(.73,.90,sin(ip.x*11.6+depth*12.4+3.1*sin(ip.y*4.4))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.30,.25),pale*.29);':''}
    `).replace('#include <opaque_fragment>',`
      // Outdoor gravel and limestone receive broad sky even in the building's
      // direct shadow; avoid a black rim without changing campus exposure.
      float skylight=.62*length(ambientLightColor);
      #if NUM_DIR_LIGHTS > 0
        skylight+=.42*length(directionalLights[0].color);
      #endif
      outgoingLight+=diffuseColor.rgb*vec3(1.,.97,.90)*clamp(skylight,0.,1.)*${({sand:'.47',rock:'.31',turf:'.25',leaves:'.18',wood:'.18'})[mode]};
      #include <opaque_fragment>`)
  }
}
const turfLight=localLight('turf'),sandLight=localLight('sand'),leavesLight=localLight('leaves'),woodLight=localLight('wood')
export const isletRockLight=localLight('rock')

const TAU=2*Math.PI, smooth=T.MathUtils.smoothstep
const n=(i:number)=>{const q=Math.sin(i*91.139+11.31)*47585.17;return q-Math.floor(q)}
export const isletSoilY=(x:number,z:number)=>shore.water+islandSurfaceOffset(x,z)
const thumb=(a:number,r:number):[number,number]=>[islet.x+r*Math.cos(a),islet.z+r*Math.sin(a)]
function soilY(a:number,r:number){
  const [x,z]=thumb(a,r);return isletSoilY(x,z)
}
const beachWidth=(a:number)=>.20+.10*(1+Math.sin(a*3.0+.61))+.045*Math.cos(a*7-.3)
const runway=(x:number,z:number)=>Math.exp(-(((x-islet.x-1.42)/.82)**2+((z-islet.z-1.50)/.95)**2))
const humus=(x:number,z:number)=>T.MathUtils.clamp(.53+.25*Math.sin(x*1.11+z*.62)+.25*Math.cos(z*1.37-x*.72),0,1)
function ground(){
  const p:number[]=[],col:number[]=[],uv:number[]=[],core:number[]=[],rim:number[]=[]
  const turf=new T.Color('#a2a473'),sage=new T.Color('#818d60'),earth=new T.Color('#a09270')
  const wet=new T.Color('#8e8975'), shingle=new T.Color('#c0b29a'), sand=new T.Color('#a9a087'), c=new T.Color()
  const outer=23,steps=Math.max(128,island.length)
  for(let j=0;j<=outer;j++){
    for(let i=0;i<steps;i++){
      const a=i*TAU/steps,edge=islandRadialRadius(a),w=beachWidth(a)
      const r=j<=19?(edge-w)*(j/19):edge-w+(j-19)*(w+.19)/4
      const [x,z]=thumb(a,r),y=soilY(a,r)
      p.push(x,y,z);uv.push(x,-z)
      c.copy(turf).lerp(sage,.17+.60*humus(x,z)).lerp(earth,runway(x,z)*.85)
      const bank=smooth(r,edge-w*1.12,edge-w*.32)
      c.lerp(sand,bank).lerp(shingle,bank*(.24+.50*n(i+7*j))).lerp(wet,.79*smooth(r,edge-.02,edge+.17))
      c.multiplyScalar(.94+.09*n(i*32.33+j));col.push(c.r,c.g,c.b)
      if(j>0){const a0=(j-1)*steps+i,a1=(j-1)*steps+(i+1)%steps,b0=a0+steps,b1=a1+steps
        const idx=j<=19?core:rim;idx.push(a0,b1,b0);if(j>1)idx.push(a0,a1,b1)}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex([...core,...rim]);geo.computeVertexNormals();const shoreGeo=geo.clone();geo.setIndex(core);shoreGeo.setIndex(rim);return {core:geo,rim:shoreGeo}
}
const terrain=ground()
type Pack={p:number[],c:number[],flex:number[]}
const pack=():Pack=>({p:[],c:[],flex:[]})
const vert=(s:Pack,p:T.Vector3,c:T.Color,flex:number)=>{s.p.push(p.x,p.y,p.z);s.c.push(c.r,c.g,c.b);s.flex.push(flex)}
const face=(s:Pack,a:T.Vector3,b:T.Vector3,c:T.Vector3,col:T.Color,f=0)=>{vert(s,a,col,f);vert(s,b,col,f);vert(s,c,col,f)}
function mesh(of:Pack){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(of.p,3));g.setAttribute('color',new T.Float32BufferAttribute(of.c,3))
 g.setAttribute('lakeFlex',new T.Float32BufferAttribute(of.flex,1));g.computeVertexNormals();g.computeBoundingSphere();return g
}
function branch(p:Pack,a:T.Vector3,b:T.Vector3,r0:number,r1:number,c:T.Color){
 const tangent=b.clone().sub(a).normalize(),u=new T.Vector3(0,0,1).cross(tangent).normalize(),v=tangent.clone().cross(u);const sides=r0>.032?7:5
 for(let i=0;i<sides;i++){
   const th=i*TAU/sides,ph=(i+1)*TAU/sides
   const q=u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v,Math.sin(th))
   const e=u.clone().multiplyScalar(Math.cos(ph)).addScaledVector(v,Math.sin(ph))
   const l=a.clone().addScaledVector(q,r0),ll=a.clone().addScaledVector(e,r0),h=b.clone().addScaledVector(q,r1),hh=b.clone().addScaledVector(e,r1)
   face(p,l,ll,h,c);face(p,ll,hh,h,c)
 }
}
// Folded, pointed real leaves: the midrib arches and one side turns slightly
// towards the sky. Do not hide a closed ellipsoid under these sprays.
function leaf(s:Pack,base:T.Vector3,angle:number,tilt:number,len:number,width:number,c:T.Color,flex:number){
 const dir=new T.Vector3(Math.cos(angle)*Math.cos(tilt),Math.sin(tilt),Math.sin(angle)*Math.cos(tilt))
 const cross=new T.Vector3(-Math.sin(angle),.14*Math.cos(angle*2),Math.cos(angle)).multiplyScalar(width)
 const mid=base.clone().addScaledVector(dir,len*.53),crest=mid.clone();crest.y+=width*.32
 const l=mid.clone().add(cross),r=mid.clone().sub(cross),tip=base.clone().addScaledVector(dir,len)
 face(s,base,l,crest,c,flex);face(s,l,tip,crest,c,flex)
 const shade=c.clone().multiplyScalar(.82)
 face(s,base,crest,r,shade,flex);face(s,crest,tip,r,shade,flex)
}
function garden(){
 const leaves=pack(),stems=pack(),under=pack()
 const palettes=[['#70865d','#77936b','#587957','#819566','#637f57'],['#7e8756','#9c9f6a','#6a8057','#86945d','#748b61']]
 const colors=palettes.map(p=>p.map(c=>new T.Color(c))),wood=new T.Color('#796b58'),young=new T.Color('#8a8065')
 // Tallest evergreen is on the inland (west) half; a long low coppice
 // continues behind it, not three identically spaced clipped heads.
 const shrubs=[
   [-1.10,-.65,2.20,1.20,.90,0,43],[-.60,-2.75,1.10,.89,.79,0,15],
   [-1.18,1.12,.57,.94,.69,1,21],[.05,.53,.68,.85,1.14,0,59],
   [.43,-1.30,.46,.92,.69,1,9],[-.10,-3.96,.38,.63,.80,1,63],
 ]
 for(const [dx,dz,h,sx,sz,pal,seed] of shrubs){
   const x=islet.x+dx,z=islet.z+dz,base=new T.Vector3(x,isletSoilY(x,z)-.025,z)
   const arms=h>1?11:8
   for(let j=0;j<arms;j++){
     const a=j*2.39996+seed,q=n(seed+j),spread=(.30+.48*q),top=(.65+.30*n(seed*.67+j))*h
     const u=new T.Vector3(Math.cos(a)*sx,0,Math.sin(a)*sz),vv=new T.Vector3(-Math.sin(a)*sx,0,Math.cos(a)*sz)
     const foot=base.clone().addScaledVector(u,.035+.065*n(j+seed))
     const knee=foot.clone().addScaledVector(u,spread*.27);knee.y+=h*(.29+.10*n(seed+j*6))
     const fork=knee.clone().addScaledVector(u,spread*.47).addScaledVector(vv,.10*Math.cos(a));fork.y=base.y+top*.72
     branch(stems,foot,knee,.021*h+.009,.016*h,wood);branch(stems,knee,fork,.017*h,.008*h,wood)
     for(let k=0;k<4;k++){
       const id=seed+j*33+k*7.7,skew=(k-1.5)*.20+.075*n(id)
       const b=fork.clone().addScaledVector(u,.19+.27*n(id+7)).addScaledVector(vv,skew);b.y=base.y+top*(.87+.12*n(id+5))
       branch(stems,fork,b,.012*h,.0044*h,young)
       for(let l=0;l<4;l++){
         const s=id+l*41, az=a+(l-1.5)*.64+.31*n(s+12),ly=.12+.18*n(s+9)
         const tip=b.clone().add(new T.Vector3(Math.cos(az)*sx*(.19+.19*n(s+1)),ly*h,Math.sin(az)*sz*(.19+.19*n(s+1))))
         branch(stems,b,tip,.0045*h+.001,.0015*h,young)
         for(let m=0;m<11;m++){
           const w=s+m*.8,ff=(m+.45)/11,leafBase=b.clone().lerp(tip,ff)
           const scale=h<.75?.69:1,shade=colors[pal][Math.min(4,Math.floor(n(w+1)*5))]
           leaf(leaves,leafBase,az+(m%2?1:-1)*(.53+.64*n(w+3)),.07+.85*n(w+8)-ff*.38,
             (.11+.075*n(w+2))*scale,(.027+.020*n(w+7))*scale,shade,.33+.57*ff)
         }
       }
     }
   }
 }
 // Native low spreading cover follows the surveyed surface. Expose the root
 // flare and areas of warm silty soil, and let a few grass tips overlap pebbles.
 for(let i=0;i<6300;i++){
   const a=n(i+.39)*TAU, radius=islandRadialRadius(a)*Math.sqrt(n(i*2.07+19))
   const [x,z]=thumb(a,radius),inside=islandSignedDistance(x,z)
   if(inside<.15+.12*n(i+1) || n(i+78)<.82*runway(x,z))continue
   const density=.14+.82*humus(x,z)**1.6
   if(n(i+4)>density)continue
   const moss=n(i+7)>.63, y=isletSoilY(x,z)-.008
   const color=new T.Color(moss?['#74845a','#859566','#738766'][i%3]:['#9c9e69','#909664','#81915c','#a9a573'][i%4])
   for(let j=0;j<3;j++){
      const v=n(i*.66+j*22)*TAU
      if(moss)leaf(under,new T.Vector3(x,y+.014,z),v,.17+.34*n(i+j),.047+.041*n(i*2+j),.012+.008*n(i+j),color,.36)
      else {
        const dx=.013*Math.cos(v),dz=.013*Math.sin(v),h=.032+.047*n(i+j)
        vert(under,new T.Vector3(x-dx,y,z-dz),color,0);vert(under,new T.Vector3(x+dx,y,z+dz),color,0)
        vert(under,new T.Vector3(x+.023*Math.sin(v),y+h,z+.023*Math.cos(v)),color,.74)
      }
   }
 }
 // Prostrate, contiguous drifts fill the inland shoulder in the reference.
 // Each patch has a soft broken boundary; do not plant a uniform lawn of dots.
 const driftColors=['#83946c','#829265','#728566','#96a279','#788d6a'].map(c=>new T.Color(c))
 for(const [cx,cz,rx,rz,height,key] of [[-.83,1.45,1.08,1.30,.26,41],[.47,-.16,1.02,1.55,.23,19],[-.67,-2.55,1.10,1.45,.28,31],[.63,-2.12,.83,1.03,.17,77]]){
   for(let i=0;i<320;i++){
     const a=n(i+key*.4)*TAU,f=Math.sqrt(n(i*1.17+key));if(f>.80+.15*Math.sin(a*4+key)+.10*n(i+9))continue
     const x=islet.x+cx+rx*Math.cos(a)*f,z=islet.z+cz+rz*Math.sin(a)*f
     if(islandSignedDistance(x,z)<.36||runway(x,z)>.53)continue
     const y=isletSoilY(x,z),rise=height*(.15+.74*(1-f**2))*(.65+.47*n(i+key+22))
     for(let j=0;j<8;j++){
       const ang=j*2.39996+i+key,len=.07+.04*n(i+j+key),r=.075+.085*n(i*2-j+key)
       const base=new T.Vector3(x+r*Math.cos(ang),y+.022+rise*(.35+.54*n(i+j)),z+r*Math.sin(ang))
       leaf(under,base,ang,.21+.62*n(i+j+44),len,.017+.009*n(i+2*j+6),driftColors[(i+j)%5],.33)
     }
   }
 }

 return {foliage:mesh(leaves),stems:mesh(stems),under:mesh(under)}
}
const plants=garden()
function shingle(){
 const p=pack(),g=new T.IcosahedronGeometry(1,1),small=new T.IcosahedronGeometry(1,0)
 const palette=['#b2a999','#bcb3a0','#988f80','#8e8e7c','#c2b8a0','#a7a99a'].map(v=>new T.Color(v))
 const stone=(x:number,z:number,y:number,rx:number,ry:number,rz:number,key:number,tone:T.Color)=>{
   const a=n(key+2.5)*TAU,sc=Math.cos(a),sn=Math.sin(a),points=(rx>.19?g:small).attributes.position
   for(let i=0;i<points.count;i++){
     const u=points.getX(i),v=points.getY(i),w=points.getZ(i),noise=.12*Math.sin(u*4.3+w*3.9+key)*Math.cos(v*2.7-key)
     const xx=(u*(1+noise)+.10*v)*rx,zz=w*(1+noise)*rz
     const col=tone.clone().multiplyScalar(.89+.11*v+.12*noise)
     vert(p,new T.Vector3(x+xx*sc-zz*sn,y+v*(1+noise)*ry,z+xx*sn+zz*sc),col,0)
   }
 }
 // Tidal bars, not clockwork stones; concentrate washed gravel in arcs and
 // leave uninterrupted fine silt and open water in the intervening coves.
 for(let i=0;i<960;i++){
   const a=n(i+.18)*TAU, edge=islandRadialRadius(a),w=beachWidth(a)
   const patch=.51+.29*Math.sin(3*a+.79)+.17*Math.sin(7*a-.42)
   if(n(i+8)>.10+.78*patch)continue
   const r=edge-w*.87+(w+.16)*n(i+81),[x,z]=thumb(a,r),size=.031+.044*n(i+14)**1.8
   stone(x,z,soilY(a,r)+.001,size*(1+.37*n(i+34)),size*.51,size*.82,i,palette[i%6])
 }
 // A handful of weathered medium cobbles, isolated or in pairs and buried
 // about halfway; leave the whitewashed tree root unobstructed.
 for(const [a,inset,size,key] of [[.31,.18,.19,4],[.38,.12,.09,2],[1.74,.40,.22,1],[1.90,.14,.095,3],[3.51,.14,.15,3],[4.61,-.04,.12,0],[5.63,.20,.18,2]]){
   const r=islandRadialRadius(a)-inset,[x,z]=thumb(a,r)
   stone(x,z,soilY(a,r)-.025,size*1.24,size*.69,size,key,new T.Color(['#928b78','#8c857a','#a49884','#949384','#737669'][key]))
 }
 // One low, grey fractured fieldstone off the root axis rather than a
 // conspicuous polished black sphere centred over the foot of the trunk.
 const sx=islet.x+.47,sz=islet.z+2.53
 stone(sx,sz,isletSoilY(sx,sz)-.065,.43,.29,.34,12,new T.Color('#968a78'))
 g.dispose();small.dispose();return mesh(p)
}
const gravel=shingle()
export function LakeIsletGarden(){
 const turfMaps=getPbrTextureSet('grass_worn',.73,.73),beachMaps=getPbrTextureSet('pebble_ground',1.42,1.42)
 return <>
    <mesh name="Ruqin islet: soil and sloping shingle" geometry={terrain.core} receiveShadow>
      <meshStandardMaterial vertexColors map={turfMaps.map} normalMap={turfMaps.normalMap} roughnessMap={turfMaps.roughnessMap} side={T.DoubleSide} roughness={.98} onBeforeCompile={turfLight} customProgramCacheKey={()=>"ruqin-islet-soil-v4"}/>
    </mesh>
    <mesh name="Ruqin islet: damp gravel shelf" geometry={terrain.rim} receiveShadow><meshStandardMaterial vertexColors map={beachMaps.map} normalMap={beachMaps.normalMap} roughnessMap={beachMaps.roughnessMap} side={T.DoubleSide} roughness={.91} onBeforeCompile={sandLight} customProgramCacheKey={()=>"ruqin-islet-wet-sand-v4"}/></mesh>
    <mesh name="Ruqin islet: gravel drifts" geometry={gravel} receiveShadow><meshStandardMaterial vertexColors roughness={.89} onBeforeCompile={isletRockLight} customProgramCacheKey={()=>"ruqin-local-fieldstone-v3"} /></mesh>
    <mesh name="Ruqin islet: coppice wood" geometry={plants.stems} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.97} onBeforeCompile={woodLight} customProgramCacheKey={()=>"ruqin-islet-coppice-v3"}/></mesh>
    <mesh name="Ruqin islet: evergreen sprays" geometry={plants.foliage} castShadow receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.86} onBeforeCompile={leavesLight} customProgramCacheKey={()=> 'ruqin-islet-leaves-v3'}/></mesh>
    <mesh name="Ruqin islet: sedges and creeping leaves" geometry={plants.under} receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={1} onBeforeCompile={leavesLight} customProgramCacheKey={()=> 'ruqin-islet-grass-v3'}/></mesh>
 </>
}
