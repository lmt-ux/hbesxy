import * as T from 'three'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { registerCameraLod } from '../../../engine/performance/CameraLodManager'
import { northPavilion, northPavilionFloor, pavilionPoint, pavilionBedStart, pavilionFurniture, pavilionTrees } from '../../../config/northPavilionPlan'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { shoreGrade } from '../../../config/axisLevels'
import { metresPerUnit as M } from '../../../config/planScale'
import { lakeGust, meadowWind, type Shader } from './lakeGust'
import { isletRockLight } from './LakeIsletGarden'

// The photographed red-column lakeside shelter sits immediately south of
// the L-shaped north steps. This local garden intentionally leaves the new
// platform, shoreline, path contours, water elevation and island untouched.
const pavilionY=northPavilion.y
const wishing={...pavilionTrees.wishing,h:4.32,r:2.23,seed:17}
const roadsideTree={x:336.45,z:-74.37,h:5.7,r:2.17,seed:93}
const trimmed={x:323.51,z:-62.0,h:1.68,r:1.27,seed:61}
const willow={...pavilionTrees.willow,h:5.65,r:2.70,seed:37}
const TAU=2*Math.PI, smooth=T.MathUtils.smoothstep
const rand=(n:number)=>{const q=Math.sin(n*91.731+14.125)*41247.628;return q-Math.floor(q)}
const G=(x:number,z:number)=>shoreGrade(x,z)
type Pack={p:number[],c:number[],f:number[],i:number[]}
const pack=():Pack=>({p:[],c:[],f:[],i:[]})
const wood=pack(),foliage=pack(),willowLeaves=pack(),ribbons=pack(),cover=pack(),soil=pack()
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const bark=new T.Color('#6d5b48'),grain=new T.Color('#93816d'),lime=new T.Color('#e8e4d7')
type Root={x:number,z:number,h:number,r:number,seed:number}
const rootY=new Map<Root,number>()
const world=(root:Root,p:T.Vector3)=>{
  let y=rootY.get(root)
  if(y===undefined){y=G(root.x,root.z);rootY.set(root,y)}
  // Keep the willow centred. Trim only outer tips near the pavilion eaves.
  const dz=root===wishing&&p.z<-.9 ? -.9-.26*(1-Math.exp((p.z+.9)/.26)) : p.z
  return v(root.x+p.x/M,y+p.y,root.z+dz/M)
}
const vert=(p:Pack,w:T.Vector3,col:T.Color,flex:number)=>{p.p.push(w.x,w.y,w.z);p.c.push(col.r,col.g,col.b);p.f.push(flex)}
function face(p:Pack,a:T.Vector3,b:T.Vector3,c:T.Vector3,col:T.Color,flex=0){const i=p.p.length/3;vert(p,a,col,flex);vert(p,b,col,flex);vert(p,c,col,flex);p.i.push(i,i+1,i+2)}
const rootFace=(p:Pack,root:Root,a:T.Vector3,b:T.Vector3,c:T.Vector3,col:T.Color,flex=0)=>face(p,world(root,a),world(root,b),world(root,c),col,flex)
function geometry(p:Pack){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.p,3));g.setAttribute('color',new T.Float32BufferAttribute(p.c,3));g.setAttribute('lakeFlex',new T.Float32BufferAttribute(p.f,1));g.setIndex(p.i);g.computeVertexNormals();g.computeBoundingSphere();return g
}
type Node=[T.Vector3,number]
const nd=(p:T.Vector3,r:number):Node=>[p,r]
function limb(root:Root,nodes:Node[],paint=false,yellow=false,flex=0){
  const c=new T.CatmullRomCurve3(nodes.map(n=>n[0]),false,'centripetal')
  const sides=nodes[0][1]>.12?18:nodes[0][1]>.033?12:5
  const steps=(nodes.length-1)*(paint?16:nodes[0][1]>.05?6:3),frame=c.computeFrenetFrames(steps,false)
  const rings:T.Vector3[][]=[],colors:T.Color[][]=[]
  for(let j=0;j<=steps;j++){
    const t=j/steps,a=t*(nodes.length-1),i=Math.min(nodes.length-2,Math.floor(a)),radius=T.MathUtils.lerp(nodes[i][1],nodes[i+1][1],a-i)
    const centre=c.getPoint(t),ring:T.Vector3[]=[],pal:T.Color[]=[]
    for(let k=0;k<sides;k++){
      const ang=k*TAU/sides,rough=1+.087*Math.sin(3*ang+t*8+root.seed)+.052*Math.sin(5*ang-t*6.2)
      const point=centre.clone().addScaledVector(frame.normals[j],Math.cos(ang)*radius*rough).addScaledVector(frame.binormals[j],Math.sin(ang)*radius*rough)
      ring.push(point)
      const shade=bark.clone().lerp(grain,.29+.19*Math.sin(ang*3+t*12+root.seed))
      if(paint){
        const top=(yellow?1.18:1.02)+.037*Math.sin(ang*3.12+root.seed)+.022*Math.sin(ang*6-t*8.2)
        shade.lerp(lime,(1-smooth(point.y,top-.040,top+.035))*.96)
        if(yellow)shade.lerp(new T.Color('#d0b83d'),smooth(point.y,1.15,1.19)*(1-smooth(point.y,1.235,1.26))*.91)
      }
      shade.multiplyScalar(.91+.13*rand(root.seed+j*.77+k*4.12));pal.push(shade)
    }
    rings.push(ring);colors.push(pal)
  }
  for(let j=0;j<steps;j++)for(let k=0;k<sides;k++){
    const m=(k+1)%sides, a=rings[j][k], b=rings[j][m], c=rings[j+1][k], d=rings[j+1][m]
    const i=wood.p.length/3
    for(const [point,col] of [[a,colors[j][k]],[b,colors[j][m]],[c,colors[j+1][k]],[b,colors[j][m]],[d,colors[j+1][m]],[c,colors[j+1][k]]] as [T.Vector3,T.Color][])
      vert(wood,world(root,point),col,flex)
    wood.i.push(i,i+1,i+2,i+3,i+4,i+5)
  }
  return c
}
const evergreenPalette=['#516b37','#678343','#3c592f','#81905a','#4f7843','#71844b'].map(s=>new T.Color(s))
const willowPalette=['#7b9c44','#839f4e','#64933f','#8bad5b','#5c8234','#98ad57'].map(s=>new T.Color(s))
// Smoothly swept elliptical leaves: three curved sections across the
// perimeter, a slightly bent midrib, and material variation at either side.
function leaf(out:Pack,root:Root,p:T.Vector3,a:number,t:number,length:number,width:number,c:T.Color,flex:number){
  const dir=v(Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t))
  const cross=v(-Math.sin(a),.12*Math.sin(t*2),Math.cos(a)).normalize()
  const normal=dir.clone().cross(cross).normalize()
  if(normal.y<0)normal.negate()
  const start=out.p.length/3
  const put=(q:T.Vector3,color:T.Color)=>vert(out,world(root,q),color,flex)
  put(p,c)
  for(const [u,f] of [[.20,.62],[.49,1],[.78,.61]]){
    const mid=p.clone().addScaledVector(dir,length*u).addScaledVector(normal,length*.11*Math.sin(Math.PI*u))
    const l=mid.clone().addScaledVector(cross,width*f),r=mid.clone().addScaledVector(cross,-width*f)
    const rib=mid.clone().addScaledVector(normal,width*.25*f)
    put(l,c.clone().multiplyScalar(.94));put(rib,c);put(r,c.clone().multiplyScalar(.81))
  }
  put(p.clone().addScaledVector(dir,length),c.clone().multiplyScalar(.88))
  const i=start
  out.i.push(i,i+1,i+2,i,i+2,i+3)
  for(let j=0;j<2;j++){
    const a=i+1+j*3,b=a+3
    out.i.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2)
  }
  out.i.push(i+7,i+10,i+8,i+8,i+10,i+9)
}
function tie(root:Root,p:T.Vector3,seed:number){
  const len=.32+.27*rand(seed+4),w=.048+.012*rand(seed+2),a=rand(seed+7)*1.25
  const col=new T.Color(seed%2<1?'#e53826':'#c12026'),n=12
  for(let j=0;j<n;j++){
    const points=(t:number,side:number)=>p.clone().add(v(.035*Math.sin(7*t+seed)*t + side*Math.cos(a+t*.57)*w*.5,-len*t,.045*Math.cos(t*4+seed)*t+side*Math.sin(a+t*.57)*w*.5))
    const t=j/n,u=(j+1)/n, m=col.clone().multiplyScalar(.86+.14*Math.sin(t*5+seed))
    rootFace(ribbons,root,points(t,-1),points(t,1),points(u,-1),m,.2+.8*t)
    rootFace(ribbons,root,points(t,1),points(u,1),points(u,-1),m,.2+.8*u)
  }
}
// Sculptural evergreen form: low primary forks and a broad, subtly lobed
// crown. Leaves grow on dozens of distinct shoots; no opaque sphere proxies.
function evergreen(root:Root,paint:boolean,withRibbons=false,yellow=false){
  const {h,r,seed}=root,large=h>3
  const trunk=withRibbons ? limb(root,[
    nd(v(0,-.04,0),.143),nd(v(0,.55,0),.116),nd(v(0,1.07,0),.108),
    nd(v(.025,1.76,.018),.068),nd(v(-.035,2.61,.05),.04),nd(v(.02,3.78,0),.009)
  ],paint) : limb(root,[
    nd(v(0,-.04,0),large?.225:.070),nd(v(.035,h*.14,.012),large?.177:.054),
    nd(v(-.025,h*.265,.045),large?.139:.043),nd(v(.10,h*.49,.019),large?.085:.023),
    nd(v(.14,h*.72,.06),large?.038:.011),nd(v(.19,h*.91,.02),.008),
  ],paint,yellow)
  const count=large?8:7
  for(let i=0;i<count;i++){
    const key=seed+i*11.4,a=i*2.399963+seed,az=a+.22*rand(key),q=rand(key+2)
    const base=trunk.getPoint(withRibbons ? .39+.055*rand(key+8) : .20+.42*rand(key+8))
    const spread=r*(withRibbons ? .68+.22*q : .53+.32*q)
    const dy=h*(.73+.14*rand(key+6))
    const mid=v(Math.cos(a)*spread*.42,base.y+(dy-base.y)*.45,Math.sin(a)*spread*.45)
    const fork=v(Math.cos(az)*spread*.72,dy*.88,Math.sin(az)*spread*.69)
    const tip=v(Math.cos(az)*spread,dy,Math.sin(az)*spread)
    const thick=(withRibbons ? .055 : large?.077:.028)*(.68+.37*q)
    const elbow=base.clone().lerp(mid,.55).add(v(-.12*Math.sin(a),-.03,.12*Math.cos(a)))
    const main=limb(root,[nd(base,thick),nd(elbow,thick*.78),nd(mid,thick*.54),nd(fork,thick*.30),nd(tip,.005)],false,false,.13)
    if(withRibbons){
      const knot=main.getPoint(.48+.12*rand(key+41))
      tie(root,knot,key)
      if(i%2===0)tie(root,knot,key+3.4)
    }
    for(let j=0;j<5;j++){
      const s=key+j*5.19,start=main.getPoint(.38+j*.116),th=az+(j-2)*.45+.21*Math.sin(s)
      const dr=r*(.12+.10*rand(s+3)),lift=h*(.075+.075*rand(s+5))
      const branchTip=start.clone().add(v(Math.cos(th)*dr,lift,Math.sin(th)*dr))
      // Outer sprays taper back in near the clipped crown edge.
      const radial=Math.hypot(branchTip.x,branchTip.z),cap=r*(.94+.065*Math.sin(th*4+seed))
      if(radial>cap){branchTip.x*=cap/radial;branchTip.z*=cap/radial}
      branchTip.y=Math.min(h*(.92+.06*rand(s+12)),branchTip.y)
      const bmid=start.clone().lerp(branchTip,.53).add(v(-Math.sin(th)*.041,.025,Math.cos(th)*.053))
      const branch=limb(root,[nd(start,thick*.26),nd(bmid,thick*.14),nd(branchTip,.0035)],false,false,.28)
      for(let k=0;k<5;k++){
        const z=s+k*17.1,from=branch.getPoint(.18+k*.18),angle=th+(k-2)*.73+.40*(rand(z+12)-.5)
        const dl=(large?.27:.16)+(large?.24:.14)*rand(z+8)
        const shoot=from.clone().add(v(Math.cos(angle)*dl,.06+dl*.45*rand(z+2),Math.sin(angle)*dl))
        limb(root,[nd(from,.0045),nd(shoot,.0016)],false,false,.60)
        for(let m=0;m<12;m++){
          const n=z+m*1.31,t=(m+.2)/12,p=from.clone().lerp(shoot,t),tint=evergreenPalette[Math.floor(rand(n+6)*evergreenPalette.length)]
          const len=(large?.085:.058)+(large?.050:.033)*rand(n+3),wid=len*(.29+.09*rand(n+9))
          for(const sign of [-1,1])leaf(foliage,root,p,angle+sign*(.65+.53*rand(n+sign*2)),.12+.65*rand(n+sign*3)-.18*t,len,wid,tint,.45+.55*t)
        }
      }
      // A second, loose spray at selected branch forks produces deep crown volume.
      if(j%2===0){
        const top=branchTip.clone().add(v(.08*Math.cos(s),.10,.08*Math.sin(s)))
        for(let k=0;k<12;k++)leaf(foliage,root,top.clone().add(v(.11*Math.cos(k*2.399),.12*rand(s+k),.10*Math.sin(k*2.399))),s+k*2.399,.28+.53*rand(s+k),large?.115:.081,large?.031:.024,evergreenPalette[k%6],.82)
      }
    }
    // Fill the airy scaffolding with independent secondary crown sprays,
    // particularly beneath the rounded clipped tree. Every group has a
    // physical stem leading back to the principal arm.
    for(let j=0;j<(large?7:9);j++){
      const k=key+100+j*13.8,phase=az+(j-3.8)*.28+.22*rand(k),ring=.39+.51*rand(k+8)
      const lift=.59+.33*rand(k+2)
      const radial=r*ring*Math.sqrt(Math.max(.20,1-((lift-.72)/.31)**2))
      const crown=v(Math.cos(phase)*radial,h*lift,Math.sin(phase)*radial)
      const src=main.getPoint(.46+.36*rand(k+6)),bend=src.clone().lerp(crown,.47).add(v(.052*Math.sin(k),.08,-.052*Math.cos(k)))
      limb(root,[nd(src,large?.012:.008),nd(bend,large?.007:.004),nd(crown,.0026)],false,false,.38)
      for(let m=0;m<5;m++){
        const n=k+m*18.2,a0=phase+(m-2)*.85+.31*rand(n)
        const ext=(large?.24:.155)+rand(n+9)*(large?.21:.115)
        const tip=crown.clone().add(v(Math.cos(a0)*ext,.04+ext*(.35+.22*rand(n+3)),Math.sin(a0)*ext))
        const r0=Math.hypot(tip.x,tip.z),cap=r*(.89+.10*Math.sin(phase*4+seed))
        if(r0>cap){tip.x*=cap/r0;tip.z*=cap/r0}
        tip.y=Math.min(h*(.97+.02*rand(n)),tip.y)
        limb(root,[nd(crown,large?.004:.003),nd(tip,.001)],false,false,.73)
        for(let leafIndex=0;leafIndex<12;leafIndex++){
          const p=crown.clone().lerp(tip,(leafIndex+.2)/12),q=n+leafIndex*.4
          const len=(large?.081:.055)+(large?.058:.033)*rand(q+4)
          for(const side of [-1,1])leaf(foliage,root,p,a0+side*(.42+.79*rand(q+side)),.12+.71*rand(q-side)-.2*(leafIndex/12),len,len*(.29+.12*rand(q)),evergreenPalette[Math.floor(rand(q+11)*6)],.73+.19*rand(q+2))
        }
      }
    }
  }
  // Flared spreading roots stay tied to the actual terrain, visible beneath the
  // small crown and the large tree's white-painted root collar.
  for(let i=0;i<5;i++){
    const a=seed+i*TAU/5,l=(large?.29:.16)+rand(seed+i)*.16
    const x=root.x+l*Math.cos(a)/M,z=root.z+l*Math.sin(a)/M
    const end=v(l*Math.cos(a),G(x,z)-G(root.x,root.z)-.015,l*Math.sin(a))
    limb(root,[nd(v(0,.055,0),large?.077:.044),nd(end.clone().multiplyScalar(.50).add(v(0,.035,0)),large?.039:.023),nd(end,.004)],paint)
  }
}
evergreen(wishing,true,true);evergreen(roadsideTree,true,false,true);evergreen(trimmed,false)

// Weeping willow with arching scaffolds and long independent hanging green
// strand tips. The silhouette matches the curtain of leaves in the walk clip.
function weeping(root:Root){
  const {h,r,seed}=root
  const trunk=limb(root,[
    nd(v(0,-.045,0),.235),nd(v(0,.48,0),.198),nd(v(0,1.18,0),.17),
    nd(v(.01,1.93,.01),.131),nd(v(-.025,2.8,.04),.102),
    nd(v(.035,3.9,-.025),.052),nd(v(0,5.1,.04),.016)
  ],true,true)
  for(let i=0;i<17;i++){
    const s=seed+i*8.4,a=i*TAU/17+.18*Math.sin(s),q=rand(s+4),start=trunk.getPoint(.43+.28*q),spread=r*(.59+.35*rand(s+5))
    const b0=v(Math.cos(a)*spread*.34,h*(.70+.05*q),Math.sin(a)*spread*.34)
    const b1=v(Math.cos(a)*spread*.72,h*(.85+.07*rand(s)),Math.sin(a)*spread*.72)
    const end=v(Math.cos(a)*spread,h*(.72+.07*q),Math.sin(a)*spread)
    const main=limb(root,[nd(start,.074),nd(b0,.053),nd(b1,.026),nd(end,.006)],false,false,.20)
    for(let j=0;j<6;j++){
      const k=s+j*4.1,from=main.getPoint(.32+j*.13),th=a+(j-2.5)*.37
      const top=from.clone().add(v(Math.cos(th)*(.25+.35*rand(k)),.20+.30*rand(k+6),Math.sin(th)*(.25+.35*rand(k+7))))
      const fork=limb(root,[nd(from,.012),nd(top,.007)],false,false,.40)
      for(let m=0;m<4;m++){
        const n=k+m*11.3,st=fork.getPoint(.48+.16*m),side=th+(m-1.5)*.52
        // Leave headroom above the footpath on the east side.
        const drop=Math.min(st.y-(st.x>.65?2.3:.68),h*(.45+.29*rand(n+2))*(.88+.12*j/5))
        const reach=.14+.30*rand(n+8),bend=v(Math.cos(side)*reach,-drop*.33,Math.sin(side)*reach)
        const mid=st.clone().add(bend),bottom=mid.clone().add(v(Math.cos(side+.7)*.09,-drop*.66,Math.sin(side+.7)*.09))
        const curve=limb(root,[nd(st,.0047),nd(mid,.0026),nd(bottom,.001)],false,false,.79)
        for(let t=0;t<20;t++){
          const id=n+t*.4,u=(t+.3)/20,p=curve.getPoint(u)
          for(const sign of [-1,1]){
            const dir=side+sign*(.79+.48*rand(id+sign)),len=.087+.065*rand(id+3),wid=.010+.013*rand(id+7)
            const color=willowPalette[Math.floor(rand(id+3*sign)*6)]
            leaf(willowLeaves,root,p,dir,-.68-.48*rand(id+5),len,wid,color,.55+.44*u)
          }
        }
      }
    }
  }
}
weeping(willow)

// Lower grass skirts, local root circles and a denser patch beneath the
// ribbon tree in the photo. All blade feet follow the exact existing terrain.
const deep=['#496335','#54743b','#627c40','#788e4e','#416135'].map(s=>new T.Color(s))
for(let i=0;i<5250;i++){
  const x=333.35+rand(i*1.17+6)*4.34,z=pavilionBedStart+rand(i*1.53+5)*3.48
  const edge=Math.min(x-333.35,337.69-x,z-pavilionBedStart,pavilionBedStart+3.48-z)
  if(edge<.035+.13*rand(i+9)||northPavilionFloor(x,z)!==undefined)continue
  const d=Math.hypot(x-wishing.x,z-wishing.z)
  if(d<.22)continue
  const y=G(x,z)-.013,col=deep[Math.floor(rand(i+12)*deep.length)]
  for(let k=0;k<5;k++){
    const p=rand(i*2.33+k)*TAU,dx=Math.cos(p),dz=Math.sin(p),h=.13+.14*rand(i+k*5),w=.008+.013*rand(i*1.2+k)
    const start=v(x,y,z),mid=v(x+dx*.043,y+h*.64,z+dz*.043),l=v(mid.x-dz*w,mid.y,mid.z+dx*w),r=v(mid.x+dz*w,mid.y,mid.z-dx*w),tip=v(x+dx*(.071+.051*rand(i+k)),y+h,z+dz*(.071+.051*rand(i+k)))
    face(cover,start,l,mid,col,.19);face(cover,start,mid,r,col,.19);face(cover,l,tip,mid,col,.8);face(cover,mid,tip,r,col,.8)
  }
}
const hedgeColors=['#52613c','#687947','#738356','#47653d','#87915c'].map(c=>new T.Color(c))
// The clipped low hedge runs along the raised planter behind the road curb,
// not through the entrance. Overlapping tiny convex leafy sprays make one
// irregular continuous top rather than a repeating row of green spheres.
for(let i=0;i<56;i++){
  const z=-80.85+i*.23,x=341.34+.037*Math.sin(i*.29)
  if(northPavilionFloor(x,z)!==undefined)continue
  // Leave the dorm entrance stairs and its clear landing unobstructed.
  if(z>-60.9&&z<-55.5)continue
  const base:Root={x,z,h:.43,r:.32,seed:500+i}
  rootY.set(base,G(340,z)+.12+.42-.018) // existing raised planter surface
  const h=.36+.08*Math.sin(i*.31)+.025*Math.sin(i*1.42)
  for(let k=0;k<158;k++){
    const n=i*163+k,a=rand(n+11)*TAU,r=Math.sqrt(rand(n+12)),
      px=Math.cos(a)*.30*r,pz=Math.sin(a)*.23*r,
      py=.055+h*Math.sqrt(Math.max(.08,1-r*r))*(.70+.30*rand(n+13))
    leaf(cover,base,v(px,py,pz),a+rand(n+15)*TAU,.21+.55*rand(n+16),.053+.028*rand(n+17),.015+.006*rand(n+18),hedgeColors[Math.floor(rand(n+8)*5)],.35+.19*r)
  }
}
// Visible compact brown earth at the base of the pruned shrub; no round black disc.
{
  const base=trimmed,X=base.x,Z=base.z
  const earth=new T.Color('#81765b'),outer=new T.Color('#a09870')
  for(let j=0;j<44;j++){
    const a=j*TAU/44,b=(j+1)*TAU/44,ra=.36+.075*Math.sin(a*3)+.042*Math.cos(a*6),rb=.36+.075*Math.sin(b*3)+.042*Math.cos(b*6)
    const p=(angle:number,r:number)=>{const x=X+Math.cos(angle)*r,z=Z+Math.sin(angle)*r;return v(x,G(x,z)+.009,z)}
    face(soil,p(a,0),p(a,ra*.78),p(b,rb*.78),earth.clone().multiplyScalar(.89+.19*rand(j*3)),0)
    face(soil,p(a,ra*.78),p(a,ra),p(b,rb*.78),outer,0);face(soil,p(a,ra),p(b,rb),p(b,rb*.78),outer.clone().multiplyScalar(.93+.12*rand(j)),0)
  }
}
// Dark weather-rounded Enshi stones. Their broad lower faces disappear into
// the grass, their lighter upper flanks are scored with natural texture.
function smoothNormals(g:T.BufferGeometry){
  const p=g.attributes.position,n=g.attributes.normal
  const shared=new Map<string,T.Vector3>(),keys:string[]=[]
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)*100000)+','+Math.round(p.getY(i)*100000)+','+Math.round(p.getZ(i)*100000)
    keys.push(key)
    const q=shared.get(key)??v(0,0,0)
    q.x+=n.getX(i);q.y+=n.getY(i);q.z+=n.getZ(i);shared.set(key,q)
  }
  for(const q of shared.values())q.normalize()
  for(let i=0;i<p.count;i++){const q=shared.get(keys[i])!;n.setXYZ(i,q.x,q.y,q.z)}
  n.needsUpdate=true
  return g
}
function rocks(){
  const list:T.BufferGeometry[]=[]
  for(const [x,z,rx,ry,rz,seed] of [
    [328.91,-78.15,.48,.43,.42,11],[329.16,-78.68,.30,.23,.35,18],
    [323.15,-61.46,.52,.37,.43,9],
    [334.60,-76.72,.36,.38,.28,24],[334.35,-77.14,.25,.17,.21,33],
  ]){
    const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,colors:number[]=[]
    const col=new T.Color(seed%2?'#4e514a':'#5c5d56')
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i),rough=.07*Math.sin(a*4.1+seed+c*2.3)*Math.sin(b*6.2+c*2.1)
      p.setXYZ(i,a*(1+rough)+.09*b,b*(1+rough)*(b>.68?.95:1),c*(1+rough))
      const tint=col.clone().lerp(new T.Color('#827e70'),smooth(b,.10,.86)*.21).multiplyScalar(.81+.16*b+.11*Math.sin(a*14+c*6.4+seed)*Math.sin(b*18.3+seed))
      colors.push(tint.r,tint.g,tint.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.scale(rx,ry,rz);g.rotateY(seed*.5);g.translate(x,G(x,z)+ry*.41,z);g.computeVertexNormals();list.push(smoothNormals(g))
  }
  const g=mergeGeometries(list)!;list.forEach(o=>o.dispose());return g
}

// The bench faces the north opening, with the lamp directly behind its back.
const steelParts:T.BufferGeometry[]=[], paleParts:T.BufferGeometry[]=[], tableParts:T.BufferGeometry[]=[],darkParts:T.BufferGeometry[]=[],inlayParts:T.BufferGeometry[]=[],lanternGlass:T.BufferGeometry[]=[]
const y=pavilionY
function plank(arr:T.BufferGeometry[],w:number,h:number,d:number,p:T.Vector3,pitch=0){
  const g=getRoundedBoxGeometry(w,h,d,Math.min(.014,w*.15,h*.15,d*.15),2).clone()
  if(pitch)g.rotateX(pitch)
  g.rotateY(northPavilion.yaw)
  g.translate(p.x,p.y,p.z);arr.push(g)
}
function tube(arr:T.BufferGeometry[],p:T.Vector3[],r:number){arr.push(new T.TubeGeometry(new T.CatmullRomCurve3(p,false,'centripetal'),Math.max(8,p.length*6),r,8,false))}
function rod(arr:T.BufferGeometry[],a:T.Vector3,b:T.Vector3,r:number,r2=r){
  const d=b.clone().sub(a),g=new T.CylinderGeometry(r2,r,d.length(),10)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()));g.translate(...a.clone().lerp(b,.5).toArray());arr.push(g)
}
const {bench,desk,lamp}=pavilionFurniture
{
  // Distances along the seat and toward the viewer are in metres.
  const at=(front:number,h:number,along:number)=>{
    const [x,z]=pavilionPoint(bench.u+along/M,bench.v-front/M)
    return v(x,y+h,z)
  }
  const half=bench.width*M/2
  for(let i=0;i<8;i++)plank(steelParts,bench.width,.029,.045/M,at(-.197+i*.056,.445,0))
  for(let i=0;i<24;i++){
    plank(paleParts,.045/M,.44,.029/M,at(-.235,.676,(i/23-.5)*(2*half-.07)),.17)
  }
  for(const h of [.455,.9])rod(steelParts,at(h===.455?-.2:-.273,h,-half),at(h===.455?-.2:-.273,h,half),.024)
  for(const u of [-.19,.19])rod(steelParts,at(u,.414,-half),at(u,.414,half),.026)
  for(const a of [-.84,.84]){
    tube(steelParts,[at(-.23,.026,a),at(-.23,.4,a),at(-.23,.68,a),at(-.275,.9,a)],.028)
    tube(steelParts,[at(.23,.026,a),at(.225,.19,a),at(.18,.435,a)],.026)
    rod(steelParts,at(-.22,.19,a),at(.204,.19,a),.021)
    tube(steelParts,[at(-.24,.72,a),at(-.14,.675,a),at(.15,.655,a),at(.245,.59,a),at(.194,.43,a)],.021)
  }
}
{
  const at=(u:number,h:number,a:number)=>{
    const [x,z]=pavilionPoint(desk.u+a/M,desk.v-u/M)
    return v(x,y+h,z)
  }
  plank(tableParts,desk.width,.034,desk.depth,at(0,.747,0))
  plank(inlayParts,desk.width-.034,.004,desk.depth-.035,at(0,.766,0))
  for(const a of [-.49,.49]){
    rod(paleParts,at(0,.035,a),at(0,.731,a),.022)
    rod(paleParts,at(-.235,.026,a),at(.235,.026,a),.024)
    for(const u of [-.235,.235])rod(darkParts,at(u-.035,.026,a),at(u+.035,.026,a),.026)
    tube(paleParts,[at(-.18,.73,a),at(-.175,.585,a),at(0,.569,a),at(.175,.585,a),at(.18,.73,a)],.011)
  }
  for(const u of [-.145,0,.145])rod(paleParts,at(u,.57,-.49),at(u,.57,.49),.009)
}
// Classic black garden lantern with a gently flared glazed head.
{
  const [x,z]=pavilionPoint(lamp.u,lamp.v),base=G(x,z)
  rod(steelParts,v(x,base-.02,z),v(x,base+.25,z),.074,.058)
  rod(steelParts,v(x,base+.25,z),v(x,base+2.72,z),.044,.031)
  rod(steelParts,v(x,base+2.65,z),v(x,base+2.82,z),.055,.124)
  const lantern=new T.CylinderGeometry(.24/M,.115/M,.42,8).translate(x,base+3.04,z)
  lanternGlass.push(lantern)
  for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2
    rod(steelParts,v(x+Math.cos(a)*.105/M,base+2.83,z+Math.sin(a)*.105/M),v(x+Math.cos(a)*.23/M,base+3.26,z+Math.sin(a)*.23/M),.014)
  }
  const top=new T.CylinderGeometry(.16/M,.28/M,.09,8).translate(x,base+3.30,z);steelParts.push(top)
}
const merge=(parts:T.BufferGeometry[])=>{
  const normalized=parts.map(p=>p.index?p.toNonIndexed():p)
  const g=mergeGeometries(normalized)
  if(!g)throw Error('Incompatible north pavilion parts')
  normalized.forEach((p,i)=>{if(p!==parts[i])p.dispose()});parts.forEach(p=>p.dispose());return g
}
const ironGeometry=merge(steelParts),slatGeometry=merge(paleParts),tableGeometry=merge(tableParts),capsGeometry=merge(darkParts),inlayGeometry=merge(inlayParts),glassGeometry=merge(lanternGlass)
const woodGeo=smoothNormals(geometry(wood)),leafGeo=geometry(foliage),willowGeo=geometry(willowLeaves),ribbonGeo=geometry(ribbons),grassGeo=geometry(cover),soilGeo=geometry(soil),stoneGeo=rocks()
function barkShader(s:Shader){
  lakeGust(s,'wood')
  s.vertexShader='varying vec3 vPavilionBark;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPavilionBark=position;')
  s.fragmentShader='varying vec3 vPavilionBark;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=vPavilionBark;
    float groove=sin(p.x*106.+p.z*123.+3.6*sin(p.y*5.1+p.x*25.));
    float fine=1.-smoothstep(.013,.07,max(fwidth(p.x),fwidth(p.z)));
    diffuseColor.rgb*=1.-.19*smoothstep(.45,.94,groove)*fine;
  `).replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * clamp(length(ambientLightColor)*.35,0.,.34);\n#include <opaque_fragment>')
}
function leafy(s:Shader){
  meadowWind(s)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float sky=.68*length(ambientLightColor);
    #if NUM_DIR_LIGHTS > 0
      sky+=.30*length(directionalLights[0].color);
    #endif
    outgoingLight+=diffuseColor.rgb*clamp(sky,0.,1.)*.18;
    #include <opaque_fragment>`)
}
// The garden.glb is an existing local campus asset. Reuse only its detailed
// alpha-cutout leaf-card mesh, not the imported trunk. Position it inside
// the custom reference-shaped branching skeleton for a full natural crown
// at street distance without a solid ball or another generic tree model.
function PavilionCrownFill(){
  const {scene}=useGLTF('/assets/summer/garden.glb')
  const meshes=useMemo(()=>{
    const source=scene.getObjectByName('Summer') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined
    if(!source)return []
    return [wishing,roadsideTree,trimmed].map((root,index)=>{
      const geo=source.geometry.clone(),p=geo.attributes.position,n=geo.attributes.normal
      geo.computeBoundingBox()
      const box=geo.boundingBox!,size=box.getSize(v(0,0,0)),centre=box.getCenter(v(0,0,0))
      const flex=new Float32Array(p.count)
      for(let i=0;i<p.count;i++){
        // Wishing tree and clipped tree have broad domed rather than conical crowns.
        const yn=(p.getY(i)-box.min.y)/size.y,
          px=(p.getX(i)-centre.x)/size.x*root.r*1.8,
          pz=(p.getZ(i)-centre.z)/size.z*root.r*1.8
        const y=root.h*(root===wishing ? .57+yn*.42 : .43+yn*.55)
        const bulge=.86+.20*Math.sin(Math.PI*yn)
        const q=world(root,v(px*bulge,y,pz*bulge))
        p.setXYZ(i,q.x,q.y,q.z)
        const N=v(px+0.34*n.getX(i),.65+(yn-.55)*1.3+0.35*n.getY(i),pz+0.34*n.getZ(i)).normalize()
        n.setXYZ(i,N.x,N.y,N.z)
        flex[i]=.47+.39*yn
      }
      p.needsUpdate=true;n.needsUpdate=true
      geo.setAttribute('lakeFlex',new T.BufferAttribute(flex,1));geo.computeBoundingSphere()
      const mat=source.material.clone()
      mat.color.set(index===1?'#879b66':'#8d9c79')
      mat.alphaTest=.42;mat.alphaToCoverage=true;mat.roughness=.76;mat.side=T.DoubleSide;mat.envMapIntensity=.55
      mat.onBeforeCompile=leafy;mat.customProgramCacheKey=()=> 'ruqin-pavilion-textured-crown'
      const depth=new T.MeshDepthMaterial({map:mat.map,alphaTest:.42,side:T.DoubleSide,depthPacking:T.RGBADepthPacking})
      depth.onBeforeCompile=meadowWind;depth.customProgramCacheKey=()=> 'ruqin-pavilion-textured-crown-depth'
      const mesh=new T.Mesh(geo,mat);mesh.customDepthMaterial=depth;mesh.castShadow=true;mesh.receiveShadow=true
      mesh.name='Layered fine leaf-card crown'
      return mesh
    })
  },[scene])
  useEffect(()=>()=>{meshes.forEach(m=>{m.geometry.dispose();m.material.dispose();m.customDepthMaterial?.dispose()})},[meshes])
  return <>{meshes.map((m,i)=><primitive key={i} object={m}/>)}</>
}
export function NorthPavilionGarden(){
  const group=useRef<T.Group>(null!)
  useEffect(()=>{
    const at=new T.Vector3()
    return registerCameraLod(camera=>{
      const g=group.current
      if(!g)return
      at.set(northPavilion.x,northPavilion.y,northPavilion.z).applyMatrix4(g.matrixWorld)
      const near=at.distanceToSquared(camera)<72*72
      const detail=at.distanceToSquared(camera)<105*105
      for(const obj of g.children){
        if(!(obj instanceof T.Mesh))continue
        if(obj.geometry===woodGeo||obj.geometry===leafGeo||obj.geometry===willowGeo||obj.name==='Layered fine leaf-card crown')obj.castShadow=near
        if(obj.geometry===ribbonGeo||obj.geometry===grassGeo)obj.visible=detail
      }
    })
  },[])
  return <group ref={group} name="North lake red pavilion garden">
    <Suspense fallback={null}><PavilionCrownFill/></Suspense>
    <mesh name="Whitewashed wishing tree / natural branches and willow" geometry={woodGeo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.96} onBeforeCompile={barkShader} customProgramCacheKey={()=>'ruqin-pavilion-bark-v1'}/>
    </mesh>
    <mesh name="Wishing tree and clipped natural evergreen canopy" geometry={leafGeo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.70} onBeforeCompile={leafy} customProgramCacheKey={()=>'ruqin-pavilion-leaf-v1'}/>
    </mesh>
    <mesh name="Long hanging willow leaf strands" geometry={willowGeo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.76} onBeforeCompile={leafy} customProgramCacheKey={()=>'ruqin-pavilion-leaf-v1'}/>
    </mesh>
    <mesh geometry={ribbonGeo} name="Red wishing ribbons fastened to branches">
      <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.82} onBeforeCompile={meadowWind} customProgramCacheKey={()=>'ruqin-pavilion-ribbons-v1'}/>
    </mesh>
    <mesh geometry={grassGeo} receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.96} onBeforeCompile={leafy} customProgramCacheKey={()=>'ruqin-pavilion-leaf-v1'}/></mesh>
    <mesh geometry={soilGeo} receiveShadow><meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.97}/></mesh>
    <mesh geometry={stoneGeo} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.94} onBeforeCompile={isletRockLight} customProgramCacheKey={()=>'ruqin-pavilion-stone-v1'}/></mesh>
    <mesh geometry={ironGeometry} castShadow receiveShadow><meshStandardMaterial color="#303638" roughness={.65} metalness={.44}/></mesh>
    <mesh name="Slatted park bench and tubular desk" geometry={slatGeometry} castShadow receiveShadow><meshStandardMaterial color="#c6c8bf" roughness={.66} metalness={.24}/></mesh>
    <mesh geometry={tableGeometry} castShadow receiveShadow><meshStandardMaterial color="#d1a373" roughness={.80}/></mesh>
    <mesh geometry={capsGeometry} castShadow receiveShadow><meshStandardMaterial color="#546c94" roughness={.90}/></mesh>
    <mesh geometry={inlayGeometry} receiveShadow><meshStandardMaterial color="#ad5538" roughness={.64}/></mesh>
    <mesh geometry={glassGeometry}><meshStandardMaterial color="#e3dcc5" roughness={.63} metalness={.05}/></mesh>
  </group>
}
