import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars } from '../../../engine/components/ParkedCar'
import { textureService } from '../../../service/textureService'
import { parkingGrade, westLevel } from '../../../config/westGrade'
import { WEST_GATE_CONFIG, WEST_GATE_PARKED_CARS, parking, parkingRows } from '../westGate.config'

const concrete = '#c0c2bc'
const aisleCol = '#a7aaa7'
const curb = '#b6b8b1'
const lineWhite = '#efeee6'
const lineYellow = '#e6be42'

// Build a sloped horizontal surface strip matching y = parkingGrade(x) + offset
function slopedRect(x0: number, x1: number, z0: number, z1: number, offset: number, segs = 24) {
  const verts: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segs; i++) {
    const x = x0 + ((x1 - x0) * i) / segs
    const y = parkingGrade(x) + offset
    verts.push(x, y, z0, x, y, z1)
    uvs.push(x, z0, x, z1)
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

// Compute slope pitch around Z for boxes lying flush on parkingGrade(x)
const slopeAngle = Math.atan2(parkingGrade(87) - parkingGrade(18), 87 - 18)

function buildParking(night: boolean) {
  const l = new Detail(night)
  const k = l.pieces
  const { start, bay, count } = parking
  const xEnd = start + count * bay // 81.3

  // North concrete retaining wall along z = 25.25 separating higher parking lot from West Plaza south walk (reference image)
  const wallSegs = 18
  for (let i = 0; i < wallSegs; i++) {
    const x0 = 18.2 + ((90.8 - 18.2) * i) / wallSegs
    const x1 = 18.2 + ((90.8 - 18.2) * (i + 1)) / wallSegs
    const xm = (x0 + x1) / 2
    const top = parkingGrade(xm) + 0.34
    const base = westLevel - 0.1
    const h = Math.max(0.45, top - base)
    k.boxes.push([xm, base + h / 2, 25.25, x1 - x0 + 0.02, h, 0.38, i % 2 ? '#989a95' : '#9ea09b'])
    // Cap coping & vertical expansion joint
    k.boxes.push([xm, top + 0.03, 25.25, x1 - x0 + 0.03, 0.08, 0.48, '#b8bab3'])
    k.boxes.push([x0, base + h / 2, 25.05, 0.04, h, 0.04, '#6b6d68'])
  }
  // Narrow grass verge along north foot of retaining wall (z = 24.4..25.0)
  k.slab([54.5, 24.68, 72.6, 0.65], '#5c7c3a', westLevel + 0.14, 0.08)

  // Raised concrete curb islands between back-to-back parking rows (z = 40.35, 55.45)
  for (const iz of [40.35, 55.45]) {
    const yMid = parkingGrade((start + xEnd) / 2) + 0.21
    k.boxes.push([(start + xEnd) / 2, yMid, iz, xEnd - start, 0.18, 0.62, curb, 0, 0])
  }

  // White/cream perpendicular parking bay stripes & yellow wheel stops
  for (const [rz, yaw] of parkingRows) {
    const dir = yaw === 0 ? 1 : -1
    for (let i = 0; i <= count; i++) {
      const bx = start + i * bay
      const by = parkingGrade(bx) + 0.132
      k.boxes.push([bx, by, rz, 0.09, 0.024, 4.5, lineWhite])
    }
    for (let i = 0; i < count; i++) {
      const cx = start + (i + 0.5) * bay
      const cy = parkingGrade(cx) + 0.175
      const sz = rz - dir * 1.45
      k.boxes.push([cx, cy, sz, 1.25, 0.1, 0.15, '#686660'])
      k.boxes.push([cx - 0.45, cy + 0.008, sz, 0.18, 0.105, 0.16, lineYellow])
      k.boxes.push([cx + 0.45, cy + 0.008, sz, 0.18, 0.105, 0.16, lineYellow])
    }
  }

  // East-end raised concrete curb corner + yellow scooter parking box (reference image)
  const ecY = parkingGrade(87.2) + 0.12
  k.pave([87.6, 36.8, 3.6, 5.2], '#b8bab4', ecY + 0.14, 0.28)
  k.slab([87.6, 36.8, 3.2, 4.8], '#c4c5bf', ecY + 0.29, 0.03)
  k.slab([87.6, 34.6, 2.8, 0.09], lineYellow, ecY + 0.31, 0.02)
  k.slab([87.6, 39.0, 2.8, 0.09], lineYellow, ecY + 0.31, 0.02)
  k.slab([86.2, 36.8, 0.09, 4.4], lineYellow, ecY + 0.31, 0.02)
  l.scooter(87.4, ecY + 0.29, 36.8, -Math.PI * 0.42, 7)

  // Sparse low ornamental lights along the east & west edges of the parking lot
  for (const lz of [32.8, 47.9, 62.9]) {
    const lx = 87.2
    const ly = parkingGrade(lx) + 0.12
    l.poles.stem([lx, ly, lz], [lx, ly + 4.8, lz], 0.065, 0.045, '#d5d9dc')
    l.poles.stem([lx, ly + 4.8, lz], [lx - 0.85, ly + 5.15, lz], 0.042, 0.036, '#d5d9dc')
    k.boxes.push([lx - 0.92, ly + 5.13, lz, 0.42, 0.08, 0.18, night ? '#fff0bc' : '#40474f'])
  }

  // Slope pitch unused visually except verifying alignment
  void slopeAngle
  return l
}

export function WestGateParking({ isNight, enableLighting }: { isNight: boolean; enableLighting: boolean }) {
  const layout = useMemo(() => buildParking(isNight), [isNight])
  const deckGeo = useMemo(() => slopedRect(18.0, 89.2, 25.4, 65.6, 0.12, 24), [])
  const aisleGeos = useMemo(
    () => [
      slopedRect(18.0, 89.2, 30.1, 35.5, 0.128, 24),
      slopedRect(18.0, 89.2, 45.2, 50.6, 0.128, 24),
      slopedRect(18.0, 89.2, 60.3, 65.5, 0.128, 24),
    ],
    [],
  )
  const signTex = useMemo(
    () => textureService.getSignBoard(WEST_GATE_CONFIG.avenueSignText, 384, 128, 47),
    [],
  )
  const cars = useMemo(
    () =>
      WEST_GATE_PARKED_CARS.map((c) => ({
        ...c,
        y: parkingGrade(c.x) + 0.12,
      })),
    [],
  )

  return (
    <group name="西门右侧生态停车场">
      <mesh geometry={deckGeo} receiveShadow>
        <CampusSurface id="concrete_pavement" repeat={[1 / 7, 1 / 7]} color={concrete} />
      </mesh>
      {aisleGeos.map((g, i) => (
        <mesh key={i} geometry={g} receiveShadow>
          <CampusSurface id="asphalt_02" repeat={[1 / 6, 1 / 6]} color={aisleCol} />
        </mesh>
      ))}
      <DetailMesh layout={layout} />
      <ParkedCars cars={cars} isNight={isNight} enableLighting={enableLighting} />
      {/* Avenue direction sign near west entrance (mounted in world Y) */}
      <group position={[16.4, westLevel, -30]}>
        <mesh position={[0, 1.7, 0]} castShadow={enableLighting}>
          <cylinderGeometry args={[0.06, 0.07, 3.4, 8]} />
          <meshLambertMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0, 3.1, 0.09]}>
          <planeGeometry args={[2.2, 0.74]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>
    </group>
  )
}
