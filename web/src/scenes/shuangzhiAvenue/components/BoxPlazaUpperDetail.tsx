import { useEffect, useMemo } from 'react'
import { BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler,
  Float32BufferAttribute, Quaternion, TubeGeometry, Vector3, DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit,SiteKit } from '../../../engine/components/SiteKit'
import { terrace } from '../../../config/marketPlan'
import type { XYZ } from '../../../config/planScale'
import { cafeDimensions as dims, upperBluePanel, upperCafeChairs,upperCafeLayout,upperSoloChair,
  upperTowerDoor,upperTowerWest,upperTowerWindows } from './boxPlazaUpperPlan'

// New upper-terrace details use two merged meshes, with a small Kit of exact
// per-object solids. No duplicate container bodies, floor or extra first floor.
const y=terrace.y
export function makeBoxPlazaUpperDetail() {
  const collisionKit = new Kit()
  const parts:BufferGeometry[]=[], fabric:BufferGeometry[]=[]
  const steel='#292d30', warmSteel='#4b4840', tan='#bca07c'
  function add(geometry:BufferGeometry,tint:string,list=parts){
    const g=geometry.index?geometry.toNonIndexed():geometry
    if(g!==geometry)geometry.dispose()
    const c=new Color(tint), n=g.attributes.position.count, colors=new Float32Array(n*3)
    for(let i=0;i<n;i++){colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b}
    g.setAttribute('color', new Float32BufferAttribute(colors,3));list.push(g)
  }
  function box(x:number,hy:number,z:number,w:number,h:number,d:number,tint:string,yaw=0){
    add(new BoxGeometry(w,h,d).rotateY(yaw).translate(x,hy,z),tint)
  }
  function tube(pts:XYZ[],r:number,tint=steel,segments=10) {
    add(new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),segments,r,6,false),tint)
  }
  function beam(a:XYZ,b:XYZ,w:number,d:number,tint:string) {
    const from=new Vector3(...a),to=new Vector3(...b),v=to.clone().sub(from),q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),v.clone().normalize())
    const mid=from.add(to).multiplyScalar(.5)
    const e=new Euler().setFromQuaternion(q,'YXZ')
    add(new BoxGeometry(w,v.length(),d).rotateZ(e.z).rotateX(e.x).rotateY(e.y).translate(mid.x,mid.y,mid.z),tint)
  }
  function chair(x:number,z:number,yaw:number) {
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const p=(u:number,h:number,v:number):XYZ=>[x+u*c+v*s,y+h,z-u*s+v*c]
    // Actual slim black tubular outdoor chair with curved armrest and slats.
    for(const side of [-1,1]) {
      const u=side*.205
      tube([p(u,.015,-.246),p(u*.96,.20,-.22),p(u*.96,.405,-.18),p(u,.43,.18),p(u,.66,.24),p(u,.87,.265)],.014,steel,16)
      tube([p(u,.015,.26),p(u*.96,.20,.23),p(u,.43,.18)],.014,steel,9)
      tube([p(u,.42,-.19),p(u,.59,-.24),p(u,.67,-.15),p(u,.67,.15),p(u,.58,.22)],.015,steel,14)
    }
    for(let i=0;i<6;i++) {
      const v=-.175+i*.07, a=p(0,.431,v)
      box(...a,.415,.024,.055,'#303436',yaw)
    }
    for(let i=0;i<5;i++) {
      const h=.54+i*.072, v=.218+(h-.54)*.135,a=p(0,h,v)
      box(...a,.415,.048,.022,'#303436',yaw)
    }
    tube([p(-.20,.849,.261),p(0,.864,.264),p(.20,.849,.261)],.014,steel,9)
    collisionKit.solid([x,z,dims.chairW,dims.chairD,yaw],y,.88)
  }
  function table(x:number,z:number) {
    add(new CylinderGeometry(.442,.442,.043,28).translate(x,y+.737,z),'#383c3c')
    add(new CylinderGeometry(.032,.051,.69,12).translate(x,y+.367,z),steel)
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a)
      tube([[x+.28*dx,y+.035,z+.28*dz],[x+.10*dx,y+.20,z+.10*dz],[x+.055*dx,y+.48,z+.055*dz]],.017,steel,8)
    }
    collisionKit.solid([x,z,dims.tableD,dims.tableD],y,.762)
  }
  function canopy(x:number,z:number,color:string) {
    const radius=dims.radius, N=8, edgeY=y+2.395,peakY=y+2.88
    const rim:XYZ[]=Array.from({length:N},(_,i)=>[x+radius*Math.sin(i*Math.PI*2/N),edgeY,z+radius*Math.cos(i*Math.PI*2/N)])
    // Each octagonal fabric panel has an extra mid-tip seam, softened by a
    // shallow bow rather than a generic full cone or a second large tier.
    const make=(upper:boolean)=>{
      const pos:number[]=[], cols:number[]=[],uv:number[]=[]
      for(let i=0;i<N;i++){
        const a=rim[i],b=rim[(i+1)%N],m:XYZ=[(a[0]+b[0])/2,edgeY-.032,(a[2]+b[2])/2]
        const center:XYZ=[x,peakY,z]
        const tint=new Color(upper?color:'#142035').multiplyScalar(upper?(.94+(i%3)*.025):(.96+(i%2)*.035))
        const points=upper?[center,a,m,center,m,b]:[center,m,a,center,b,m]
        for(const p of points){pos.push(p[0],p[1]+(upper?.006:-.008),p[2]);cols.push(tint.r,tint.g,tint.b);uv.push((p[0]-x)/radius*.5+.5,(p[2]-z)/radius*.5+.5)}
      }
      const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3))
      g.setAttribute('color',new Float32BufferAttribute(cols,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();fabric.push(g)
    }
    make(true);make(false)
    for(const r of rim)tube([[x,peakY-.045,z],[(x+r[0])/2, (peakY+r[1])/2-.025,(z+r[2])/2],[r[0],r[1]-.012,r[2]]],.008,warmSteel,8)
    add(new CylinderGeometry(.065,.065,.10,8).translate(x,peakY+.045,z),'#333638')
    // The open underside is suspended from side arm; no imaginary center pole.
    tube([[x,peakY+.09,z],[x,peakY-.20,z]],.021,steel,4)
  }
  for(const cafe of upperCafeLayout) {
    const [x,z]=cafe.table,[mx,mz]=cafe.mast,dx=x-mx,dz=z-mz,dist=Math.hypot(dx,dz),ux=dx/dist,uz=dz/dist
    // Black weighted base, pale timber-like side mast, hinge and independent
    // cantilever arm: the two visible photographs clearly show offset poles.
    box(mx,y+.055,mz,dims.poleBase,.11,dims.poleBase,'#45494b')
    for(const a of [-1,1])for(const b of [-1,1])box(mx+a*.146,y+.119,mz+b*.146,.282,.032,.282,'#767777')
    const mastTop:XYZ=[mx+ux*.17,y+2.94,mz+uz*.17],mastFoot:XYZ=[mx,y+.13,mz]
    beam(mastFoot,mastTop,.12,.12,tan)
    box(mx,y+.21,mz,.20,.18,.20,'#2c3031')
    const hub:XYZ=[x,y+2.99,z]
    beam(mastTop,hub,.125,.105,tan)
    beam([mx+ux*.1,y+2.24,mz+uz*.1],[mx+ux*.75,y+2.91,mz+uz*.75],.065,.065,'#6b6354')
    box(mastTop[0],mastTop[1],mastTop[2],.162,.16,.162,steel)
    box(x,y+2.98,z,.15,.12,.15,steel)
    canopy(x,z,cafe.color)
    // The geometry is a merged visual mesh; register individual weighted base,
    // local leaning mast envelope and the actual furniture, not the canopy volume.
    collisionKit.solid([mx,mz,dims.poleBase,dims.poleBase],y,.135)
    collisionKit.solid([mx+ux*.085,mz+uz*.085,.16+Math.abs(ux)*.17,.16+Math.abs(uz)*.17],y+.13,2.85)
    table(x,z)
    for(const c of upperCafeChairs(cafe))chair(c.x,c.z,c.yaw)
  }
  chair(upperSoloChair.point[0],upperSoloChair.point[1],upperSoloChair.yaw)
  // Existing tower keeps its whole volume. Face details follow the 68–82 s
  // photograph: broad horizontal top pane, smaller offset pane, off-centre door.
  const tx=upperTowerWest-.10
  for(const w of upperTowerWindows) {
    box(tx,w.y,w.z,.09,w.h,w.w,'#d4b54a')
    box(tx-.055,w.y,w.z,.03,w.h-.13,w.w-.13,'#384955')
    box(tx-.082,w.y-w.h*.31,w.z,.018,w.h*.24,w.w-.21,'#b6c3c6')
    box(tx-.075,w.y-w.h/2-.019,w.z,.115,.04,w.w+.035,'#a99c79')
  }
  const door=upperTowerDoor
  box(tx,door.y,door.z,.09,door.h,door.w,'#5a5146')
  box(tx-.055,door.y,door.z,.032,door.h-.11,door.w-.11,'#22292b')
  box(tx-.085,door.y-.17,door.z-.38,.045,.36,.042,'#babbb5')
  // White pod east wall: broad smooth white cladding with a deep blue 1.32 m
  // base band, leaving the existing upper corrugated strip and roofline intact.
  const panel=upperBluePanel,pz=(panel.z0+panel.z1)/2,pd=panel.z1-panel.z0,bandTop=panel.bottom+panel.blueHeight
  box(panel.x,panel.bottom+panel.blueHeight/2,pz,.033,panel.blueHeight,pd,'#203775')
  box(panel.x,(bandTop+panel.smoothTop)/2,pz,.033,panel.smoothTop-bandTop,pd,'#e6e8e8')
  for(let z=panel.z0+.035;z<panel.z1;z+=1.84) {
    box(panel.x+.019,(bandTop+panel.smoothTop)/2,z,.01,panel.smoothTop-bandTop-.035,.012,'#bfc4c7')
    box(panel.x+.019,panel.bottom+panel.blueHeight/2,z,.01,panel.blueHeight-.035,.010,'#233d80')
  }
  box(panel.x+.024,panel.smoothTop+.012,pz,.035,.04,pd+.025,'#d7dbd9')
  const merge=(list:BufferGeometry[])=>{const g=mergeGeometries(list);for(const p of list)p.dispose();return g}
  return { collisionKit, furniture:merge(parts), cloth:merge(fabric) }
}

export function BoxPlazaUpperDetail(){
  const layout=useMemo(makeBoxPlazaUpperDetail,[])
  useEffect(()=>()=>{layout.furniture.dispose();layout.cloth.dispose()},[layout])
  return <>
    <SiteKit kit={layout.collisionKit}/>
    <mesh name="video upper gallery furniture and cladding" geometry={layout.furniture} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.72} metalness={.12}/>
    </mesh>
    <mesh name="four open blue cantilever parasols" geometry={layout.cloth} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.88} side={DoubleSide}/>
    </mesh>
  </>
}
