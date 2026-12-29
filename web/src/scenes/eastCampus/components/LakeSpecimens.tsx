import { useLayoutEffect } from 'react'
import { registerSolids, type Solid } from '../../../service/walkCollision'
import * as T from 'three'
import { islet, islandSurfaceOffset, section } from '../../../config/lakePlan'
import { lakeGust,bloomWind,type Shader } from './lakeGust'
import { shoreGrade, shore } from '../../../config/axisLevels'

// The two open branch silhouettes and their reflected negative space are landmarks.
// Work in metres relative to each root; generate one coloured mesh per tree, not
// hundreds of cylinders. The two specimens deliberately have different skeletons.
type Knot = [number, number, number, number] // lengthwise, up, sideways, radius
const bark = new T.Color('#726352'), grey = new T.Color('#9a8873'), lime = new T.Color('#ede3c7')
const lerp = T.MathUtils.lerp
const rand=(v:number)=>{const n=Math.sin(v*91.143+3.62)*43454.11;return n-Math.floor(n)}
const kpt=(p:T.Vector3,r:number):Knot=>[p.x,p.y,p.z,r]
class Specimen {
  positions:number[]=[];colors:number[]=[];indices:number[]=[];rind:number[]=[];flex:number[]=[]
  buds:{pt:T.Vector3; key:number}[]=[]
  solids:Solid[]=[]
  constructor(readonly seed:number,readonly sign:number){}
  limb(nodes:Knot[],painted=false){
    const pts=nodes.map(([x,y,z])=>new T.Vector3(x*this.sign,y,z))
    const c=new T.CatmullRomCurve3(pts,false,'centripetal')
    const base=nodes[0][3],nr=base>.12?20:base>.055?14:base>.016?8:5
    const count=(nodes.length-1)*(painted?12:base>.05?6:3),first=this.positions.length/3
    const frames=c.computeFrenetFrames(count,false)
    const col=new T.Color(), distances=[0]
    let prev:{pt:T.Vector3,r:number}|undefined
    for(let i=1;i<pts.length;i++) distances.push(distances[i-1]+pts[i].distanceTo(pts[i-1]))
    const total=distances[distances.length-1], lseed=rand(base*391+nodes[0][0])*10
    for(let j=0;j<=count;j++){
      const t=j/count,centre=c.getPointAt(t),run=t*total
      const hi=Math.max(1,distances.findIndex(d=>d>=run)),lo=hi-1
      let r=lerp(nodes[lo][3],nodes[hi][3],T.MathUtils.clamp((run-distances[lo])/(distances[hi]-distances[lo]),0,1))
      const thick=T.MathUtils.smoothstep(base,.018,.10)
      // Eccentric growth, collar swellings, shoulder hollows and grain spirals
      // interrupt the otherwise unnaturally smooth cylinder silhouette.
      const collar=.21*Math.exp(-Math.pow((t-.15)/.052,2))+.18*Math.exp(-Math.pow((t-.52)/.042,2))
      const wa=.13*Math.sin(9.8*t+lseed)+.075*Math.sin(17.2*t+2.1)
      r*=.91*(1+thick*(wa+collar))
      const phase=run*1.58+lseed, curl=Math.sin(t*Math.PI)*thick
      centre.addScaledVector(frames.normals[j],r*curl*.32*Math.sin(phase))
      centre.addScaledVector(frames.binormals[j],r*curl*.32*Math.cos(phase*1.44))
      // Use the actual thick painted trunk curve only. Fine flexible twigs
      // and petals are not solid obstacles. Segment height is real, permitting
      // passage below higher branches while preventing trunk/root penetration.
      if(painted&&prev){
        const p=prev.pt,tp=centre,rr=Math.max(prev.r,r),len=Math.hypot(tp.x-p.x,tp.z-p.z)
        const bottom=Math.min(p.y-prev.r,tp.y-r),top=Math.max(p.y+prev.r,tp.y+r)
        this.solids.push({area:[(p.x+tp.x)/2,(p.z+tp.z)/2,len+2*rr,2*rr,Math.atan2(p.z-tp.z,tp.x-p.x)],base:bottom,height:top-bottom})
      }
      if(painted)prev={pt:centre.clone(),r}
      for(let k=0;k<nr;k++){
        const a=k/nr*Math.PI*2
        const grain=.54*Math.sin(3*a-phase)+.31*Math.sin(5*a+phase*.63)+.21*Math.cos(2*a+phase*.36)
        const r0=r*(1+thick*.205*grain),along=frames.normals[j],across=frames.binormals[j]
        const pt=centre.clone().addScaledVector(along,Math.cos(a)*r0).addScaledVector(across,Math.sin(a)*r0*(1-.17*thick))
        this.positions.push(pt.x,pt.y,pt.z)
        const rag=.16*Math.sin(3*a+.84)+.09*Math.sin(a*5.3-.3)+.038*Math.cos(a*7.7)
        const paint=painted?1-T.MathUtils.smoothstep(run+rag,1.30,1.60):0
        const makeup=T.MathUtils.clamp(.36+.27*grain+.10*Math.sin(phase*1.12+4*a),0,1)
        col.copy(bark).lerp(grey,makeup).lerp(lime,paint*.83)
        if(base<.016) col.lerp(new T.Color('#925e53'),.38)
        this.colors.push(col.r,col.g,col.b)
        this.rind.push(Math.cos(a)*r0,Math.sin(a)*r0,run+3.4*lseed,paint)
        // Continuous spatial flex avoids cracks at junctions between different limbs.
        this.flex.push(T.MathUtils.smoothstep(Math.abs(pt.x)*.48+pt.y*.9,2.20,5.15))
        if(j<count){const i=first+j*nr+k,n=first+j*nr+(k+1)%nr;this.indices.push(i,n,i+nr,n,n+nr,i+nr)}
      }
    }
  }
  fan(nodes:Knot[],seed:number){
    this.limb(nodes)
    const curve=new T.CatmullRomCurve3(nodes.map(([x,y,z])=>new T.Vector3(x,y,z)))
    // A plum is not a flat fork. Alternate long renewal shoots, upright flower
    // spurs and short crooked laterals around the old wood's full circumference.
    for(let j=0;j<10;j++) {
      const t=.105+j*.085+rand(j+seed)*.029,src=curve.getPoint(t),d=curve.getTangent(t)
      const a=(j*2.399+seed),l=(.45+rand(j*2.4+seed)*.78)*(1-.38*t)
      const v=new T.Vector3(d.x*.43+Math.cos(a)*.61,.39+d.y*.32+rand(j-seed)*.37,d.z*.41+Math.sin(a)*.78).normalize()
      const hook=new T.Vector3(-Math.sin(a)*.18,.05,Math.cos(a)*.20)
      const mid=src.clone().addScaledVector(v,l*.33).addScaledVector(hook,-.53)
      const crook=src.clone().addScaledVector(v,l*.68).addScaledVector(hook,.47)
      const end=src.clone().addScaledVector(v,l).addScaledVector(hook,.24);end.y+=.14*l
      const r=(.028-.009*t)*(.88+rand(j*13+seed)*.22)
      this.limb([kpt(src,r*1.2),kpt(mid,r*.76),kpt(crook,r*.46),kpt(end,.003)])
      const stem=new T.CatmullRomCurve3([src,mid,crook,end])
      for(let m=0;m<3;m++){
        const from=stem.getPoint(.30+.22*m+rand(j+m+seed)*.09)
        const dv=v.clone().multiplyScalar(.24+.19*rand(j*3+m-seed)).addScaledVector(hook,(m%2?-1:1)*1.52)
        dv.y+=.06+.13*rand(m*6+j)
        const b=from.clone().addScaledVector(dv,.52); b.x-=.065*Math.cos(a+m)
        const e=from.clone().add(dv);e.z+=.065*Math.sin(j-m+seed)
        this.limb([kpt(from,.0104),kpt(b,.0068),kpt(e,.0018)])
        for(let k=0;k<2;k++){
          const pt=from.clone().lerp(b,.37+.48*k)
          pt.x*=this.sign;this.buds.push({pt,key:seed*37+j*8.4+m*2.2+k*.61})
        }
      }
    }
  }
  finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('rind',new T.Float32BufferAttribute(this.rind,4))
    g.setAttribute('lakeFlex',new T.Float32BufferAttribute(this.flex,1))
    g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();return {wood:g,buds:this.buds,solids:this.solids}
  }
}
function trees() {
  const bank=new Specimen(2,-1)
  bank.limb([[0,-.15,0,.295],[.18,.33,.04,.235],[.53,.72,.08,.193],[1.19,1.05,.16,.167],[2.35,.99,.36,.157],[3.50,1.08,.50,.142],[4.70,1.55,.34,.115],[5.53,1.88,.06,.073],[6.46,2.03,-.12,.032],[7.06,2.42,-.11,.007]],true)
  bank.fan([[2.23,.99,.34,.118],[2.60,1.27,.45,.095],[3.05,1.94,.74,.076],[3.80,2.39,.89,.059],[4.25,3.14,.75,.043],[4.36,3.75,.94,.025],[4.65,4.11,1.15,.005]],1)
  bank.fan([[3.49,1.08,.5,.096],[3.91,1.04,.12,.084],[4.67,1.13,-.40,.065],[5.44,1.08,-.89,.045],[6.26,1.31,-1.55,.024],[7.07,1.38,-1.82,.005]],3.6)
  bank.fan([[4.65,1.54,.34,.089],[5.03,2.08,.60,.068],[5.89,2.60,.68,.048],[6.43,2.87,1.1,.032],[6.92,3.6,1.16,.006]],5.2)
  bank.fan([[3.80,2.39,.89,.05],[3.95,2.71,1.30,.039],[4.05,3.12,1.62,.028],[4.24,3.64,2.22,.005]],.1)
  bank.fan([[5.53,1.88,.06,.057],[5.84,2.44,-.20,.043],[6.25,2.82,-.13,.034],[6.84,3.07,-.39,.007]],7)
  bank.fan([[2.96,1.88,.71,.053],[2.93,2.36,.86,.044],[2.75,2.78,1.19,.030],[2.82,3.48,1.47,.006]],.5)
  bank.fan([[1.23,1.04,.17,.092],[1.53,1.24,-.08,.072],[1.61,1.72,-.29,.053],[1.94,1.88,-.68,.043],[2.14,2.42,-.75,.027],[2.0,2.81,-1.04,.006]],13.5)
  bank.fan([[4.68,1.53,.34,.07],[4.9,1.32,.96,.046],[5.53,1.53,1.23,.033],[5.85,1.27,1.68,.023],[6.49,1.49,2.0,.005]],11)
  const island=new Specimen(4,1)
  island.limb([[0,-.12,0,.218],[.015,.37,0,.18],[.19,.84,-.06,.155],[.39,1.23,-.10,.13],[.85,1.08,-.05,.134],[1.54,.94,.02,.113],[2.24,1.11,.12,.095],[2.9,1.71,.18,.068],[3.6,1.95,.31,.036],[4.32,2.42,.44,.006]],true)
  island.fan([[1.49,.94,.02,.083],[1.92,1.22,-.14,.067],[2.25,1.92,-.22,.054],[2.99,2.34,-.51,.034],[3.40,3.01,-.65,.021],[4,3.36,-.62,.003]],6.2)
  island.fan([[2.24,1.11,.12,.067],[2.89,1.25,.65,.054],[3.43,1.41,.95,.033],[3.85,1.88,1.33,.025],[4.42,2.14,1.55,.004]],9.1)
  island.fan([[2.89,1.70,.18,.06],[3.13,2.21,.18,.051],[3.37,2.61,.44,.033],[3.27,3.04,.54,.02],[3.56,3.73,.60,.005]],8.1)
  island.fan([[2.25,1.92,-.22,.041],[2.20,2.31,-.50,.032],[2.25,2.80,-.82,.016],[2.37,3.38,-1.0,.003]],2.2)
  island.fan([[.54,1.16,-.07,.053],[.69,1.42,.21,.042],[.58,1.78,.54,.03],[.89,2.04,.73,.018],[.82,2.32,.99,.004]],3.7)
  // Lateral roots flare into the soil, leaving the foot of the specimen
  // visible between patches of ground cover instead of hiding it behind a rock.
  const ix=islet.x+1.48,iz=islet.z+1.62, h0=islandSurfaceOffset(ix,iz)
  for(const [ang,len,thick] of [[.4,.54,.095],[2.7,.46,.071],[4.6,.62,.084],[5.65,.31,.060]]) {
    const x=len*Math.cos(ang),z=len*Math.sin(ang)
    const h=(f:number)=>islandSurfaceOffset(ix+x*f,iz+z*f)-h0
    island.limb([[.05,.09,0,thick],[x*.32,h(.32)+.028,z*.32,thick*.74],[x*.70,h(.70)+.006,z*.70,thick*.4],[x,h(1)-.037,z,.009]])
  }
  return [island.finish(),bank.finish()]
}
function barkShader(s:Shader) {
  lakeGust(s,'wood')
  s.vertexShader='attribute vec4 rind; varying vec4 vRind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRind=rind;')
  s.fragmentShader='varying vec4 vRind;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      // Cylindrical coordinates transported independently down each branch. Vary
      // the split spacing and bend it around knots. Avoid subpixel bark shimmer.
      vec2 crossP=vRind.xy;float lenP=vRind.z;
      float w=5.*sin(lenP*1.3+crossP.y*5.)+1.9*sin(lenP*3.6-crossP.x*8.);
      float angle=atan(crossP.y,crossP.x+.00001);
      float groove=sin(angle*16.+w*.57+1.9*sin(7.*angle-lenP*.67));
      float fine=sin(angle*42.+w+2.7*sin(12.*angle+lenP*.91));
      float lodBark=1.-smoothstep(.012,.12,max(fwidth(crossP.x),fwidth(crossP.y)));
      float ridges=(smoothstep(.38,.83,groove)*.22+.10*smoothstep(.67,.92,fine))*lodBark;
      float islands=sin(lenP*4.6+crossP.x*23.)*.45+sin(7.*angle-lenP*2.)*.29+sin(lenP*11.9+crossP.y*69.)*.22;
      float lichen=smoothstep(.52,.79,islands)*(1.-vRind.w)*lodBark;
      diffuseColor.rgb*=1.-ridges*(1.-.45*vRind.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.23),lichen*.42);
      float scratch=smoothstep(.71,.91,sin(8.*angle+3.*sin(lenP*7.3)+crossP.y*79.));
      diffuseColor.rgb*=1.-vRind.w*scratch*lodBark*.22;
    `)
    .replace('#include <opaque_fragment>',`
      float daylight=length(ambientLightColor)*.6;
      #if NUM_DIR_LIGHTS > 0
        daylight+=length(directionalLights[0].color)*.40;
      #endif
      outgoingLight+=diffuseColor.rgb*.28*clamp(daylight,0.,1.);
      #include <opaque_fragment>`)
}
type BudList=ReturnType<Specimen['finish']>['buds']
function plumFlowers(list:BudList){
  const xyz:number[]=[],colors:number[]=[]
  const pale=new T.Color('#f4d3ce'),rose=new T.Color('#be8783'),cup=new T.Color('#8e5559'),pollen=new T.Color('#dfb06d')
  const month=new Date().getMonth()
  // Dormant spurs remain woody outside the local winter/early spring display.
  if(month>2&&month<11) return null
  const early=month===11||month===2
  const tri=(a:T.Vector3,b:T.Vector3,c:T.Vector3,col:T.Color)=>{for(const v of [a,b,c]){xyz.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b)}}
  for(const {pt,key} of list) {
    const seed=rand(key)
    if(seed>(early?.43:.63)) continue
    const opened=rand(key+21) < (early?.23:.52)
    const normal=new T.Vector3(Math.cos(key),.2+rand(key+11)*.7,Math.sin(key)).normalize()
    const axis=normal.clone().cross(new T.Vector3(0,1,0)).normalize(),up=normal.clone().cross(axis)
    const point=(a:number,r:number,l:number)=>pt.clone().addScaledVector(axis,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r).addScaledVector(normal,l)
    const radius=opened?.027+.012*seed:.011+.006*seed
    const center=point(0,0,.009)
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5+key,b=point(a-.36,radius*.65,.012),c=point(a+.36,radius*.65,.012)
      const tip=point(a,opened?radius:radius*.25,opened?.017:.025)
      tri(center,b,tip,opened?pale:rose);tri(center,tip,c,opened?pale:cup)
      if(opened) tri(center,point(a-.28,radius*.22,.017),point(a+.33,radius*.22,.017),pollen)
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
}
const [islandTree,eastTree]=trees()
const islandFlowers=plumFlowers(islandTree.buds),eastFlowers=plumFlowers(eastTree.buds)
const eastZ=-22.8,eastX=section(eastZ,2)+1.40
const islandX=islet.x+1.48,islandZ=islet.z+1.62
const translateSolids=(parts:Solid[],x:number,y:number,z:number):Solid[]=>parts.map(({area,base,height})=>({
  area:[area[0]+x,area[1]+z,area[2],area[3],area[4]],base:base+y,height,
}))
export const lakeSpecimenSolids=[
  ...translateSolids(islandTree.solids,islandX,shore.water+islandSurfaceOffset(islandX,islandZ),islandZ),
  ...translateSolids(eastTree.solids,eastX,shoreGrade(eastX,eastZ),eastZ),
]
export function LakeSpecimens({islandY}:{islandY:(x:number,z:number)=>number}){
  useLayoutEffect(()=>registerSolids(lakeSpecimenSolids),[])
  return <>{[[islandX,islandY(islandX,islandZ),islandZ],[eastX,shoreGrade(eastX,eastZ),eastZ]].map((p,i)=>
    <group key={i} position={p as [number,number,number]}>
      <mesh name={'Ruqin specimen: '+(i?'east bank':'island')} geometry={i?eastTree.wood:islandTree.wood} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={.97} onBeforeCompile={barkShader} customProgramCacheKey={()=>'ruqin-prunus-bark-v2'} />
      </mesh>
      {(i?eastFlowers:islandFlowers)&&<mesh name="Ruqin plum: buds and petals" geometry={(i?eastFlowers:islandFlowers)!}>
        <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.91} onBeforeCompile={bloomWind} customProgramCacheKey={()=> 'ruqin-plum-petals-v1'} />
      </mesh>}
    </group>)}</>
}

