import { useMemo } from 'react'
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { CampusSign } from '../../../engine/components/CampusSign'
import { hillRampLift, parkingGrade, upperDriveGrade, westGrade } from '../../../config/westGrade'
import { schoolStair, schoolPitch, schoolTop, schoolLast, schoolLandingY } from '../../../config/westCampusCollisionPlan'

const asphalt = '#4f5358'
const asphaltLight = '#5e6268'
const yellow = '#e8d078'
const curbGrey = '#a6a8a3'
const wallGrey = '#90938f'

function slopedDeck(x0: number, x1: number, z0: number, z1: number, fn: (x: number, z: number) => number, nx = 24, nz = 2) {
  const verts: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx
    for (let j = 0; j <= nz; j++) {
      const z = z0 + ((z1 - z0) * j) / nz
      verts.push(x, fn(x, z), z)
      uvs.push(x, z)
    }
  }
  const stride = nz + 1
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const a = i * stride + j
      idx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Smooth S-curve ribbon (曲线行驶) conforming to upperDriveGrade(x)
function sCurveRibbon(width: number, offset: number, pts: [number, number][]) {
  const curve = new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)))
  const segs = 64
  const totalLen = curve.getLength()
  const verts: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const p = curve.getPoint(t)
    const tg = curve.getTangent(t)
    const nx = -tg.z
    const nz = tg.x
    for (const s of [-0.5, 0.5]) {
      const x = p.x + nx * width * s
      const z = p.z + nz * width * s
      verts.push(x, upperDriveGrade(x) + offset, z)
      uvs.push(t * totalLen, (s + 0.5) * width)
    }
    if (i > 0) {
      const a = (i - 1) * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const sCurvePoints: [number, number][] = [
  [50, 91.2],
  [58, 91.6],
  [65, 95.8],
  [73, 94.0],
  [79, 98.5],
  [72, 102.6],
  [62, 100.8],
  [53, 103.8],
]

// 5 white driving-school learner cars (教练车) in the lower court
const learnerCars: Vehicle[] = [
  { x: 38.5, y: parkingGrade(38.5) + 0.12, z: 72.5, yaw: 0.04, color: '#f4f5f2' },
  { x: 47.2, y: parkingGrade(47.2) + 0.12, z: 76.2, yaw: Math.PI * 0.5, color: '#f4f5f2' },
  { x: 56.0, y: parkingGrade(56.0) + 0.12, z: 79.4, yaw: -Math.PI * 0.45, color: '#f4f5f2' },
  { x: 64.5, y: parkingGrade(64.5) + 0.12, z: 74.0, yaw: Math.PI * 0.08, color: '#f4f5f2' },
  { x: 43.0, y: parkingGrade(43.0) + 0.12, z: 81.8, yaw: Math.PI * 0.96, color: '#f4f5f2' },
]

function buildDrivingProps(night: boolean) {
  const l = new Detail(night)
  const k = l.pieces

  // === LOWER DRIVING-SCHOOL COURT (x=18..86, z=65.5..87.4) ===
  // Pale yellow Subject-2 reverse-parking & parallel-parking stall outlines (reference image/150311)
  for (const bx of [36, 48, 60, 72]) {
    const by = parkingGrade(bx) + 0.135
    k.boxes.push([bx, by, 72.2, 5.2, 0.024, 0.1, yellow])
    k.boxes.push([bx, by, 77.6, 5.2, 0.024, 0.1, yellow])
    k.boxes.push([bx - 2.55, by, 74.9, 0.1, 0.024, 5.4, yellow])
    k.boxes.push([bx + 2.55, by, 74.9, 0.1, 0.024, 5.4, yellow])
    k.boxes.push([bx, by, 82.8, 7.6, 0.024, 0.1, yellow])
  }
  // Learner car roof signs & side blue accents
  for (const c of learnerCars) {
    k.boxes.push([c.x, c.y + 1.56, c.z, 0.65, 0.16, 0.24, '#f4f5f2', c.yaw])
    for (const side of [-1, 1])
      k.boxes.push([c.x + side * 0.125 * Math.sin(c.yaw), c.y + 1.56,
        c.z + side * 0.125 * Math.cos(c.yaw), 0.56, 0.1, 0.02, '#1f4e8c', c.yaw])
  }

  // White W-beam steel guardrail (波形护栏) along south edge of lower court (reference image)
  for (let x = 32; x <= 84; x += 2.6) {
    const y = parkingGrade(x) + 0.12
    l.poles.stem([x, y, 86.9], [x, y + 0.72, 86.9], 0.045, 0.045, '#d9dcd8')
    if (x < 84) {
      k.boxes.push([x + 1.3, y + 0.56, 86.82, 2.65, 0.24, 0.06, '#e2e5e0'])
      k.solid([x + 1.3,86.82,2.65,.06],Math.min(y,parkingGrade(x+2.6)+.12),.74)
    }
  }

  // East white-and-blue tubular metal barrier gate (reference image foreground left)
  const gx = 85.8
  const gy = parkingGrade(gx) + 0.12
  for (const gz of [69.5, 71.0, 72.5, 74.0]) {
    k.boxes.push([gx, gy + 0.55, gz, 0.1, 1.1, 0.1, '#eef0ec'])
    k.boxes.push([gx, gy + 1.12, gz, 0.13, 0.07, 0.13, '#b8532a'])
  }
  k.boxes.push([gx, gy + 0.98, 71.75, 0.06, 0.07, 4.5, '#eef0ec'])
  k.boxes.push([gx, gy + 0.28, 71.75, 0.06, 0.07, 4.5, '#eef0ec'])
  for (let i = 0; i < 8; i++) k.boxes.push([gx, gy + 0.63, 69.8 + i * 0.55, 0.04, 0.68, 0.08, i % 2 ? '#1e4a85' : '#eef0ec'])

  // 3 west-end prefab driving-school cabins (reference image/150305/150311)
  const c1y = parkingGrade(28.0) + 0.12
  k.boxes.push([28.0, c1y + 1.4, 84.5, 6.2, 2.8, 3.2, '#e6eaec']) // White prefab classroom
  k.boxes.push([28.0, c1y + 2.86, 84.5, 6.5, 0.16, 3.5, '#4b5563']) // Roof cap
  k.boxes.push([28.0, c1y + 2.55, 82.86, 4.8, 0.52, 0.08, '#1d4f91']) // Blue sign backing
  k.glass.push([26.4, c1y + 1.25, 82.88, 1.4, 1.8, 0.06, '#3b566b'])
  k.glass.push([29.6, c1y + 1.35, 82.88, 1.5, 1.2, 0.06, '#3b566b'])

  const c2y = parkingGrade(23.2) + 0.12
  k.boxes.push([23.2, c2y + 1.35, 84.8, 3.2, 2.7, 3.0, '#dfb33b']) // Yellow corrugated cabin
  k.boxes.push([23.2, c2y + 2.76, 84.8, 3.4, 0.14, 3.2, '#50565e'])

  const c3y = parkingGrade(20.2) + 0.12
  k.boxes.push([20.2, c3y + 1.25, 85.4, 2.4, 2.5, 2.4, '#d3d6d4']) // Grey-white guard kiosk
  k.boxes.push([20.2, c3y + 2.56, 85.4, 2.6, 0.12, 2.6, '#485058'])

  // === RETAINING WALL & 5 WHITE CURVED-ARM LED STREETLAMPS (z=87.6, x=25..85.5) ===
  const wSegs = 14
  for (let i = 0; i < wSegs; i++) {
    const x0 = 25 + ((85.5 - 25) * i) / wSegs
    const x1 = 25 + ((85.5 - 25) * (i + 1)) / wSegs
    const xm = (x0 + x1) / 2
    const base = parkingGrade(xm)
    const top = upperDriveGrade(xm) + 0.28
    const h = Math.max(0.5, top - base)
    k.boxes.push([xm, base + h / 2, 87.6, x1 - x0 + 0.03, h, 0.42, i % 2 ? wallGrey : '#999b96'])
    if (i % 2 === 0) k.foliage.push([xm, top + 0.35, 87.95, 1.3, 0.42, 0.65, '#465e30', i])
  }
  for (const lx of [33, 46, 59, 72, 85]) {
    const ly = upperDriveGrade(lx) + 0.2
    l.poles.stem([lx, ly, 87.7], [lx, ly + 5.6, 87.7], 0.075, 0.048, '#e8ecee', 10)
    // Smooth curved arm facing north over lower court
    for (let j = 0; j < 6; j++) {
      const a0 = (j * Math.PI) / 12
      const a1 = ((j + 1) * Math.PI) / 12
      l.poles.stem(
        [lx, ly + 5.4 + 0.9 * Math.sin(a0), 87.7 - 1.15 * (1 - Math.cos(a0))],
        [lx, ly + 5.4 + 0.9 * Math.sin(a1), 87.7 - 1.15 * (1 - Math.cos(a1))],
        0.04,
        0.038,
        '#e8ecee',
      )
    }
    k.boxes.push([lx, ly + 6.3, 86.38, 0.22, 0.08, 0.56, night ? '#fff3bd' : '#565d63'])
  }

  // === UPPER SOUTH DRIVING-SCHOOL TERRACE (x=24..95, z=87.8..114.2) ===
  // Concrete border curbs flanking S-curve track
  const curve = new CatmullRomCurve3(sCurvePoints.map(([x, z]) => new Vector3(x, 0, z)))
  for (let i = 0; i <= 48; i++) {
    const p = curve.getPoint(i / 48)
    const tg = curve.getTangent(i / 48)
    const nx = -tg.z
    const nz = tg.x
    for (const s of [-2.05, 2.05]) {
      const cx = p.x + nx * s
      const cz = p.z + nz * s
      const cy = upperDriveGrade(cx) + 0.22
      k.boxes.push([cx, cy, cz, 0.22, 0.16, 0.72, curbGrey, Math.atan2(tg.x, tg.z)])
    }
  }

  // Hill-start & stop ramp (坡道定点停车和起步) concrete guard blocks along both edges (reference image)
  for (let x = 78; x <= 93; x += 2.6) {
    for (const rz of [105.0, 113.0]) {
      const ground = upperDriveGrade(x) + 0.12 + hillRampLift(x, 109.0)
      k.boxes.push([x, ground + 0.13, rz, 0.48, 0.44, 0.48, '#b8bab4'])
      k.boxes.push([x, ground + 0.36, rz, 0.52, 0.06, 0.52, '#d8d9d2'])
    }
  }
  // Yellow transverse calibration stripes across flat crest of hill-start ramp
  for (const sx of [84.6, 86.0, 87.4]) {
    k.boxes.push([sx, upperDriveGrade(sx) + 0.145 + hillRampLift(sx, 109.0), 109.0, 0.18, 0.03, 6.2, yellow])
  }

  // === RED-CLAY EMBANKMENT, STAIRS, TRANSFORMER, KNOLL & 110KV SUBSTATION ===
  // Straight concrete stair climbing red-clay slope (reference image)
  for (let i = 0; i < schoolStair.count; i++) {
    const sz=schoolStair.firstZ+i*schoolPitch, top=schoolTop(i)
    // Extend the existing riser down into the soil without altering the visible tread top.
    const bottom=Math.min(top-.22,westGrade(schoolStair.x,sz-schoolStair.depth/2)-.06)
    k.boxes.push([schoolStair.x,(top+bottom)/2,sz,schoolStair.width,top-bottom,schoolStair.depth,'#c2c4be'])
  }
  // The last tread formerly hovered ~0.48m above the bank: support its narrow head landing.
  const z0=schoolLast,z1=schoolStair.landingEnd
  const y0=schoolLandingY(schoolStair.x,z0),y1=schoolLandingY(schoolStair.x,z1)
  const pitch=-Math.atan2(y1-y0,z1-z0),depth=Math.hypot(z1-z0,y1-y0)
  k.boxes.push([schoolStair.x,(y0+y1)/2-.23*Math.cos(pitch),(z0+z1)/2-.23*Math.sin(pitch),schoolStair.width,.46,depth,'#c2c4be',0,pitch])
  // Dark-green box transformer (箱式变电站) atop embankment
  k.boxes.push([54.5, 4.9, 122.2, 4.4, 2.5, 2.8, '#28523d'])
  k.boxes.push([54.5, 6.25, 122.2, 4.65, 0.22, 3.05, '#3b4a43'])
  // Grassy conical earth knoll beside transformer (reference image)
  l.poles.stem([44, 3.6, 124.2], [44, 10.4, 124.2], 5.6, 0.8, '#5a563c', 12)

  // South 110kV Electrical Substation (x=64..96, z=123..146)
  k.pave([80, 134.5, 32, 23], '#9b9e9b', 4.0, 0.45)
  // Perimeter dark metal picket fence with grey concrete plinth
  k.boxes.push([80, 4.4, 123, 32, 0.85, 0.28, '#969894'])
  for (let fx = 64; fx <= 96; fx += 2.0) {
    k.boxes.push([fx, 5.45, 123, 0.08, 1.5, 0.08, '#31373d'])
  }
  k.boxes.push([80, 6.18, 123, 32, 0.07, 0.07, '#31373d'])
  k.solid([80,123,32,.28],3.975,2.24)
  k.boxes.push([80, 5.2, 123, 32, 0.06, 0.06, '#31373d'])
  for (const fx of [64, 96]) {
    k.boxes.push([fx, 4.4, 134.5, 0.28, 0.85, 23, '#969894'])
    k.boxes.push([fx, 6.18, 134.5, 0.07, 0.07, 23, '#31373d'])
    k.solid([fx,134.5,.28,23],3.975,2.24)
  }
  // White steel busbar gantry frames inside substation
  for (let gx = 68; gx <= 92; gx += 6) {
    for (const gz of [127, 135, 141]) {
      l.poles.stem([gx, 4.0, gz], [gx, 11.4, gz], 0.14, 0.11, '#dde2e6')
    }
    k.boxes.push([gx, 11.2, 134, 0.2, 0.24, 14.4, '#dde2e6'])
    k.boxes.push([gx, 8.6, 134, 0.18, 0.18, 14.4, '#dde2e6'])
  }
  // Substation control building
  k.boxes.push([86.5, 6.4, 141.5, 9.5, 4.8, 6.2, '#ced2d0'])
  k.boxes.push([86.5, 8.95, 141.5, 10.0, 0.35, 6.7, '#4a5258'])
  // Signature tall slender silver lightning mast (h = 28 m, reference image/150209/150256)
  l.poles.stem([74.0, 4.0, 126.0], [74.0, 32.0, 126.0], 0.26, 0.06, '#cfd6dc', 10)

  // Row of concrete utility power poles with crossarms along SW street edge
  for (let px = -12; px <= 14; px += 6.5) {
    const pz = 112 + (px + 12) * 0.18
    l.poles.stem([px, 0.0, pz], [px, 11.2, pz], 0.16, 0.1, '#a9aca9', 8)
    k.boxes.push([px, 10.2, pz, 2.2, 0.14, 0.14, '#7d8285'])
    k.boxes.push([px, 9.3, pz, 1.9, 0.12, 0.12, '#7d8285'])
  }

  return l
}

export function DrivingSchoolZone({ night, enableLighting }: { night: boolean; enableLighting: boolean }) {
  const layout = useMemo(() => buildDrivingProps(night), [night])
  const lowerGeo = useMemo(
    () => slopedDeck(18.0, 86.2, 65.5, 87.4, (x) => parkingGrade(x) + 0.12, 20, 2),
    [],
  )
  const sCurveGeo = useMemo(() => sCurveRibbon(3.8, 0.17, sCurvePoints), [])
  const rightAngleGeo = useMemo(
    () => slopedDeck(28.0, 52.0, 92.0, 108.5, (x) => upperDriveGrade(x) + 0.15, 12, 2),
    [],
  )
  const hillRampGeo = useMemo(
    () => slopedDeck(76.5, 94.5, 105.5, 112.5, (x, z) => upperDriveGrade(x) + 0.13 + hillRampLift(x, z), 28, 2),
    [],
  )

  return (
    <group name="西门南侧驾校训练场与西南背景">
      <mesh geometry={lowerGeo} receiveShadow>
        <CampusSurface id="asphalt_02" repeat={[1 / 6, 1 / 6]} color={asphalt} />
      </mesh>
      <mesh geometry={sCurveGeo} receiveShadow>
        <CampusSurface id="asphalt_02" repeat={[1 / 6, 1 / 6]} color={asphaltLight} />
      </mesh>
      <mesh geometry={rightAngleGeo} receiveShadow>
        <CampusSurface id="asphalt_02" repeat={[1 / 6, 1 / 6]} color={asphalt} />
      </mesh>
      <mesh geometry={hillRampGeo} receiveShadow>
        <CampusSurface id="asphalt_02" repeat={[1 / 6, 1 / 6]} color={asphaltLight} />
      </mesh>
      <DetailMesh layout={layout} />
      <ParkedCars cars={learnerCars} isNight={night} enableLighting={enableLighting} style="saloon" />
      {/* Driving-school cabin sign */}
      <CampusSign
        position={[28.0, parkingGrade(28.0) + 2.67, 82.78]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.28}
        maxWidth={4.5}
        color="#ffffff"
      >
        智能驾培理论模拟教室
      </CampusSign>
    </group>
  )
}
