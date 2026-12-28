import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { avenueHeight } from '../../../config/westGrade'

const kit = new Kit()
const pole = '#d5d9d6',
  blue = '#18417d'
const base = (x: number) => avenueHeight(x) + 0.245
const way = 132.78
kit.boxes.push([way, base(way) + 1.96, -108.7, 0.093, 3.92, 0.093, blue])
kit.boxes.push([122, base(122) + 1.55, -108.8, 0.084, 3.1, 0.084, '#888785'])
// Pair of cameras on a crossarm, with equipment cabinet and cable conduit.
for (const x of [135, 174]) {
  const y = base(x)
  kit.boxes.push([x, y + 2.61, -108.45, 0.145, 5.22, 0.145, pole])
  kit.boxes.push([x, y + 4.63, -108.45, 1.35, 0.12, 0.13, pole])
  kit.boxes.push([x, y + 3.96, -108.67, 0.49, 0.79, 0.33, '#a4aaa8'])
  for (const s of [-1, 1]) {
    kit.boxes.push([x + s * 0.66, y + 4.78, -108.38, 0.67, 0.21, 0.24, '#d5d8d3', s * 0.28])
    kit.boxes.push([x + s * 0.96, y + 4.78, -108.29, 0.041, 0.16, 0.18, '#26353e', s * 0.28])
  }
}
const panels = [
  {
    label: '人防工程  〉',
    x: 122,
    y: base(122) + 2.86,
    z: -108.72,
    w: 1.54,
    h: 0.53,
    background: '#dd8747',
    ink: 'white',
  },
  ...['梦立方  ›', '食堂  ›', '图书馆  ›', '‹  双至大道', '‹  西大门'].map((label, i) => ({
    label,
    x: way + 0.075,
    y: base(way) + 3.65 - i * 0.34,
    z: -108.7 + (i < 3 ? -0.6 : 0.6),
    w: 1.32,
    h: 0.31,
    background: blue,
    ink: 'white',
  })),
]
function lettering({ label, background, ink, w, h }: (typeof panels)[number]) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = background
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + Math.floor(c.height * 0.68) + 'px "Microsoft YaHei",sans-serif'
  ctx.fillText(label, 256, c.height * 0.52, 467)
  const texture = new CanvasTexture(c)
  texture.colorSpace = SRGBColorSpace
  return texture
}
export function AvenueSigns() {
  const maps = useMemo(() => panels.map(lettering), [])
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps])
  return (
    <group>
      <SiteKit kit={kit} />
      {panels.map(({ label, x, y, z, w, h }, i) => (
        <mesh key={label} position={[x, y, z]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[w, h, 0.063]} />
          <meshBasicMaterial map={maps[i]} />
        </mesh>
      ))}
      <group position={[165, avenueHeight(165), -109.28]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.154, 0.17, 0.78, 12]} />
          <meshStandardMaterial color="#b33429" />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <sphereGeometry args={[0.215, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#be3927" />
        </mesh>
        <mesh position={[0, 0.51, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.086, 0.086, 0.6, 12]} />
          <meshStandardMaterial color="#97281f" />
        </mesh>
        <mesh position={[0, 1.04, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.108, 6]} />
          <meshStandardMaterial color="#802621" />
        </mesh>
      </group>
    </group>
  )
}
