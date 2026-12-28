import { CampusSurface } from '../../../engine/components/CampusSurface'
import { useMemo } from 'react'
import { TextureLoader, Shape, SRGBColorSpace } from 'three'
const shape = new Shape()
shape.moveTo(-1.32, 0)
shape.lineTo(-1.49, 0.54)
shape.lineTo(-1.12, 1.56)
shape.lineTo(-0.52, 2.29)
shape.lineTo(0.22, 2.05)
shape.lineTo(1.42, 0.66)
shape.lineTo(1.26, 0)
shape.closePath()
function motto() {
  const tex = new TextureLoader().load('/assets/campus/motto.png')
  tex.colorSpace = SRGBColorSpace
  // Preserve the crest and vertical calligraphy as photographed.
  tex.offset.set(595 / 1080, 83 / 720)
  tex.repeat.set(136 / 1080, 249 / 720)
  return tex
}
export function MottoStone() {
  const map = useMemo(motto, [])
  // Placed cleanly inside the south-west open lawn (clear of the SW diagonal walkway at z≈7.25,
  // NS axis path at x=136, south curb at z=17.8, and nearby bollard lamps).
  return (
    <group position={[121, 0.135, 13.8]} rotation={[0, -0.58, 0]}>
      <mesh castShadow receiveShadow>
        <extrudeGeometry
          args={[shape, { depth: 0.64, bevelThickness: 0.15, bevelSize: 0.13, bevelSegments: 3 }]}
        />
        <CampusSurface id="concrete_pavement" color="#99998a" repeat={[0.54, 0.54]} />
      </mesh>
      <mesh position={[-0.33, 1.04, 0.796]} receiveShadow>
        <planeGeometry args={[0.86, 1.84]} />
        <meshStandardMaterial map={map} roughness={0.86} metalness={0.02} />
      </mesh>
    </group>
  )
}
