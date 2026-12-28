import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { XYZ } from '../../config/planScale'

// Source photos use Chinese sign lettering. Rasterize at high density via
// installed system fonts so a failed external SDF request never suspends campus.
type SignProps = {
  children: string
  position: XYZ
  rotation?: XYZ
  fontSize: number
  color: string
  lineHeight?: number
  maxWidth?: number
}
function lettering(text: string, leading: number) {
  const rows = text.split('\n'),
    size = 128
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d')!
  const font = 'bold ' + size + 'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
  ctx.font = font
  c.width = Math.ceil(Math.max(...rows.map((t) => ctx.measureText(t).width))) + 20
  c.height = Math.ceil(rows.length * size * leading) + 16
  ctx.font = font
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  rows.forEach((t, i) => ctx.fillText(t, c.width / 2, 8 + size * leading * (i + 0.5)))
  const map = new CanvasTexture(c)
  map.anisotropy = 4
  map.colorSpace = SRGBColorSpace
  return { map, w: c.width / size, h: c.height / size }
}
export function CampusSign({
  children,
  position,
  rotation,
  fontSize,
  color,
  lineHeight = 1.08,
  maxWidth = Infinity,
}: SignProps) {
  const { map, w, h } = useMemo(() => lettering(children, lineHeight), [children, lineHeight])
  return (
    <mesh position={position} rotation={rotation} renderOrder={2}>
      <planeGeometry args={[Math.min(w * fontSize, maxWidth), h * fontSize]} />
      <meshBasicMaterial
        map={map}
        color={color}
        toneMapped={false}
        transparent
        depthWrite={false}
        alphaTest={0.1}
      />
    </mesh>
  )
}
