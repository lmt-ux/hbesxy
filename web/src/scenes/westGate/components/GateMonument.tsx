import { FlowerBeds, type Posy } from '../../../engine/schoolKit/FlowerBeds'
import { useEffect, useMemo } from 'react'
import { Shape, CanvasTexture, SRGBColorSpace, Vector2 } from 'three'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { textureService } from '../../../service/textureService'
import { gate, arc, polar, quarterTurn, segments } from '../gatePlan'

const radius = gate.inner - gate.wallWidth
function course(r0: number, r1: number, angle: number, base: number, height: number) {
  const shape = new Shape()
  const points = [...arc(r0, -angle, angle), ...arc(r1, angle, -angle)]
  points.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
  shape.closePath()
  return {
    shape,
    base,
    settings: {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 36,
    },
  }
}
const masonry = [
  course(radius, gate.inner, quarterTurn, 0, 0.84),
  course(radius - 0.055, gate.inner + 0.055, quarterTurn, 0.84, 0.09),
  course(radius - 0.11, gate.inner + 0.02, gate.wallAngle, 0.88, 1.02),
  course(radius - 0.18, gate.inner + 0.07, gate.wallAngle, 1.9, 0.11),
  // Sculpted dark-granite bevelled coping crown
  course(radius - 0.22, gate.inner + 0.1, gate.wallAngle, 2.01, 0.065),
]
const seams = new Kit(() => 0)
const border: Posy[] = []
for (let i = -160; i <= 160; i++) {
  const a = i * 0.0097
  const [x, z] = polar(radius - 0.38 + 0.08 * Math.sin(i * 2.4), a)
  border.push([x, 0.095, z, 0.48 + 0.1 * Math.cos(i), i * 2.4])
  const base = Math.abs(a) < gate.wallAngle ? 2.075 : 0.93
  for (let j = 0; j < 3; j++) {
    const [u, v] = polar(radius + 0.27 + j * 0.46, a + 0.004 * Math.sin(j + i))
    seams.foliage.push([
      u,
      base + 0.119 + 0.04 * Math.cos(i * 2.34),
      v,
      0.58,
      0.41 + 0.04 * j,
      0.55,
      ['#467433', '#568638', '#3a6e34', '#6b9634'][(i + 164 + j) % 4],
      i + j * 2.4,
    ])
  }
}
for (let i = -34; i <= 34; i++) {
  const a = i * 0.045
  const [x, z] = polar(radius, a)
  seams.boxes.push([x, 0.45, z, 0.026, 0.79, 0.017, '#b7af9e', -a])
  if (Math.abs(a) < gate.wallAngle) {
    const [u, v] = polar(radius - 0.11, a)
    seams.boxes.push([u, 1.39, v, 0.026, 1, 0.016, '#c9c0b4', -a])
  }
}
for (const f of segments(arc(radius - 0.12, -gate.wallAngle, gate.wallAngle, 36), 0.02))
  seams.slab(f, '#c4bdb1', 1.39, 0.015)
seams.path(
  [
    [-19.8, -12.7],
    [-30, -14],
    [-30, 14],
    [-19.8, 12.7],
  ],
  0.42,
  '#ddd9c7',
  0.123,
)

function calligraphy(letter: string) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.font = 'bold 420px "STXingkai","KaiTi","Kaiti SC",serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  // Rich brushed bronze calligraphy albedo
  const grad = c.createLinearGradient(0, 60, 0, size - 60)
  grad.addColorStop(0, '#6e4c2e')
  grad.addColorStop(0.5, '#4e331c')
  grad.addColorStop(1, '#3b2412')
  c.fillStyle = grad
  c.fillText(letter, size / 2, size / 2 + 8)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 16

  // Generate embossed bevel normal map from alpha stroke silhouette
  const src = c.getImageData(0, 0, size, size).data
  const nCanvas = document.createElement('canvas')
  nCanvas.width = nCanvas.height = size
  const nCtx = nCanvas.getContext('2d')!
  const dst = nCtx.createImageData(size, size)
  const alphaAt = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(size - 1, x))
    const cy = Math.max(0, Math.min(size - 1, y))
    return src[(cy * size + cx) * 4 + 3] / 255
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (alphaAt(x + 2, y) - alphaAt(x - 2, y)) * 4.5
      const dy = (alphaAt(x, y + 2) - alphaAt(x, y - 2)) * 4.5
      const inv = 1 / Math.hypot(dx, dy, 1)
      const idx = (y * size + x) * 4
      dst.data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
      dst.data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255)
      dst.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255)
      dst.data[idx + 3] = 255
    }
  }
  nCtx.putImageData(dst, 0, 0)
  const normalMap = new CanvasTexture(nCanvas)
  normalMap.anisotropy = 16
  return { map, normalMap }
}

const stoneNormalScale = new Vector2(0.85, 0.85)
const bronzeNormalScale = new Vector2(1.4, 1.4)

export function GateMonument() {
  const night = false
  const stone = useMemo(() => textureService.getGraniteBlock(0.4, 0.5, true), [])
  const uplights = useMemo(() => {
    const k = new Kit(() => 0)
    for (const f of segments(arc(radius - 0.18, -gate.wallAngle * 0.92, gate.wallAngle * 0.92, 24), 0.055)) {
      if (night) {
        k.lit.push([f[0], 0.91, f[1], f[2], 0.032, f[3], '#ffdc99', f[4]])
      } else {
        k.boxes.push([f[0], 0.905, f[1], f[2], 0.024, f[3], '#d8d0bd', f[4]])
      }
    }
    return k
  }, [night])
  const letters = useMemo(
    () =>
      Array.from('湖北恩施学院', (char, i) => {
        const angle = (i - 2.5) * 0.107
        const [x, z] = polar(radius - 0.172, angle)
        const { map, normalMap } = calligraphy(char)
        return { char, angle, x, z, map, normalMap }
      }),
    [],
  )
  useEffect(
    () => () =>
      letters.forEach(({ map, normalMap }) => {
        map.dispose()
        normalMap.dispose()
      }),
    [letters],
  )
  return (
    <group>
      {masonry.map(({ shape, base, settings }, i) => (
        <mesh key={i} position={[0, base, 0]} rotation={[-quarterTurn, 0, 0]} castShadow receiveShadow>
          <extrudeGeometry args={[shape, settings]} />
          <meshPhysicalMaterial
            map={i === 4 ? undefined : stone.map}
            normalMap={i === 4 ? undefined : stone.normalMap}
            normalScale={stoneNormalScale}
            roughnessMap={i === 4 ? undefined : stone.roughnessMap}
            color={i === 4 ? '#4d5054' : '#fff4df'}
            roughness={i === 4 ? 0.42 : 0.84}
            clearcoat={i === 4 ? 0.35 : 0}
            clearcoatRoughness={0.28}
          />
        </mesh>
      ))}
      <FlowerBeds items={border} />
      {letters.map(({ char, x, z, angle, map, normalMap }) => (
        <mesh key={char} position={[x, 1.41, z]} rotation={[0, -quarterTurn - angle, 0]} castShadow receiveShadow>
          <planeGeometry args={[1.1, 1.1]} />
          <meshPhysicalMaterial
            map={map}
            normalMap={normalMap}
            normalScale={bronzeNormalScale}
            metalness={0.78}
            roughness={0.28}
            clearcoat={0.48}
            clearcoatRoughness={0.18}
            envMapIntensity={1.65}
            alphaTest={0.38}
            transparent
          />
        </mesh>
      ))}
      <SiteKit kit={seams} />
      <SiteKit kit={uplights} />
    </group>
  )
}
