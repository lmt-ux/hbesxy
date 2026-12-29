import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Path, Shape, ShapeGeometry, Vector2 } from 'three'
import { shoreGrade } from '../../../config/axisLevels'
import type { Point } from '../../../config/sitePlan'
import type { XYZ } from '../../../config/planScale'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

// South face of the folded brick arcade, between the lab frontage and the gym walk.
// Coordinates are in the existing site plan, not scaled screen coordinates.
const k = new Kit(shoreGrade)
const metalwork = new Streetscape(k)
const lawnTop = (x: number, z: number) => shoreGrade(x, z) + 0.07
const pavingTop = (x: number, z: number) => shoreGrade(x, z) + 0.12
const tree = (x: number, z: number, height: number, spread: number, yaw: number): Plant =>
  [x, lawnTop(x, z) - 0.04, z, height, spread, yaw]
const specimens = [
  tree(354.8, 27.1, 9.3, 4.0, 1.17), tree(366.4, 27.9, 10.5, 4.6, 3.93),
  tree(355.3, 33.3, 8.5, 4.25, 5.01), tree(346.2, 36.7, 7.8, 3.5, 1.97),
]
const soft: Point[] = [[344.1, 39.8], [347.3, 38.6], [352.4, 36.7], [358.3, 34.4],
  [364.5, 31.9], [370.5, 29.3], [375.8, 26.5], [381.0, 23.6], [386.2, 20.6]]

// A single narrow walk crosses otherwise open grass. The front apron, lawn and
// drain do not form a raised terrace; their edges are almost flush in both clips.
k.turf.push([365.28, lawnTop(365.28, 30.37) - 0.039, 30.37, 43.12, 0.078, 19.74, '#88904f'])
k.path(soft, 1.58, '#cac7bd', 0.099)
k.path([[343.1, 20.38], [387.65, 20.38]], 1.93, '#c4c2b9', 0.105)
// The north facade of the lab has a plain, narrower footpath; it is not
// the table terrace. The actual broad north/south through-route is x=391
// (gym to the east, lab to the west). Its west edge is x=387.5.
// The tables occupy a small notch in the lawn beside that edge, NOT its middle.
k.path([[343.0,39.65],[343.0,43.1],[387.57,43.1]],2.45,'#d1d0c9',.109)
const terracePlan: Point[] = [[387.49,23.9],[386.24,23.9],[385.91,24.36],
  [385.91,26.78],[384.11,26.78],[383.42,27.47],[383.42,35.92],
  [384.02,36.49],[387.49,36.49]]
// Use a single triangulated XY-plan surface so its boundary can have chamfered
// corners and the bench notch rather than a single rectangular paved strip.
const padShape=new Shape(terracePlan.map(([x,z])=>new Vector2(x,z)))
const padGeo=new ShapeGeometry(padShape,1)
const pp=padGeo.getAttribute('position'),uv=padGeo.getAttribute('uv')
for(let i=0;i<pp.count;i++){
  const x=pp.getX(i),z=pp.getY(i)
  pp.setXYZ(i,x,shoreGrade(x,z)+.112,z);uv.setXY(i,x,-z)
}
// Reverse winding (x,z ground plane is clockwise when viewed from above).
const pi=padGeo.getIndex()!
for(let i=0;i<pi.count;i+=3){const tmp=pi.getX(i+1);pi.setX(i+1,pi.getX(i+2));pi.setX(i+2,tmp)}
padGeo.computeVertexNormals()
function drain(x1:number,z1:number,x2:number,z2:number) {
  const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/1.24)
  const angle=-Math.atan2(z2-z1,x2-x1), ds=Math.hypot(x2-x1,z2-z1)/n
  for(let j=0;j<n;j++) {
    const t=(j+0.5)/n, x=x1+(x2-x1)*t, z=z1+(z2-z1)*t, y=pavingTop(x,z)
    k.slab([x,z,ds-0.012,0.205,angle], j%3 ? '#8f918c' : '#989b95',y+0.005,0.03)
    k.slab([x,z,ds-0.024,0.028,angle], '#525652',y+0.007,0.008)
  }
}
drain(343.6,41.85,387.36,41.85)
drain(387.37,20.4,387.37,23.91)
drain(387.37,36.5,387.37,40.3)
for(const [i,[x,z]] of terracePlan.entries()){
  if(i===terracePlan.length-1) continue
  const [u,v]=terracePlan[i+1]
  // Flush narrow edging courses around the lawn nibs; no raised kerbs at entrances.
  const len=Math.hypot(u-x,v-z),yaw=-Math.atan2(v-z,u-x)
  k.slab([(x+u)/2,(z+v)/2,len,.082,yaw],'#9fa19a',pavingTop((x+u)/2,(z+v)/2)+.002,.018)
}
// The small platform and the drain blend into the same grey pavers as the public path.
const groundPanel=(x:number,z:number,w:number,d:number)=>{
  k.slab([x,z,w,d],'#788078',lawnTop(x,z)+.006,.025)
  for(let i=-3;i<=3;i++)k.slab([x+i*w/8,z,.014,d*.83],'#454d49',lawnTop(x,z)+.009,.012)
}
groundPanel(382.53,31.9,.66,.67)
groundPanel(381.22,30.77,.53,.50)
const pos:number[]=[], cols:number[]=[], indices:number[]=[]
const fabricPos:number[]=[], fabricCols:number[]=[], fabricIndex:number[]=[]
const color=new Color()
function vertex(p:XYZ,tint:string,cloth=false) {
  color.set(tint)
  const vs=cloth?fabricPos:pos,c=cloth?fabricCols:cols
  vs.push(...p); c.push(color.r,color.g,color.b)
  return vs.length/3-1
}
function face(a:XYZ,b:XYZ,c:XYZ,tint:string,cloth=false) {
  ;(cloth?fabricIndex:indices).push(vertex(a,tint,cloth),vertex(b,tint,cloth),vertex(c,tint,cloth))
}
function roundPlate(w:number,d:number,r:number,holes:[number,number,number][],to:(u:number,v:number)=>XYZ,tint:string){
  const a=-w/2,b=w/2,c=-d/2,e=d/2, sh=new Shape()
  sh.moveTo(a+r,c);sh.lineTo(b-r,c);sh.quadraticCurveTo(b,c,b,c+r)
  sh.lineTo(b,e-r);sh.quadraticCurveTo(b,e,b-r,e);sh.lineTo(a+r,e);sh.quadraticCurveTo(a,e,a,e-r)
  sh.lineTo(a,c+r);sh.quadraticCurveTo(a,c,a+r,c)
  for(const [x,z,rad] of holes){const p=new Path();p.absarc(x,z,rad,0,2*Math.PI,true);sh.holes.push(p)}
  const g=new ShapeGeometry(sh,10),att=g.getAttribute('position'),idx=g.getIndex()!
  const v:number[]=[]
  for(let i=0;i<att.count;i++)v.push(vertex(to(att.getX(i),att.getY(i)),tint))
  for(let i=0;i<idx.count;i++)indices.push(v[idx.getX(i)])
  g.dispose()
}
const frame='#313633'
function seat(x:number,z:number,yaw:number,tint:string,slatted:boolean,arm=false) {
  const y=shoreGrade(x,z)+.112,c=Math.cos(yaw),s=Math.sin(yaw)
  k.solid([x,z,.49,.52,yaw],y,.84)
  const p=(u:number,h:number,v:number):XYZ=>[x+u*c+v*s,y+h,z-u*s+v*c]
  const rod=(a:XYZ,b:XYZ,r:number,t=slatted?tint:frame)=>metalwork.stem(p(...a),p(...b),r,r,t,8)
  const width=.425
  for(const sign of [-1,1]){
    const u=sign*width*.5
    // Continuous curved, splayed tubular frame with rounded bends.
    rod([u*1.05,.011,-.25],[u,.36,-.202],.013)
    rod([u,.36,-.202],[u,.419,-.179],.013)
    rod([u,.419,-.179],[u,.426,.15],.013)
    rod([u,.426,.15],[u*1.05,.012,.238],.013)
    rod([u,.422,.153],[u,.503,.209],.013)
    rod([u,.503,.209],[u,.79,.266],.013)
    if(arm){
      rod([u,.414,-.15],[u,.637,-.158],.011)
      rod([u,.637,-.158],[u,.665,-.129],.011)
      rod([u,.665,-.129],[u,.659,.219],.011)
    }
  }
  rod([-.22,.405,-.156],[.22,.405,-.156],.012)
  rod([-.22,.426,.17],[.22,.426,.17],.012)
  if(slatted){
    for(let i=-3;i<=3;i++){
      const u=i*.055
      // Each narrow coloured metal strip continues across the seat and
      // turns into the curved back with faceted, cylindrical edge radii.
      const profile=[[-.206,.437],[-.17,.45],[.077,.451],[.145,.46],[.182,.483],
        [.205,.53],[.227,.622],[.25,.74],[.261,.799]]
      for(let j=1;j<profile.length;j++){
        const [v0,h0]=profile[j-1],[v1,h1]=profile[j]
        face(p(u-.017,h0,v0),p(u+.017,h0,v0),p(u+.017,h1,v1),tint)
        face(p(u-.017,h0,v0),p(u+.017,h1,v1),p(u-.017,h1,v1),tint)
        // Narrow raised highlights on the rounded strip edges.
        rod([u-.017,h0,v0],[u-.017,h1,v1],.0044,tint)
        rod([u+.017,h0,v0],[u+.017,h1,v1],.0044,tint)
      }
    }
    rod([-.213,.799,.263],[.213,.799,.263],.012,tint)
  } else {
    const holes=[-.131,0,.131].flatMap(u=>[-.124,0,.124].map(v=>[u,v,.019] as [number,number,number]))
    roundPlate(.439,.404,.035,holes,(u,v)=>p(u,.447+Math.abs(v)*.018,v-.008),tint)
    // Real holes in both the seat and back, as seen in the source clip.
    const back:[number,number,number][]=[[-.133,.034,.024],[0,.034,.024],[.133,.034,.024]]
    if(!arm)for(const u of [-.133,0,.133])back.push([u,-.049,.022])
    roundPlate(.443,.202,.025,back,(u,v)=>p(u,.681+v,.222+v*.18-.18*u*u),tint)
  }
}
const locations=[
 {x:385.95,z:29.25,a:.32,clothX:384.32,clothZ:29.65,top:'#a3afa4',slat:['#805251','#5e7660']},
 {x:385.57,z:33.30,a:-.20,clothX:384.06,clothZ:33.92,top:'#969d9c',slat:['#657d67','#657d67']},
] as const
function umbrella(x:number,z:number,phase:number){
  k.solid([x,z,.24,.24],shoreGrade(x,z)+.112,2.6)
  const y=shoreGrade(x,z)+.112,pole='#77746c', cloth=['#e3dfd2','#d0c8b8','#eee9df','#cac3b5']
  // The video shows separate stand-alone parasols on the grass-side of the table.
  metalwork.stem([x,y+.018,z],[x,y+.057,z],.172,.17,'#686f67',20)
  metalwork.stem([x,y+.052,z],[x,y+2.57,z],.021,.015,pole,12)
  metalwork.stem([x,y+1.14,z],[x,y+1.22,z],.046,.042,'#6b6459',10)
  k.boxes.push([x+.044,y+1.18,z,.058,.046,.062,'#6f665b'])
  const n=32
  const layers=[
    [[1.26,.273],[1.32,.32],[1.59,.211],[1.91,.135],[2.21,.064],[2.42,.043]],
    [[1.936,.147],[1.98,.158],[2.17,.115],[2.41,.047],[2.57,.026]],
  ]
  for(const [l,rings] of layers.entries()){
    const at=(q:number,i:number):XYZ=>{
      const [h,r]=rings[q],a=phase+2*Math.PI*i/n+.048*Math.sin(q*.61)
      const rr=r*(i%2===0?1:.69)*(1+.03*Math.sin(i*2.8+q))
      const hem=q===0?.023*Math.sin(i*Math.PI/4)+.023*Math.cos(i*1.57):0
      return [x+rr*Math.cos(a),y+h+hem,z+rr*Math.sin(a)]
    }
    for(let q=0;q<rings.length-1;q++)for(let i=0;i<n;i++){
      const t=cloth[(i%2?1:0)+(i%11===0?2:0)]
      face(at(q,i),at(q+1,i+1),at(q+1,i),t,true)
      face(at(q,i),at(q,i+1),at(q+1,i+1),t,true)
    }
    // Visible folded underside, not an unnaturally open clipped skirt.
    for(let i=0;i<n;i++)face(at(0,i),[x,y+rings[0][0]+.04,z],at(0,i+1),cloth[1],true)
    if(l===0)metalwork.stem([x,y+1.94,z],[x,y+1.96,z],.144,.141,'#bbb4a5',22)
  }
  metalwork.stem([x,y+2.545,z],[x,y+2.595,z],.034,.024,'#a5a39b',14)
}
for(const loc of locations){
  const {x,z,a,top,slat}=loc,y=shoreGrade(x,z)+.112
  k.solid([x,z,.87,.87],y,.74)
  const pole='#525d58'
  metalwork.stem([x,y+.008,z],[x,y+.04,z],.226,.219,pole,28)
  metalwork.stem([x,y+.039,z],[x,y+.706,z],.052,.045,pole,12)
  metalwork.stem([x,y+.706,z],[x,y+.723,z],.43,.436,pole,42)
  metalwork.stem([x,y+.723,z],[x,y+.734,z],.436,.431,top,42)
  const colors=['#2e3331',slat[0],slat[1],'#373e3b']
  for(let i=0;i<4;i++){
    const az=a+i*Math.PI/2+[.02,.17,-.09,.12][i],r=[.655,.657,.69,.68][i]
    seat(x+Math.sin(az)*r,z+Math.cos(az)*r,az+[.08,-.07,.12,-.12][i],colors[i],i===1||i===2,i===0)
  }
  umbrella(loc.clothX,loc.clothZ,a)
}

function bench(x:number,z:number,a:number) {
  const y=lawnTop(x,z),c=Math.cos(a),s=Math.sin(a)
  k.solid([x,z,1.84,.53,a],y)
  const p=(u:number,h:number,v:number):XYZ=>[x+u*c+v*s,y+h,z-u*s+v*c]
  for(const u of [-.73,.73]){
    for(const v of [-.19,.19])metalwork.stem(p(u,0,v),p(u,.425,v),.022,.02,frame)
    metalwork.stem(p(u,.41,.17),p(u,.77,.252),.022,.02,frame)
  }
  for(const v of [-.184,-.091,0,.091,.184])
    k.boxes.push([...p(0,.433,v),1.84,.036,.068,'#666659',a])
  for(const h of [.553,.653,.753])
    k.boxes.push([...p(0,h,.213+(h-.55)*.15),1.84,.069,.032,'#565a53',a])
}
// Far end of the reference walk: a wide, uninterrupted grey apron from the
// west grass edge to the gym forecourt. No invented asphalt lane or planted divider.
const rp:number[]=[],ru:number[]=[],ri:number[]=[]
const nx=16,nz=158
for(let j=0;j<=nz;j++){
  const z=19.5+(101.0-19.5)*j/nz
  const taper=Math.max(0,Math.min(1,(z-98)/3))
  const east=397.52+(394.48-397.52)*taper
  for(let i=0;i<=nx;i++){
    const x=387.49+(east-387.49)*i/nx
    rp.push(x,shoreGrade(x,z)+.106,z);ru.push(x,-z)
    if(i&&j){
      const p=j*(nx+1)+i
      ri.push(p-nx-2,p-1,p,p-nx-2,p,p-nx-1)
    }
  }
}
const roadGeo=new BufferGeometry()
roadGeo.setAttribute('position',new Float32BufferAttribute(rp,3))
roadGeo.setAttribute('uv',new Float32BufferAttribute(ru,2));roadGeo.setIndex(ri);roadGeo.computeVertexNormals()
// Subtle, staggered longitudinal porcelain / stone joints at life-size spacing.
const joint='#a8aaa6'
for(let x=388.02;x<397.45;x+=.58){
  const last=x<=394.48?101.0:98+3*(397.52-x)/(397.52-394.48)
  const z=(19.6+last)/2, y=shoreGrade(x,z)+.108
  k.slab([x,z,.008,last-19.6],joint,y,.013)
  for(let v=20.65+(Math.round(x/.58)%2)*.68;v<last-.16;v+=1.36){
    const edge=Math.min(397.51, x+.58)
    k.slab([(x+edge)/2,v,edge-x,.009],joint,shoreGrade(x,v)+.109,.01)
  }
}
bench(355.2,32.54,-.37);bench(359.4,30.85,-.38);bench(376.8,24.72,-.48)
metalwork.lamp(385.36,lawnTop(385.36,25.95),25.95,3.2)
metalwork.lamp(360.7,lawnTop(360.7,20.9),20.9,3.1)
// Reference has four slit openings with sloping weather hood, individual
// light-grey front doors and dark frame. Door plane faces east towards walk.
const binX=386.82,binZ=25.31,binY=shoreGrade(binX,binZ)+.112
function binPart(u:number,v:number,h:number,w:number,d:number,b:number,t:string,pitch?:number){
  // Local long dimension u maps to global z; outward normal v maps to +x.
  k.boxes.push([binX+v,binY+h,binZ-u,w,b,d,t,Math.PI/2,pitch])
}
const charcoal='#50595a',steel='#939b98'
binPart(0,0,.042,1.635,.55,.084,charcoal)
binPart(0,0,.402,1.635,.56,.755,'#646d6b')
for(let j=0;j<4;j++){
  const u=(j-1.5)*.4
  binPart(u,.289,.423,.381,.018,.665,steel)
  binPart(u+.126,.304,.51,.018,.027,.118,'#444b4b')
  // Front recycling mark & category label as small painted glyph panels.
  const cx=binX+.309,cz=binZ-u
  for(let q=0;q<3;q++)metalwork.stem([cx,binY+.34,cz-.05+q*.047],[cx,binY+.361,cz-.031+q*.047],.006,.006,'#c4cac6',5)
  for(let q=0;q<2;q++)k.boxes.push([cx,binY+.283-q*.022,cz,.008,.009,.098,'#c6cbc9'])
  // Each inclined inlet is a real recessed opening, bordered by lips.
  binPart(u,-.004,.809,.373,.397,.017,'#252c2e',-.29)
  binPart(u-.184,.008,.816,.022,.412,.04,charcoal,-.29)
  binPart(u+.184,.008,.816,.022,.412,.04,charcoal,-.29)
  binPart(u,.221,.756,.373,.037,.033,'#7c8584')
}
binPart(0,-.272,.912,1.65,.045,.285,'#616b6b')
binPart(0,-.172,1.059,1.65,.253,.047,'#566060',-.17)
for(const u of [-.795,.795])binPart(u,0,.838,.038,.565,.216,charcoal)
function batchGeom(v:number[],c:number[],i:number[]){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(v,3))
  g.setAttribute('color',new Float32BufferAttribute(c,3))
  g.setIndex(i);g.computeVertexNormals();return g
}
const skins=batchGeom(pos,cols,indices),fabric=batchGeom(fabricPos,fabricCols,fabricIndex)
const tubes=metalwork.geometry()
export function ArcadeSouthLawn(){
  return <group name="arcade-south-lawn">
    <SiteKit kit={k}/>
    <mesh geometry={padGeo} receiveShadow><CampusSurface id="concrete_pavement" color="#d1d3d0" repeat={[.25,.25]}/></mesh>
    <mesh geometry={roadGeo} receiveShadow><CampusSurface id="concrete_pavement" color="#c3c6c4" repeat={[.23,.23]}/></mesh>
    <mesh geometry={tubes} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.69}/></mesh>
    <mesh geometry={skins} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.81} side={DoubleSide}/></mesh>
    <mesh geometry={fabric} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.96} side={DoubleSide} emissive="#605c54" emissiveIntensity={.15}/></mesh>
    <TreeStand plants={specimens} species="Aspen Small" limewash/>
  </group>
}
