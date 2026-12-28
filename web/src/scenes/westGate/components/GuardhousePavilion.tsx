import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { textureService } from '../../../service/textureService'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { addColumn } from '../../../engine/schoolKit'
import { gate, sides, quarterTurn } from '../gatePlan'
import { WEST_GATE_CONFIG } from '../westGate.config'

const limestone = '#e9e4d8',
  edge = '#c2bdb0',
  steel = '#505862',
  trim = '#243248'
const { width, depth, pavilionZ, passage } = gate
const front = depth / 2
const roofBase = 5.64

function fitOut(side: number, night: boolean) {
  const k = new Kit()
  const glass = night ? '#ffdea1' : '#384e60'
  const inner = side * (passage - pavilionZ)
  // Recessed campus facade. The street face is solid stone with panel joints.
  k.slab([0, 0, depth + 0.14, width + 0.14], trim, 0.47, 0.43)
  for (const s of sides) {
    for (let i = 1; i < 6; i++) {
      k.boxes.push([s * front, i * 0.79 + 0.12, 0, 0.024, 0.021, width, edge])
      k.boxes.push([0, i * 0.79 + 0.12, (s * width) / 2, depth, 0.021, 0.024, edge])
    }
    for (let i = -2; i <= 2; i++) {
      k.boxes.push([s * front, 2.47, i * 0.96, 0.022, 4.2, 0.018, edge])
      k.boxes.push([i * 1.02, 2.47, (s * width) / 2, 0.018, 4.2, 0.022, edge])
    }
    k.boxes.push([front + 0.1, 2.15, s * 2.23, 0.21, 3.8, 0.95, limestone])
    k.boxes.push([front + 0.11, 0.4, s * 2.23, 0.24, 0.37, 1, trim])
  }
  // Both the campus face and the street face carry the tall slot-window bay + clerestory squares.
  for (const face of sides) {
    k.boxes.push([face * (front + 0.14), 3.75, 0, 0.33, 0.42, 5.62, limestone])
    k.boxes.push([face * (front + 0.06), 1.93, 0, 0.15, 3.25, 3.55, steel])
    for (let i = -2; i <= 2; i++) {
      const z = i * 0.69
      k.boxes.push([face * (front + 0.15), 1.61, z, 0.07, 2.37, 0.6, glass])
      k.boxes.push([face * (front + 0.15), 3.19, z, 0.07, 0.51, 0.6, glass])
      k.boxes.push([face * (front + 0.2), 1.65, z - 0.33, 0.12, 2.59, 0.083, limestone])
      k.boxes.push([face * (front + 0.2), 2.87, z, 0.12, 0.14, 0.69, limestone])
      k.boxes.push([face * (front + 0.22), 1.36, z + 0.19, 0.06, 0.48, 0.038, '#dce2e0'])
    }
    k.boxes.push([face * (front + 0.22), 0.41, 0, 0.16, 0.09, 3.68, '#c6c2b7'])
  }
  for (let i = -2; i <= 2; i++) {
    k.boxes.push([i * 0.84, 1.94, -side * (width / 2 + 0.021), 0.76, 1.57, 0.07, glass])
    // Recessed slot-window drip sills on inner-side facade
    k.boxes.push([i * 0.84, 1.12, -side * (width / 2 + 0.08), 0.82, 0.08, 0.16, '#c6c2b7'])
  }
  // Low clipped hedge strip along the street-side wall base (per 01_west_gate photos).
  k.boxes.push([-front - 0.62, 0.44, 0, 0.75, 0.88, width + 0.5, '#34552b'])
  k.boxes.push([-front - 0.62, 0.88, 0, 0.82, 0.12, width + 0.56, '#4a7238'])
  // Shadow gap and clerestory below the projecting eaves.
  k.slab([0, 0, 6.5, 5.97], edge, 4.95, 0.18)
  k.slab([0, 0, 5.16, 4.8], glass, 5.43, 0.49)
  for (const s of sides)
    for (let i = -3; i <= 3; i++) k.boxes.push([s * 2.6, 5.18, i * 0.71, 0.08, 0.48, 0.066, steel])
  // Open red-and-white striped vehicle boom barrier mounted strictly on central island margin
  const islandZ = -side * (pavilionZ - 4.25)
  k.boxes.push([-1.2, 0.62, islandZ, 0.34, 1.04, 0.34, '#d84534'])
  k.boxes.push([-1.2, 1.16, islandZ, 0.38, 0.1, 0.38, '#e8e8e2'])
  for (let b = 0; b < 6; b++) {
    const d = 0.25 + b * 0.48
    k.boxes.push([
      -1.2,
      1.05 + d * 0.99,
      islandZ + side * (0.14 + d * 0.14),
      0.075,
      0.46,
      0.055,
      b % 2 === 0 ? '#f4f3ef' : '#c93026',
      0,
      -side * 0.14,
    ])
  }
  // Pedestrian canopy, twin posts, card readers and lane dividers.
  const mid = (inner - (side * width) / 2) / 2
  k.slab([0, mid, 5.08, 3.92], edge, 3.04, 0.3)
  k.slab([0, mid, 5.26, 4.03], steel, 3.17, 0.14)
  k.slab([0, mid, 4.94, 3.76], '#a6a29a', 3.21, 0.04)
  for (const x of [-1.94, 1.94]) {
    addColumn(k, x, 1.52, inner + side * 0.22, 0.42, 2.96, { color: limestone, baseColor: steel })
    k.boxes.push([x * 0.56, 2.87, mid, 0.87, 0.06, 0.21, night ? '#fff3be' : '#ebe8df'])
  }
  for (let i = 0; i < 4; i++) {
    const z = inner + side * (0.36 + i * 0.96)
    k.boxes.push([0, 0.64, z, 1.56, 0.99, 0.19, '#b5bfc6'])
    k.boxes.push([0, 1.17, z, 1.6, 0.11, 0.2, trim])
    // Brushed-stainless face-recognition turnstile reader columns & green LED status indicators
    for (const x of [-0.63, 0.63]) {
      k.boxes.push([x, 1.235, z, 0.17, 0.035, 0.14, '#49dfa0'])
      k.boxes.push([x, 1.38, z, 0.12, 0.26, 0.09, '#d6dde2'])
      k.boxes.push([x, 1.44, z, 0.09, 0.12, 0.11, '#26313c'])
    }
  }
  return k
}

interface Props {
  side: number
  isNight: boolean
  enableLighting: boolean
}
export function GuardhousePavilion({ side, isNight }: Props) {
  const details = useMemo(() => fitOut(side, isNight), [side, isNight])
  const sign = useMemo(() => textureService.getSignBoard(WEST_GATE_CONFIG.policeSignText, 1280, 156, 49), [])
  const stone = useMemo(() => textureService.getGraniteBlock(2, 2).map, [])
  return (
    <group position={[0, 0, side * pavilionZ]}>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[depth, 4.72, width]} />
        <meshStandardMaterial map={stone} color="#fff9ea" roughness={0.84} />
      </mesh>
      {/* Two-tier blue glazed-tile hip roof with curved slopes and upturned eave corners (per 01_west_gate photos) */}
      <group>
        {/* Wide lower skirt roof */}
        <PitchedRoof
          x={0}
          z={0}
          y={roofBase}
          w={8.0}
          d={8.0}
          rise={0.8}
          run={1.9}
          color="#3f5d80"
          curve={1.2}
          upturn={0.28}
        />
        {/* Dark recessed clerestory / attic band between the two roof tiers */}
        <mesh position={[0, roofBase + 1.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.25, 0.48, 4.25]} />
          <meshStandardMaterial color="#3b4553" roughness={0.72} metalness={0.12} />
        </mesh>
        {/* Upper hipped roof cap */}
        <PitchedRoof
          x={0}
          z={0}
          y={roofBase + 1.28}
          w={5.45}
          d={5.45}
          rise={1.12}
          run={2.65}
          color="#45668d"
          curve={1.18}
          upturn={0.22}
        />
      </group>
      <SiteKit kit={details} />
      {side > 0 &&
        sides.map((s) => (
          <mesh key={s} position={[s * (front + 0.06), 4.32, 0]} rotation={[0, s * quarterTurn, 0]}>
            <planeGeometry args={[5.34, 0.72]} />
            <meshBasicMaterial map={sign} />
          </mesh>
        ))}
    </group>
  )
}
