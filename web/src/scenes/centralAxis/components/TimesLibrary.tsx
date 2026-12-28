import { SouthCourt } from './SouthCourt'
import { NorthPavilions } from './NorthPavilions'
import { LibraryEastFacade } from './LibraryEastFacade'
import { library, mainLibrary } from '../../../config/axisLevels'
import { LibraryTerrace } from './LibraryTerrace'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { LibraryFront } from './LibraryFront'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import { windowBays } from '../../../engine/components/WindowBays'
import { CampusSurface } from '../../../engine/components/CampusSurface'

interface TimesLibraryProps {
  isSelected: boolean
  showLabels: boolean
  isNight: boolean
  onSelect: () => void
}

// Roof, atrium and elevations away from the west entrance.
const details = new Kit()
details.slab([-20, 0, 2.8, 56.8], '#2b3644', 21.52, 0.38)
// Continuous 3D stepped dentil/rafter cornice brackets beneath west & east overhanging eaves
for (let z = -27.2; z <= 27.2; z += 1.15) {
  details.boxes.push([-20.88, 21.12, z, 1.48, 0.24, 0.14, '#252f3b'])
  details.boxes.push([-20.42, 20.92, z, 0.72, 0.18, 0.16, '#343e4c'])
  details.boxes.push([20.88, 21.12, z, 1.48, 0.24, 0.14, '#252f3b'])
}
for (let z = -12; z <= 12; z += 3) details.boxes.push([0, 20, z, 16, 0.16, 0.16, '#acbac0'])
for (let x = -6; x <= 6; x += 3) details.boxes.push([x, 20, 0, 0.16, 0.16, 29, '#acbac0'])
for (const s of [-1, 1]) {
  for (let i = -8; i <= 8; i++) {
    details.boxes.push([2.2 * i, 11.05, s * 27.18, 0.64, 20.85, 0.62, '#e7d7bc'])
  }
}
for (const z of [-21, 21]) details.slab([0, z, 16, 12], '#485873', 21.54, 0.54)
export function TimesLibrary({ isSelected, showLabels, isNight, onSelect }: TimesLibraryProps) {
  const [hovered, setHovered] = useState(false)
  const envelope = useMemo(() => {
    const k = new Kit()
    for (let i = -8; i <= 8; i++) {
      const major = (i + 8) % 3 === 0
      ;(isNight ? k.lit : k.boxes).push([
        i * 2.2,
        10.4,
        -27.61,
        major ? 0.94 : 0.32,
        20.9,
        major ? 0.81 : 0.37,
        isNight ? (major ? '#ce9260' : '#ab7a57') : '#ead6b4',
      ])
    }
    for (let i = -8; i < 8; i++) {
      for (let j = 0; j < 6; j++) {
        const x = i * 2.2,
          y = 1.77 + 3.43 * j
        const lit = isNight && ((i + 9) * 3 + j * 5) % 13 < 4
        ;(lit ? k.lit : k.glass).push([
          x + 1.1,
          y,
          -27.35,
          1.55,
          2.84,
          0.09,
          lit ? (i % 2 ? '#ffdb98' : '#c5e4ef') : '#354c5c',
        ])
        k.boxes.push([x + 1.1, y + 0.52, -27.43, 1.57, 0.085, 0.095, '#49535a'])
        k.boxes.push([x + 1.1, y, -27.43, 0.064, 2.86, 0.085, '#424948'])
      }
    }
    for (const [cx, z, w, d] of mainLibrary) {
      const sides = cx === 242 ? [0, 2, 3] : cx === 270 ? [2, 3] : [z < 0 ? 2 : 3]
      windowBays(
        k,
        [cx - 256, z, w, d],
        21,
        6,
        isNight,
        sides.filter((side) => side !== 3),
      )
    }
    return k
  }, [isNight])

  const emissiveColor = isSelected ? '#3b82f6' : hovered ? '#1d4ed8' : isNight ? '#ed8842' : '#000000'
  const emissiveIntensity = isSelected ? 0.07 : hovered ? 0.08 : isNight ? 0.18 : 0

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <LibraryTerrace night={isNight} />
      <LibraryFront night={isNight} />
      <LibraryEastFacade night={isNight} />
      <NorthPavilions night={isNight} />
      <SouthCourt night={isNight} />
      {/* Library and gallery share the upper stair landing */}
      <group position={[256, library.y, 0]}>
        {/* The west shell starts 4 units in, behind the furnished reading rooms. */}
        {mainLibrary.map(([cx, cz, w, d], idx) => (
          <mesh key={idx} position={[cx - 256 + (cx === 242 ? 2 : 0), 10.5, cz]} castShadow>
            <boxGeometry args={[cx === 242 ? w - 4 : w, 21, d]} />
            <CampusSurface
              id="beige_wall_001"
              color="#d8c098"
              repeat={[w / 4, 5]}
              emissive={emissiveColor}
              intensity={emissiveIntensity}
            />
          </mesh>
        ))}

        {/* Central Glass Skylight Atrium Roof（实拍航拍显示为平整玻璃中庭） */}
        <mesh position={[0, 19.5, 0]}>
          <boxGeometry args={[17, 0.8, 30]} />
          <meshBasicMaterial color="#6084a3" />
        </mesh>

        <SiteKit kit={details} />
        {/* 深挑檐蓝灰屋面：西/东檐口外挑约 3.6 m，南北外挑约 3 m（对照图书馆实拍） */}
        {[-15.2, 15.2].map((x) => (
          <PitchedRoof key={x} x={x} z={0} w={17.6} d={58} y={21.44} rise={2.5} color="#2e4259" />
        ))}
        {[-21.5, 21.5].map((z) => (
          <PitchedRoof key={z} x={0} z={z} w={18.6} d={17} y={21.51} rise={2.3} color="#2e4259" />
        ))}

        <SiteKit kit={envelope} />
      </group>

      {showLabels && (
        <Html zIndexRange={[12, 1]} position={[256, 30, 0]} center style={{ pointerEvents: 'none' }}>
          <div className={`landmark-tag ${isSelected ? 'active' : ''}`}>时光图书馆</div>
        </Html>
      )}
    </group>
  )
}
