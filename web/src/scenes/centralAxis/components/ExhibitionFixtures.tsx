import { useMemo } from 'react'
import { CanvasTexture, CylinderGeometry, DoubleSide, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Shape, ShapeGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Point } from '../../../config/sitePlan'
import { terrainService } from '../../../service/terrainService'

// The local exhibit paving is made of roughly metre-long slabs in eight offset courses.
export function exhibitionGraniteTexture() {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const rh = size / 8
  ctx.fillStyle = '#626761'
  ctx.fillRect(0, 0, size, size)
  let seed = 61463
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const rowWidths = [[278, 242, 260, 244], [242, 298, 238, 246], [284, 218, 302, 220], [250, 278, 226, 270]]
  for (let r = 0; r < 8; r++) {
    const yy = r * rh
    let x = r % 2 ? -120 : -8 * (r % 3)
    for (let t = 0; t < 4; t++) {
      const width = rowWidths[r % 4][t]
      const dark = (r * 5 + t * 3) % 17 === 0
      const v = dark ? 145 + Math.floor(rand() * 20) : 199 + Math.floor(rand() * 25)
      const tile = document.createElement('canvas')
      tile.width = width
      tile.height = rh
      const q = tile.getContext('2d')!
      q.fillStyle = '#6f726d'
      q.fillRect(0, 0, width, rh)
      const shade = q.createLinearGradient(0, 0, width, rh)
      shade.addColorStop(0, `rgb(${v + 3},${v + 5},${v + 2})`)
      shade.addColorStop(1, `rgb(${v - 6},${v - 3},${v - 6})`)
      q.fillStyle = shade
      q.fillRect(2, 2, width - 4, rh - 4)
      for (let n = 0; n < 540; n++) {
        const tone = v + (rand() < .45 ? 23 : -28)
        q.fillStyle = `rgba(${tone},${tone},${tone},${0.12 + rand() * 0.28})`
        q.fillRect(3 + rand() * (width - 7), 3 + rand() * (rh - 7), .7 + rand() * 1.7, .7 + rand() * 1.4)
      }
      for (const off of [-size, 0, size]) ctx.drawImage(tile, x + off, yy)
      x += width
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

export function exhibitionBorderTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#4a4c49'
  ctx.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i ? '#777a76' : '#6b716b'
    ctx.fillRect(i * 128 + 4, 4, 120, 120)
    ctx.strokeStyle = '#969a92'
    ctx.lineWidth = 2
    ctx.strokeRect(i * 128 + 6, 6, 116, 116)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

export function exhibitionPavingGeometry(points: Point[], yaw: number, origin: Point, level = .156) {
  const shape = new Shape()
  shape.moveTo(points[0][0], -points[0][1])
  for (const [x, z] of points.slice(1)) shape.lineTo(x, -z)
  shape.closePath()
  const geo = new ShapeGeometry(shape, 1)
  geo.rotateX(-Math.PI / 2)
  const positions = geo.attributes.position
  const uv = geo.attributes.uv
  const c = Math.cos(yaw), s = Math.sin(yaw)
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) - origin[0], z = positions.getZ(i) - origin[1]
    positions.setY(i, level)
    uv.setXY(i, (x * s + z * c) / 3.25, (x * c - z * s) / 3.25)
  }
  geo.computeVertexNormals()
  return geo
}

export function ExhibitBrickBorder({ start, end, texture, width = .19 }: { start: Point; end: Point; texture: CanvasTexture; width?: number }) {
  const dx = end[0] - start[0], dz = end[1] - start[1]
  const length = Math.hypot(dx, dz)
  const yaw = Math.atan2(-dz, dx)
  const geo = useMemo(() => {
    const g = new PlaneGeometry(length, width)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * length / .38)
    return g
  }, [length, width])
  return (
    <group position={[(start[0] + end[0]) / 2, .164, (start[1] + end[1]) / 2]} rotation={[0, yaw, 0]}>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial map={texture} roughness={.91} />
      </mesh>
    </group>
  )
}

// A small dark-red emblem and restrained text sit on the satin gray curved display.
function boardTexture(title: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const ctx = c.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 512, 0)
  gradient.addColorStop(0, '#9b9fa0')
  gradient.addColorStop(.40, '#bec1c0')
  gradient.addColorStop(1, '#a9adae')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 1024)
  ctx.fillStyle = 'rgba(255,255,255,.04)'
  for (let y = 0; y < 1024; y += 5) ctx.fillRect(0, y, 512, 1)
  ctx.save()
  ctx.translate(105, 124)
  ctx.strokeStyle = '#852125'
  ctx.fillStyle = '#852125'
  ctx.lineWidth = 20
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, 39, -.25, 2.42)
  ctx.stroke()
  ctx.save()
  ctx.rotate(-.63)
  ctx.fillRect(-10, -42, 19, 74)
  ctx.fillRect(-31, -50, 61, 20)
  ctx.restore()
  ctx.restore()
  ctx.fillStyle = '#383d40'
  ctx.font = 'bold 25px "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('中国共产党人精神谱系', 165, 105)
  ctx.font = 'bold 37px "Microsoft YaHei", sans-serif'
  ctx.fillText(title, 53, 269)
  // Monochrome editorial image silhouettes, not actual archival photos.
  for (let i = 0; i < 2; i++) {
    const x = 54 + i * 210
    ctx.fillStyle = '#e0e1dd'
    ctx.fillRect(x, 470, 185, 116)
    ctx.fillStyle = '#8c9291'
    ctx.fillRect(x + 7, 477, 171, 102)
    ctx.fillStyle = '#3d4241'
    ctx.beginPath()
    ctx.moveTo(x + 8, 572)
    ctx.lineTo(x + 45, 519)
    ctx.lineTo(x + 83, 561)
    ctx.lineTo(x + 126, 500)
    ctx.lineTo(x + 177, 568)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#4b5051'
  for (let i = 0; i < 6; i++) ctx.fillRect(56, 676 + 31 * i, 380 - (i % 3) * 41, 5)
  for (let i = 0; i < 3; i++) ctx.fillRect(56, 885 + i * 30, 320 - i * 27, 4)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 6
  return tex
}

export function ExhibitionBoard({ pos: [x,z], yaw, title }: {pos: Point; yaw: number; title: string}) {
  const y = terrainService.getHeight(x,z) + .145
  const texture = useMemo(() => boardTexture(title), [title])
  const panel = useMemo(() => new CylinderGeometry(1.24, 1.24, 1.68, 20, 1, true, -.30, .60), [])
  const back = useMemo(() => new RoundedBoxGeometry(.74, 1.7, .09, 3, .025), [])
  const spine = useMemo(() => new RoundedBoxGeometry(.16, 1.92, .20, 3, .018), [])
  const cap = useMemo(() => new RoundedBoxGeometry(.69, .16, .20, 3, .018), [])
  return (
    <group position={[x, y, z]} rotation={[0,yaw,0]}>
      <mesh position={[-.025,.025,-.015]} castShadow receiveShadow>
        <boxGeometry args={[.90,.05,.37]} />
        <meshStandardMaterial color="#767b78" roughness={.86} />
      </mesh>
      <mesh geometry={spine} position={[-.40,.96,-.02]} castShadow receiveShadow>
        <meshStandardMaterial color="#8d1721" roughness={.49} metalness={.20} />
      </mesh>
      <mesh geometry={cap} position={[-.13,1.84,-.02]} castShadow receiveShadow>
        <meshStandardMaterial color="#8d1721" roughness={.49} metalness={.20} />
      </mesh>
      <mesh geometry={back} position={[.045,.88,.045]} castShadow receiveShadow>
        <meshStandardMaterial color="#969c9b" roughness={.58} metalness={.18} />
      </mesh>
      <mesh geometry={panel} position={[.045,.88,-1.24+.151]} receiveShadow castShadow>
        <meshStandardMaterial map={texture} roughness={.56} metalness={.19} side={DoubleSide} />
      </mesh>
      <mesh position={[.045,.10,.12]} receiveShadow>
        <boxGeometry args={[.73,.035,.035]} />
        <meshStandardMaterial color="#858986" roughness={.6} />
      </mesh>
    </group>
  )
}

export function exhibitionLanternTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 1024
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#d0bc7c'
  ctx.fillRect(0, 0, 128, 1024)
  ctx.strokeStyle = '#32332e'
  ctx.lineWidth = 7
  for (let y = -30; y < 1060; y += 44) {
    ctx.beginPath()
    ctx.moveTo(12,y)
    ctx.lineTo(64,y+32)
    ctx.lineTo(116,y)
    ctx.stroke()
  }
  ctx.lineWidth = 11
  ctx.strokeRect(5,5,118,1014)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function ExhibitionLantern({ pos: [x,z], yaw, texture }: {pos: Point; yaw: number; texture: CanvasTexture}) {
  const y = terrainService.getHeight(x,z) + .15
  return (
    <group position={[x,y,z]} rotation={[0,yaw,0]}>
      <mesh position={[0,.04,0]} castShadow receiveShadow><boxGeometry args={[.34,.08,.34]} /><meshStandardMaterial color="#8a8d8a" roughness={.88} /></mesh>
      <mesh position={[0,.42,0]} castShadow receiveShadow><boxGeometry args={[.24,.76,.24]} /><meshStandardMaterial color="#c6c9c6" roughness={.68} /></mesh>
      <mesh position={[0,1.95,0]} castShadow receiveShadow><boxGeometry args={[.205,2.25,.205]} /><meshStandardMaterial map={texture} roughness={.48} /></mesh>
      <mesh position={[0,3.10,0]} castShadow><boxGeometry args={[.26,.055,.26]} /><meshStandardMaterial color="#2c3030" roughness={.56} /></mesh>
    </group>
  )
}
