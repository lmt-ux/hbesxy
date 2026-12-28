import { Granite } from './Granite'
import { Streetscape } from '../../../engine/components/Streetscape'
import { shopDeck, shopLane, shopRamps, marketBeds, westPods } from '../../../config/marketPlan'
import { ChargingCourt } from './ChargingCourt'
import { outdoorRows, trikeSpaces } from '../../../config/marketPlan'
import { useMemo } from 'react'
import { Color,Float32BufferAttribute,BufferGeometry, ExtrudeGeometry, Shape, BoxGeometry, CylinderGeometry, DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { marketWalk as m, marketPiers } from '../../../config/sitePlan'
import { brick } from '../../../service/brickTexture'
export const marketParking = new Parking()
const layout = marketParking,
  k = layout.pieces
// 77771dd5 / d633e638: the covered walk has a white soffit and brick
// spandrels over the side openings. No solid collision volume in the middle.
const parts: BufferGeometry[] = [],
  soffits: BufferGeometry[] = []
for (const [x, z] of marketPiers) {
  parts.push(new BoxGeometry(0.65, 3.6, 0.65).toNonIndexed().translate(x, 1.94, z))
  for (const h of [0.29, 0.69, 0.86, 3.62])
    k.slab([x, z, 0.82, 0.82], h === 0.29 ? '#816457' : '#753d30', h, h === 0.29 ? 0.18 : 0.093)
}
const width = m.pitch - 0.65,
  r = width / 2
const profile = new Shape()
profile.moveTo(-r, 0)
profile.lineTo(-r, 1.91)
profile.lineTo(r, 1.91)
profile.lineTo(r, 0)
profile.absarc(0, 0, r, 0, Math.PI, false)
profile.closePath()
for (let i = 0; i < m.bays; i++) {
  const z = m.z + (i + 0.5) * m.pitch
  if (i === 2) {
    // Video B 00:11–00:13: Center bay is a wide flat-lintel rectangular portal opening (2 arches | flat portal | 2 arches)
    for (const s of [-1, 1]) {
      parts.push(
        new BoxGeometry(0.54, 0.72, width)
          .toNonIndexed()
          .translate(m.x + s * m.halfWidth, 3.95, z),
      )
    }
  } else {
    for (const s of [-1, 1]) {
      soffits.push(
        new CylinderGeometry(r - 0.018, r - 0.018, 0.549, 36, 1, true, -Math.PI / 2, Math.PI)
          .rotateX(-Math.PI / 2)
          .rotateY(Math.PI / 2)
          .translate(m.x + s * m.halfWidth, 2.4, z),
      )
      const arch = new ExtrudeGeometry(profile, { depth: 0.54, bevelEnabled: false, curveSegments: 20 })
      parts.push(
        arch
          .translate(0, 0, -0.27)
          .rotateY(Math.PI / 2)
          .translate(m.x + s * m.halfWidth, 2.4, z),
      )
    }
  }
  k.slab([m.x, z, 3.51, m.pitch - 0.01], '#ede4d5', 4.21, 0.21)
}
for (const g of parts) {
  const { position: p, normal: n, uv } = g.attributes
  for (let i = 0; i < p.count; i++)
    uv.setXY(
      i,
      Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i),
      Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : p.getY(i),
    )
}
const masonry = mergeGeometries(parts),
  innerArch = mergeGeometries(soffits)
const cz = m.z + (m.bays * m.pitch) / 2
k.pave([m.x, cz, 4.76, 17.15], '#c2bcb0', 0.28, 0.28)
// Video B 00:13–00:15: 3 crisp light-grey granite steps wrapping FLUSH along MarketWalk's east base (x = 226.4..227.5)
for (let s = 0; s < 3; s++) {
  k.pave(
    [m.x + m.halfWidth + 0.66 + s * 0.36, cz, 0.38, 17.26 + s * 0.32],
    s % 2 ? '#b4b3ac' : '#c2c0b8',
    0.26 - s * 0.055,
    0.18 - s * 0.03,
  )
}
for (const s of [-1, 1]) {
  const z = cz + s * 8.37
  k.boxes.push([m.x, 4.021, z, 4.46, 0.689, 0.386, '#863c2c'])
  for (let i = -8; i <= 8; i++)
    k.boxes.push([m.x + i * 0.214, 4.01, z + s * 0.201, 0.078, 0.637, 0.063, '#743123'])
}
for (const side of [-1, 1]) {
  k.boxes.push([m.x + 2.19 * side, 4.005, cz, 0.153, 0.68, 16.74, '#82382a'])
  for (let i = -38; i <= 38; i++)
    k.boxes.push([m.x + side * 2.282, 4.005, cz + 0.216 * i, 0.073, 0.65, 0.067, '#642e23'])
}
k.slab([m.x, cz, 4.86, 17.28], '#74382c', 4.46, 0.24)
// Slim warm-terracotta cornice coping + muted slate recessed roof deck (not a bulky flat slab)
k.slab([m.x, cz, 4.38, 16.76], '#6b6761', 4.49, 0.06)
for (const side of [-1, 1]) {
  k.boxes.push([m.x + side * 2.31, 4.53, cz, 0.24, 0.14, 17.36, '#823c2e'])
  k.boxes.push([m.x + side * 2.31, 4.615, cz, 0.28, 0.04, 17.44, '#a69e92'])
  k.boxes.push([m.x, 4.53, cz + side * 8.53, 4.86, 0.14, 0.24, '#823c2e'])
  k.boxes.push([m.x, 4.615, cz + side * 8.53, 4.94, 0.04, 0.28, '#a69e92'])
}
for (let i = 0; i <= m.bays; i++) {
  const bz = m.z + i * m.pitch
  k.boxes.push([m.x, 4.515, bz, 4.24, 0.025, 0.09, '#56534e'])
  k.boxes.push([m.x, 3.993, bz, 3.29, 0.233, 0.412, '#d9d4cb'])
}
// Uncovered spaces, west of the brick walk. The charging canopy is
// separately placed beyond the eastbound path to the canteen.
for (const [i, [x, z, w, d]] of trikeSpaces.entries()) {
  layout.deliveryTrike(x, 0.116, z, i === 2)
  for (const s of [-1, 1]) k.slab([x, z + (s * (d + 0.38)) / 2, w + 0.51, 0.044], '#f4f1dc', 0.132, 0.022)
}
for (const [x, z, w, d] of outdoorRows) {
  for (let i = 0; i < 9; i++) {
    k.slab([x, z - d / 2 + (i * d) / 8, w, 0.036], '#efefeb', 0.134, 0.022)
    if (i < 8 && i !== 3 && i !== 6)
      layout.scooter(x, 0.12, z - d / 2 + ((i + 0.5) * d) / 8, x > 215 ? -Math.PI / 2 : Math.PI / 2, i + 3)
  }
}
const detail = new Streetscape(k)
for (let i = 0; i < 12; i++) {
  const z = -145.39 + i * 0.91
  layout.scooter(204.98, shopLane, z, Math.PI / 2, i + 1)
  k.slab([204.98, z - 0.455, 1.91, 0.05], '#ebbb42', 0.149, 0.02)
}
k.slab([204.98, -134.925, 1.91, 0.05], '#ebbb42', 0.149, 0.02)
k.slab([204.04, -140.385, 0.055, 10.92], '#ebbb42', 0.15, 0.02)
for (const [x, z, w, d] of marketBeds) {
  k.slab([x, z, w, d], '#928d80', 0.44, 0.43)
  k.slab([x, z, w + 0.045, d + 0.045], '#c8c5b7', 0.49, 0.055)
  k.slab([x, z, w - 0.22, d - 0.23], '#4a532e', 0.52, 0.055)
  k.boxes.push([x,.617,z,w-.34,.24,d-.3,'#283919'])
  const count = Math.ceil(d / 6)
  for (let i = 0; i < count; i++)
    detail.tree(x, 0.47, z - d / 2 + (d * (i + 0.5)) / count, 8.9 + i * 0.28, false, '#cfb232', true)
}
for (const [a, b] of westPods) k.pave([208.45, (a + b) / 2, 1.5, b - a], '#928e86', shopDeck, shopDeck)
for (const [a, b] of shopRamps) {
  const rise = shopDeck - shopLane
  for (let n = 0; n < 16; n++)
    k.slab(
      [205.94 + (n + 0.5) * 0.11, (a + b) / 2, 0.11, b - a],
      '#88857d',
      shopLane + (n * rise) / 16,
      shopLane + (n * rise) / 16,
    )
  k.boxes.push([
    206.82,
    (shopDeck + shopLane) / 2 - 0.037,
    (a + b) / 2,
    b - a,
    0.076,
    Math.hypot(1.76, rise),
    '#8a867e',
    Math.PI / 2,
    -Math.atan2(rise, 1.76),
  ])
  for (const side of [a, b])
    k.boxes.push([
      206.82,
      (shopDeck + shopLane) / 2 - 0.003,
      side,
      0.092,
      0.092,
      Math.hypot(1.76, rise),
      '#cbcabd',
      Math.PI / 2,
      -Math.atan2(rise, 1.76),
    ])
  k.pave([208.45, (a + b) / 2, 1.5, b - a], '#98948b', shopDeck, shopDeck)
}
// Office east frontage. Keep the cross passage beside dorm 17 clear.
k.slab([200.04, -139.35, 2.44, 26.3], '#bdbab1', 0.26, 0.25)
for (let i = 0; i < 26; i++)
  k.slab([201.19, -152.5 + (i + 0.5) * 26.3 / 26, 0.14, 26.3 / 26 - 0.006], '#bab7ae', 0.268, 0.15)
for (const z of [-141, -134.3, -119.6]) detail.lamp(206.04, 0.47, z, 3.3, true)
const frame = '#364549'
const steel = '#afb9b9'
for (let j = 0; j < 8; j++) {
  const z = -132.45 + (j - 6) * 3.04
  const door = j === 6
  k.walls.push([198.93, 2.37, z - 1.47, 0.32, 4.42, 0.46, '#d5c9b1'])
  k.boxes.push([198.89, 2.17, z, 0.14, 3.41, 2.47, frame])
  for (const side of [-1, 1]) {
    const pz = z + side * 0.588
    k.glass.push([198.982, 1.776, pz, 0.044, 2.42, 1.112, '#41616b'])
    k.glass.push([198.982, 3.435, pz, 0.044, 0.684, 1.112, '#4f7079'])
    if (door) {
      const v = z + side * 0.126
      detail.stem([199.08, 1.41, v], [199.08, 2.02, v], 0.022, 0.022, steel)
      for (const h of [1.46, 1.97]) detail.stem([199, h, v], [199.08, h, v], 0.015, 0.015, steel)
    } else {
      k.steel.push([199.016, 1.776, pz, 0.041, 2.42, 0.044, frame])
    }
  }
  for (const dz of [-1.19, 0, 1.19]) k.steel.push([199.02, 2.17, z + dz, 0.09, 3.39, 0.072, frame])
  k.steel.push([199.02, 3.035, z, 0.09, 0.098, 2.42, frame])
  if (!door) k.slab([199, z, 0.26, 2.42], '#bfb59f', 0.566, 0.296)
}
{
  const z = -132.45
  for (let j = -1; j <= 1; j++) k.steel.push([199.94, 3.79, z + j * 1.18, 1.94, 0.046, 1.156, '#536462'])
  for (const a of [-1.77, -0.59, 0.59, 1.77]) {
    k.steel.push([199.93, 3.707, z + a, 2.03, 0.116, 0.061, frame])
    detail.stem([199, 4.4, z + a], [200.63, 3.81, z + a], 0.014, 0.014, steel)
  }
  k.steel.push([200.96, 3.757, z, 0.09, 0.145, 3.62, frame])
}
// Two shallow stone courses and a ramp rising along the wall to the door.
for (const [z, len] of [[-143, 6.2], [-129.1, 3.6], [-132.45, 2.28]]) {
  const entry = z === -132.45
  k.pave([entry ? 199.66 : 199.54, z, entry ? 1.32 : 1.08, len], '#bab8af', 0.421, 0.16)
  k.pave([entry ? 199.59 : 199.41, z, entry ? 1.22 : 0.82, entry ? 1.7 : len], '#d6d1c5', 0.577, 0.156)
}
const pitch = -Math.atan2(0.312, 4.8)
k.paving.push([199.48, 0.421 - 0.16 * Math.cos(pitch), -135.7 - 0.16 * Math.sin(pitch),
  1, 0.32, Math.hypot(4.8, 0.312), '#aeaca5', 0, pitch])
for (const x of [199.084, 199.962]) {
  for (let i = 0; i <= 32; i++) {
    const z = -138.1 + i * 0.15, h = 0.265 + i * 0.00975
    const r = i % 8 ? 0.011 : 0.026
    detail.stem([x, h + (i % 8 ? 0.12 : 0), z], [x, h + 0.91, z], r, r, steel)
    if (!(i % 8)) k.cylinders.push([x, h + 0.021, z, 0.081, 0.043, 0.081, steel])
  }
  for (const h of [0.12, 0.91]) detail.stem([x, 0.265 + h, -138.1], [x, 0.577 + h, -133.3], 0.026, 0.026, steel)
}
for (const z of [-147.3, -138.9, -130.95]) {
  k.slab([200.69, z, 0.424, 0.56], '#494e4b', 0.27, 0.012)
  for (let j = -4; j <= 4; j++) k.steel.push([200.69, 0.271, z + j * 0.056, 0.39, 0.009, 0.024, '#818684'])
}
// Bicycles on the window ledges, with spoked wheels and tubular diamond frames.
for (const [i,z] of [-145.15,-143.44,-141.65,-129.93,-128.3].entries()) {
  const x = 199.47 + 0.054 * Math.sin(i * 5)
  const p = (v:number,h:number,u=0): [number,number,number] =>
    [x + u + v * (i % 2 ? -0.14 : 0.16) - h * 0.046, 0.599+h, z+v]
  const paint = ['#30383d','#748184','#262c32','#29323a','#bbbdb7'][i]
  for (const v of [-0.459,0.459]) {
    const hub = p(v,0.324)
    for (let j=0;j<28;j++) {
      const edge = (a:number) => p(v+0.27*Math.cos(a*Math.PI/14),0.324+0.324*Math.sin(a*Math.PI/14))
      detail.stem(edge(j),edge(j+1),0.024,0.024,'#202426',6)
      if (!(j%2)) detail.stem(hub,edge(j),0.004,0.004,'#909799',4)
    }
  }
  const rear=p(-0.459,0.324), crank=p(-0.06,0.292), saddle=p(-0.206,0.862), fork=p(0.319,0.835)
  for (const [a,b] of [[rear,crank],[rear,saddle],[saddle,crank],[p(-0.181,0.76),fork],[crank,fork],[p(0.459,0.324),fork],[fork,p(0.304,1.03)]])
    detail.stem(a,b,0.021,0.018,paint)
  for (const s of [-1,1]) {
    detail.stem(p(-0.459,0.324+s*0.037,0.035),p(-0.06,0.292+s*0.085,0.035),0.006,0.006,frame)
    detail.stem(p(-0.06,0.292,s*0.041),p(-0.06+s*0.12,0.292,s*0.041),0.012,0.012,steel)
    detail.stem(p(-0.06+s*0.12,0.292,s*0.041),p(-0.06+s*0.12,0.292,s*0.132),0.018,0.018,frame)
  }
  detail.stem(p(-0.14,0.31),p(-0.23,-0.022,0.156),0.012,0.012,frame)
  layout.wheels.push([...p(-0.06,0.292,0.035),0.085,0.018,0.071,'#495053'])
  detail.stem(p(0.304,1.03,-0.229),p(0.304,1.03,0.229),0.019,0.019,frame)
  layout.round.push([...p(-0.206,0.887),0.082,0.04,0.132,'#29292a'])
}
// A full break in the yellow line at the shop ramp.
for (const [start, count] of [[-134.925, 1], [-131.18, 2]]) {
  for (let i = 0; i < count; i++) {
    const z = start + (i + 0.5) * 0.93
    layout.scooter(204.98, shopLane, z, Math.PI / 2, 35 + i)
    k.slab([204.98, z + 0.465, 1.91, 0.047], '#ebbb42', 0.149, 0.02)
  }
  if (count > 1) k.slab([204.98, start, 1.91, 0.047], '#ebbb42', 0.149, 0.02)
  k.slab([204.04, start + count * 0.465, 0.055, count * 0.93], '#ebbb42', 0.15, 0.02)
}
// Folded leaf blades over the top and both long faces of the clipped hedge.
function hedgeLeaves(){
 const points:number[]=[],colors:number[]=[],indices:number[]=[]
 let seed=389
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const color=new Color()
 for(const [x,z,w,d] of marketBeds){
 for(let j=0;j<d*710;j++){
 const t=rand()*Math.PI*2,side=j%5<2?(j%2?1:-1):0
 const dx=side?side*(w/2-.185):(rand()-.5)*(w-.34)
 const y=side?.51+rand()*.24:.697+rand()*.09
 const u=x+dx,v=z+(rand()-.5)*(d-.22)
 const r=.066+rand()*.088, h=.063+rand()*.134
 const a=side?side*Math.abs(Math.cos(t))*r:Math.cos(t)*r,b=Math.sin(t)*r
 const start=points.length/3
 points.push(u,y,v,u+.53*a-.23*b,y+h*.83,v+.53*b+.23*a,u+a,y+h,v+b,u+.53*a+.23*b,y+h*.66,v+.53*b-.23*a)
 color.setHSL(.207+rand()*.061,.29+rand()*.29,.12+rand()*.14)
 for(const value of [.24,.92,1.32,.71])colors.push(value*color.r,value*color.g,value*color.b)
 indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(points,3))
 g.setAttribute('color',new Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
const hedge=hedgeLeaves()
const stems = detail.geometry()
// Keep trees cleanly by NW north facade (removed lone stray bush at 233.37,-153.19 sitting in open plaza)
for (const x of [213.17, 218.73]) k.tree(x, -153.19, 1.72)
// The office entrance and passage are pedestrian-only. Park outside the shop fronts.
for (let i = 0; i < 6; i++) layout.scooter(209.24 + i * 1.34, 0.142, -151.58, 0, i + 1)
k.pave([204, -170.7, 6.8, 3.4], '#cbc9bc', 0.122)
export function MarketWalk() {
  const map = useMemo(brick, [])
  return (
    <group>
      <Granite area={[204.1, -139, 10.2, 60]} tile={[1.04, 0.53]} y={shopLane} />
      <Granite area={[199.97, -139.35, 2.3, 26.3]} y={0.265} color="#d6d4ce" />
      <mesh geometry={hedge} castShadow receiveShadow><meshStandardMaterial side={DoubleSide} vertexColors roughness={.68}/></mesh>
      <mesh geometry={stems} castShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <mesh geometry={innerArch} receiveShadow>
        <meshStandardMaterial color="#f1ebdf" side={DoubleSide} />
      </mesh>
      <mesh geometry={masonry} castShadow receiveShadow>
        <meshStandardMaterial map={map} color="#ccaba1" roughness={0.92} />
      </mesh>
      <StreetParking layout={layout} />
      <ChargingCourt />
    </group>
  )
}
