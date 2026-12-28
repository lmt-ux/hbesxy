import { routeNetwork } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import { surface } from '../../../service/landscapeGeometry'
import type { Point } from '../../../config/sitePlan'
import { FlowerBeds, type Posy } from '../../../engine/schoolKit/FlowerBeds'
import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { terrainService } from '../../../service/terrainService'
import { SundialPaving } from './SundialPaving'
import { WestPlazaSteps } from './WestPlazaSteps'
import { MottoStone } from './MottoStone'

const k = new Kit()
const flowers: Posy[] = []
const plazaTrees: Plant[] = []
// Form one inlaid path around the dial, clipping away the circular plinth.
const spokes: Point[][] = [
  [
    [136, -30],
    [136, 30],
  ],
  [
    [136, 0],
    [184, 0],
  ],
]
for (const s of [-1, 1]) {
  const dx = 41 * Math.cos(0.45),
    dz = 41 * Math.sin(0.45) * s
  spokes.push([
    [136 - dx, -dz],
    [136 + dx, dz],
  ])
}
const [joined] = routeNetwork(
  spokes.map((points, i) => ({ points, color: '#d9d6c9', width: [4.25, 2.63, 1.86, 1.86][i], lift: 0.163 })),
  () => 0,
)
const dialEdge = Array.from(
  { length: 96 },
  (_, i): Point => [136 + 10.75 * Math.cos((i * Math.PI) / 48), 10.75 * Math.sin((i * Math.PI) / 48)],
)
const stonework = surface(clip('difference', joined.plan, [dialEdge]), () => 0.163, Infinity)
joined.geometry.dispose()
for (const side of [-1, 1]) {
  k.turf.push([136, 0.11, side * 22, 76, 0.1, 4.4, '#5e863f'])
  for (const [ti, x] of [103, 111, 119, 127, 145, 153, 161, 169].entries()) {
    plazaTrees.push([
      x,
      terrainService.getHeight(x, side * 22),
      side * 22,
      7.6 + 0.9 * Math.sin(ti * 2.3 + side),
      4.4 + 0.5 * Math.cos(ti * 1.7 + side),
      ti * 1.9 + side,
    ])
    for (const a of [0, 2.1, 4.2])
      k.boxes.push([
        x + 0.47 * Math.sin(a),
        1.31,
        side * 22 + 0.47 * Math.cos(a),
        0.057,
        0.06,
        2.6,
        '#94795b',
        a,
        1.14,
      ])
  }
  for (const x of [99, 111, 127, 145, 161, 173])
    for (const z of [side * 17.5, side * (0.46 * Math.abs(x - 136) - 1.44)]) {
      k.boxes.push([x, 0.55, z, 0.16, 0.81, 0.16, '#393b3d'])
      k.boxes.push([x, 0.81, z, 0.17, 0.19, 0.17, '#ffe8b6'])
    }
  for (const x of [118, 154]) {
    k.turf.push([x, 0.112, side * 28, 12, 0.065, 2.4, '#557832'])
    for (let j = -16; j <= 16; j++) {
      k.foliage.push([
        x + j * 0.35,
        0.41,
        side * 28,
        0.8,
        0.7,
        1.42,
        j % 2 ? '#527839' : '#3c632e',
        0.12 * Math.sin(j),
      ])
      for (const s of [1, -1])
        flowers.push([x + j * 0.35, 0.14, side * 28 + 0.93 * s, 0.5 + 0.08 * Math.sin(j), j * 2.3])
    }
  }
}
// 对照卫星图与实拍图（经授权的现场参考资料）：
// 日晷中央 X 形草坪内部完全开阔无树，行道树仅分布在南北两侧外缘（z = ±22）沿至精楼/至善楼步道旁。
function dialTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 1536
  const ctx = c.getContext('2d')!
  ctx.translate(768, 768)
  ctx.fillStyle = '#c4bfb3'
  ctx.fillRect(-768, -768, 1536, 1536)
  function circle(r: number, color: string, w: number) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, 2 * Math.PI)
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.stroke()
  }
  for (let i = 0; i < 72; i++) {
    ctx.rotate(Math.PI / 36)
    ctx.fillStyle = '#aba89f'
    ctx.fillRect(-1, 0, 2, 768)
    ctx.fillStyle = '#746f67'
    ctx.fillRect(-2, 708, 4, i % 6 === 0 ? 54 : 24)
  }
  for (const r of [255, 328, 489, 682, 743, 763]) circle(r, '#857e75', r === 489 ? 16 : 5)
  for (const char of '子丑寅卯辰巳午未申酉戌亥') {
    ctx.save()
    ctx.translate(0, -567)
    ctx.fillStyle = '#d4cfc2'
    ctx.beginPath()
    ctx.arc(0, 0, 84, 0, 2 * Math.PI)
    ctx.fill()
    circle(84, '#93887e', 6)
    circle(73, '#a39a90', 2)
    ctx.font = 'bold 84px KaiTi,serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#746b61'
    ctx.fillText(char, 0, 3)
    ctx.restore()
    ctx.rotate(Math.PI / 6)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}
// Locally generated geometry: no third-party reconstruction or runtime model is required.
function SundialObelisk() {
  return (
    <group position={[0, 0.18, 0]}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.15, 3.4, 0.48, 64]} />
        <meshStandardMaterial color="#b9b2a5" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.55, 2.72, 0.4, 64]} />
        <meshStandardMaterial color="#c0bac2" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.55, 2.6]} />
        <meshStandardMaterial color="#b5ada1" roughness={0.82} />
      </mesh>
      <mesh position={[0, 8.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.64, 1.02, 14.1, 4]} />
        <meshStandardMaterial color="#c6bdb0" roughness={0.76} />
      </mesh>
      <mesh position={[0, 16.63, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.64, 1.95, 4]} />
        <meshStandardMaterial color="#c6bdb0" roughness={0.76} />
      </mesh>
    </group>
  )
}
export function SundialPlaza({ night = false }: { night?: boolean }) {
  const map = useMemo(dialTexture, [])
  return (
    <group>
      <WestPlazaSteps />
      <SiteKit kit={k} />
      <FlowerBeds items={flowers} />
      <TreeStand plants={plazaTrees} species="Ash Small" />
      <MottoStone />
      <SundialPaving night={night}/>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[136, 0.14, 0]} receiveShadow>
        <planeGeometry args={[74, 35.6]} />
        <CampusSurface id="grass_ground" repeat={[42, 20.2]} color="#4f7b31" />
      </mesh>
      <mesh geometry={stonework} receiveShadow>
        <CampusSurface id="large_square_paving" color="#d8d6ca" repeat={[0.34, 0.34]} />
      </mesh>
      <group position={[136, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.201, 0]} receiveShadow>
          <circleGeometry args={[10.75, 96]} />
          <meshStandardMaterial map={map} />
        </mesh>
        {/* Brushed bronze outer dial rim & 12 cardinal hour tick markers */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.214, 0]} receiveShadow>
          <ringGeometry args={[10.62, 10.94, 96]} />
          <meshStandardMaterial color="#8d6e42" metalness={0.72} roughness={0.34} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6
          return (
            <mesh key={i} position={[Math.sin(a) * 10.22, 0.216, Math.cos(a) * 10.22]} rotation={[0, a, 0]}>
              <boxGeometry args={[i % 3 === 0 ? 0.18 : 0.1, 0.035, i % 3 === 0 ? 0.85 : 0.56]} />
              <meshStandardMaterial color="#7e6036" metalness={0.76} roughness={0.32} />
            </mesh>
          )
        })}
        <SundialObelisk />
        {night && (
          <mesh position={[0, 0.205, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[6.3, 6.55, 64]} />
            <meshBasicMaterial color="#ffcf75" />
          </mesh>
        )}
      </group>
    </group>
  )
}
