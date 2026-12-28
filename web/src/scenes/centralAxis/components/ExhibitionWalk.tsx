import { useMemo } from 'react'
import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { exhibit, exhibitYaw, exhibitPoint, type Point } from '../../../config/sitePlan'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { terrainService } from '../../../service/terrainService'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

const { halfWidth, dx, dz } = exhibit
const length = Math.hypot(dx, dz)

// Flush light-grey rectangular running-bond granite paving matching real video (00:02–00:24)
function createWalkGraniteTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#cccdc7'
  ctx.fillRect(0, 0, 512, 512)

  const rows = 16
  const cols = 4
  const rh = 512 / rows
  const cw = 512 / cols
  let seed = 613
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5)
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + shift
      const y = r * rh
      const v = 196 + Math.floor((rand() - 0.5) * 24)
      ctx.fillStyle = `rgb(${v},${v + 1},${v - 2})`
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4)
      for (let s = 0; s < 10; s++) {
        const sv = v + (rand() > 0.5 ? 14 : -18)
        ctx.fillStyle = `rgba(${sv},${sv},${sv},0.4)`
        ctx.fillRect(x + 3 + rand() * (cw - 6), y + 3 + rand() * (rh - 6), 2, 2)
      }
    }
    ctx.fillStyle = '#979994'
    ctx.fillRect(0, r * rh, 512, 2)
  }

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

// Curved brushed-silver "中国共产党人精神谱系" Spirit Totem face texture (Video 00:03–00:19)
function createWalkSpiritTexture(title: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const ctx = c.getContext('2d')!

  const g = ctx.createLinearGradient(0, 0, 512, 0)
  g.addColorStop(0, '#8d8f94')
  g.addColorStop(0.38, '#c5c7cc')
  g.addColorStop(0.75, '#a8aaaf')
  g.addColorStop(1, '#82848a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 1024)

  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (let y = 0; y < 1024; y += 6) ctx.fillRect(0, y, 512, 2)

  // Header subtitle
  ctx.fillStyle = '#5a2224'
  ctx.font = 'bold 26px "SimHei", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('中国共产党人精神谱系', 256, 86)

  // Golden embossed vertical spirit title (matches Video 00:03, 00:05, 00:13)
  ctx.fillStyle = '#d4b36a'
  ctx.strokeStyle = '#735a2a'
  ctx.lineWidth = 3
  ctx.font = 'bold 54px "SimHei", "Microsoft YaHei", sans-serif'
  const chars = Array.from(title)
  const col1 = chars.slice(0, 4)
  const col2 = chars.slice(4)
  col1.forEach((ch, idx) => {
    ctx.strokeText(ch, 212, 178 + idx * 66)
    ctx.fillText(ch, 212, 178 + idx * 66)
  })
  col2.forEach((ch, idx) => {
    ctx.strokeText(ch, 294, 178 + idx * 66)
    ctx.fillText(ch, 294, 178 + idx * 66)
  })

  // Archival B&W photo plate
  ctx.fillStyle = '#ececee'
  ctx.fillRect(102, 475, 308, 174)
  ctx.fillStyle = '#474b4f'
  ctx.fillRect(112, 485, 288, 154)
  ctx.fillStyle = '#9ca2a8'
  ctx.beginPath()
  ctx.moveTo(112, 622)
  ctx.lineTo(195, 535)
  ctx.lineTo(286, 588)
  ctx.lineTo(400, 522)
  ctx.lineTo(400, 639)
  ctx.lineTo(112, 639)
  ctx.closePath()
  ctx.fill()

  // Audio guide headphone/QR icon + descriptive text
  ctx.strokeStyle = '#3c3e45'
  ctx.lineWidth = 4
  ctx.strokeRect(126, 696, 62, 62)
  ctx.fillStyle = '#3c3e45'
  ctx.fillRect(138, 708, 18, 18)
  ctx.fillRect(162, 732, 16, 16)
  for (let r = 0; r < 5; r++) {
    ctx.fillRect(210, 702 + r * 14, 178 - (r % 2) * 28, 6)
  }

  // Lower rows of circular perforations
  ctx.fillStyle = '#26282e'
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 11; col++) {
      ctx.beginPath()
      ctx.arc(54 + col * 40, 845 + row * 34, 6.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Backlit diamond-chevron lantern lattice texture (Video 00:02, 00:06, 00:15–00:18)
function createCorridorLanternTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 1024
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#e8e1be'
  ctx.fillRect(0, 0, 256, 1024)
  ctx.strokeStyle = '#2d3236'
  ctx.lineWidth = 10
  const step = 64
  for (let y = -step; y <= 1024 + step; y += step) {
    ctx.beginPath()
    ctx.moveTo(16, y)
    ctx.lineTo(128, y + step * 0.72)
    ctx.lineTo(240, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(16, y + step * 0.5)
    ctx.lineTo(128, y + step * 1.22)
    ctx.lineTo(240, y + step * 0.5)
    ctx.stroke()
  }
  ctx.lineWidth = 22
  ctx.strokeRect(11, 11, 234, 1002)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// 5 additional curved Spirit Totems along the walkway (the other 4 NW totems are rendered from
// outerDisplayTotems in ZhijingOuterZone.tsx so all 9 form one seamless corridor matching Video 00:02–00:19)
const walkTotems: { pos: Point; yaw: number; title: string }[] = [
  // Right (SE) side in front of NW Annex lawn (Video 00:02–00:13)
  { pos: exhibitPoint(13.5, 5.15), yaw: exhibitYaw + Math.PI, title: '伟大建党精神' },
  { pos: exhibitPoint(22.0, 5.15), yaw: exhibitYaw + Math.PI, title: '井冈山精神' },
  { pos: exhibitPoint(30.5, 5.15), yaw: exhibitYaw + Math.PI, title: '抗美援朝精神' },
  // Left (NW) side continuation past the 4 outerDisplayTotems toward roundabout (Video 00:17–00:19)
  { pos: exhibitPoint(60.5, -5.15), yaw: exhibitYaw, title: '两弹一星精神' },
  { pos: exhibitPoint(68.5, -5.15), yaw: exhibitYaw, title: '脱贫攻坚精神' },
]

// Patterned courtyard lantern light columns lining both sides of the diagonal walkway (Video 00:06, 00:15–00:23)
const corridorLanterns: Point[] = [
  exhibitPoint(7.0, -4.65),
  exhibitPoint(24.6, -4.65),
  exhibitPoint(40.5, -4.65),
  exhibitPoint(56.5, -4.65),
  exhibitPoint(72.5, -4.65),
  exhibitPoint(7.0, 4.65),
  exhibitPoint(45.2, 4.65),
]

function buildWalkKit() {
  const k = new Kit()
  const bedTrees: Plant[] = []

  // 1) Sleek flush pale-granite border bands along both walkway edges (trimmed cleanly at SW & NE junctions)
  const borderLen = length - 0.12
  for (const s of [-1, 1]) {
    k.slab(
      [...exhibitPoint(0.12 + borderLen / 2, s * (halfWidth + 0.08)), borderLen, 0.24, exhibitYaw],
      '#d5d6d0',
      0.16,
      0.04,
    )
  }

  // 2) Two flush rectangular utility covers embedded in the granite walkway beside the pergola (Video 00:06–00:07)
  for (const [u, v, w, d] of [
    [16.2, -0.65, 1.35, 0.88],
    [17.9, 0.45, 0.92, 0.72],
  ] as const) {
    const [mx, mz] = exhibitPoint(u, v)
    k.slab([mx, mz, w, d, exhibitYaw], '#6e716d', 0.162, 0.018)
    k.slab([mx, mz, w - 0.14, d - 0.14, exhibitYaw], '#898b86', 0.166, 0.014)
  }

  // 3) Crimson backplates, Party emblem badge & bases for the 5 walkway Spirit Totems (Video 00:03–00:19)
  for (const {
    pos: [tx, tz],
    yaw,
  } of walkTotems) {
    const ty = terrainService.getHeight(tx, tz) + 0.12
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    // Flush base pad
    k.boxes.push([tx, ty + 0.04, tz, 0.74, 0.08, 0.36, '#4c4e54', yaw])
    // Protruding crimson vertical backplate fin (taller than silver cylinder, shifted slightly left/back)
    k.boxes.push([tx - 0.1 * s - 0.12 * c, ty + 1.24, tz - 0.1 * c + 0.12 * s, 0.68, 2.44, 0.09, '#982226', yaw])
    // Golden Party emblem accent on upper exposed crimson corner
    k.boxes.push([tx - 0.04 * s - 0.28 * c, ty + 2.26, tz - 0.04 * c + 0.28 * s, 0.14, 0.14, 0.11, '#d8b45c', yaw])
  }

  // 4) Narrow straight dark-grey stone shortcut path across the SE lawn to NW Annex west entrance (Video 00:11–00:12)
  {
    const start = exhibitPoint(16.2, halfWidth + 0.1)
    const end: Point = [222.2, -37.2]
    const sdx = end[0] - start[0]
    const sdz = end[1] - start[1]
    const slen = Math.hypot(sdx, sdz)
    const syaw = Math.atan2(-sdz, sdx)
    const cx = (start[0] + end[0]) / 2
    const cz = (start[1] + end[1]) / 2
    k.pave([cx, cz, slen, 1.38, syaw], '#6d706e', 0.156, 0.04)
    for (const side of [-1, 1]) {
      k.slab(
        [cx + side * 0.72 * Math.sin(syaw), cz + side * 0.72 * Math.cos(syaw), slen, 0.1, syaw],
        '#9ea09b',
        0.16,
        0.04,
      )
    }
  }

  // 5) Lush curved raised granite shrub bed at NW Annex corner beside walkway (Video 00:08–00:10, 00:14, 00:20–00:22)
  // Smooth organic teardrop/arc bed between walkway SE edge (u=35..44, v=4.7) and NW Annex NW corner ([227,-45])
  const bedPts: Point[] = [
    exhibitPoint(35.2, 5.2),
    exhibitPoint(38.0, 4.9),
    exhibitPoint(41.8, 5.1),
    exhibitPoint(44.2, 6.4),
    exhibitPoint(44.0, 9.5),
    exhibitPoint(41.6, 12.2),
    exhibitPoint(38.2, 12.8),
    exhibitPoint(35.0, 11.4),
    exhibitPoint(33.8, 8.2),
  ]
  const curve = new CatmullRomCurve3(bedPts.map(([x, z]) => new Vector3(x, 0, z)), true)
  const samples = 44
  for (let i = 0; i < samples; i++) {
    const p0 = curve.getPointAt(i / samples)
    const p1 = curve.getPointAt((i + 1) / samples)
    const segLen = p0.distanceTo(p1) + 0.04
    const yaw = Math.atan2(-(p1.z - p0.z), p1.x - p0.x)
    const mx = (p0.x + p1.x) / 2
    const mz = (p0.z + p1.z) / 2
    k.boxes.push([mx, 0.24, mz, segLen, 0.19, 0.18, '#a7a8a1', yaw])
    // Lower dark-purple red-tip photinia skirt hugging the inner edge of the curved curb
    if (i % 2 === 0) {
      const cx = exhibitPoint(39.0, 8.6)[0]
      const cz = exhibitPoint(39.0, 8.6)[1]
      const ix = mx + (cx - mx) * 0.2
      const iz = mz + (cz - mz) * 0.2
      k.foliage.push([ix, 0.56, iz, 0.78, 0.58, 0.76, i % 4 === 0 ? '#542d30' : '#462629', i])
    }
  }
  // Rounded clipped dark-green holly/boxwood domes inside the curved shrub bed (Video 00:14, 00:20–00:22)
  for (const [idx, [u, v, r]] of [
    [37.2, 6.8, 1.25],
    [40.4, 6.7, 1.32],
    [42.5, 8.5, 1.22],
    [39.8, 10.6, 1.28],
    [36.6, 9.8, 1.18],
    [38.8, 8.6, 1.38],
  ].entries()) {
    const [sx, sz] = exhibitPoint(u, v)
    k.foliage.push([sx, 0.34 + r * 0.62, sz, r * 1.05, r * 0.88, r * 1.05, idx % 2 ? '#345227' : '#3f612f', idx])
    for (let j = 0; j < 5; j++) {
      const a = (j * Math.PI * 2) / 5 + idx
      k.foliage.push([
        sx + Math.cos(a) * r * 0.42,
        0.34 + r * 0.75,
        sz + Math.sin(a) * r * 0.42,
        r * 0.54,
        r * 0.46,
        r * 0.54,
        j % 2 ? '#496b35' : '#2e4a22',
        a,
      ])
    }
  }
  // Two graceful deciduous trees rising out of the curved shrub bed (Video 00:14, 00:21)
  for (const [idx, [u, v, h]] of [
    [38.6, 8.4, 7.6],
    [41.6, 9.8, 6.8],
  ].entries()) {
    const [tx, tz] = exhibitPoint(u, v)
    bedTrees.push([tx, 0.32, tz, h, 3.8, idx * 2.1 + 1])
  }

  // Smooth mounded turf cap for the curved shrub bed
  const shape = new Shape()
  const cPts = curve.getPoints(44)
  shape.moveTo(cPts[0].x, -cPts[0].z)
  for (let i = 1; i < cPts.length; i++) shape.lineTo(cPts[i].x, -cPts[i].z)
  shape.closePath()
  const bedTurfGeo = new ShapeGeometry(shape, 1)
  bedTurfGeo.rotateX(-Math.PI / 2)
  const pos = bedTurfGeo.attributes.position
  const [bcx, bcz] = exhibitPoint(39.0, 8.6)
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i)
    const pz = pos.getZ(i)
    const d = Math.hypot((px - bcx) / 5.5, (pz - bcz) / 5.5)
    pos.setY(i, 0.3 + 0.14 * Math.max(0, 1 - d * d))
  }
  bedTurfGeo.computeVertexNormals()

  // Flush mitered granite promenade polygon: aligns squarely to East Road sidewalk (x=188) and
  // Library West Forecourt north edge (z=-28) so zero green gap appears at the SW junction.
  const walkShape = new Shape()
  const [neLeftX, neLeftZ] = exhibitPoint(length, -halfWidth)
  const [neRightX, neRightZ] = exhibitPoint(length, halfWidth)
  walkShape.moveTo(188.0, 34.01)
  walkShape.lineTo(188.0, 28.0)
  walkShape.lineTo(194.01, 28.0)
  walkShape.lineTo(neRightX, -neRightZ)
  walkShape.lineTo(neLeftX, -neLeftZ)
  walkShape.closePath()
  const walkGeo = new ShapeGeometry(walkShape, 1)
  walkGeo.rotateX(-Math.PI / 2)
  const wp = walkGeo.attributes.position
  const wuv = walkGeo.attributes.uv
  const cYaw = Math.cos(exhibitYaw)
  const sYaw = Math.sin(exhibitYaw)
  for (let i = 0; i < wp.count; i++) {
    const px = wp.getX(i)
    const pz = wp.getZ(i)
    wp.setY(i, 0.155)
    // Project onto walkway frame (u along walkway, v across walkway) so courses run horizontally across path
    const rx = px - exhibit.x
    const rz = pz - exhibit.z
    const u = rx * cYaw - rz * sYaw
    const v = rx * sYaw + rz * cYaw
    wuv.setXY(i, v * 0.36, u * 0.36)
  }
  walkGeo.computeVertexNormals()

  return { k, bedTrees, bedTurfGeo, walkGeo }
}

export function ExhibitionWalk() {
  const { k, bedTrees, bedTurfGeo, walkGeo } = useMemo(() => buildWalkKit(), [])
  const graniteTex = useMemo(() => createWalkGraniteTexture(), [])
  const lanternTex = useMemo(() => createCorridorLanternTexture(), [])
  const totemGeo = useMemo(
    () => new CylinderGeometry(0.32, 0.32, 2.14, 20, 1, false, -Math.PI * 0.48, Math.PI * 0.96),
    [],
  )
  const totemTextures = useMemo(() => walkTotems.map((t) => createWalkSpiritTexture(t.title)), [])

  return (
    <group name="exhibition-walk">
      <SiteKit kit={k} />
      <TreeStand plants={bedTrees} range={210} species="Ash Small" />

      {/* Mounded turf inside the curved NW Annex corner shrub bed */}
      <mesh geometry={bedTurfGeo} receiveShadow>
        <CampusSurface id="grass_ground" color="#537234" repeat={[0.5, 0.5]} />
      </mesh>

      {/* Flush light-grey running-bond rectangular granite diagonal promenade (cleanly mitered to forecourt) */}
      <mesh geometry={walkGeo} receiveShadow>
        <meshStandardMaterial map={graniteTex} roughness={0.84} metalness={0.04} />
      </mesh>

      {/* Curved brushed-silver Spirit of the CPC Totems lining the walkway */}
      {walkTotems.map(({ pos: [tx, tz], yaw }, idx) => {
        const ty = terrainService.getHeight(tx, tz) + 0.16
        return (
          <mesh
            key={idx}
            geometry={totemGeo}
            position={[tx, ty + 1.07, tz]}
            rotation={[0, yaw, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={totemTextures[idx]}
              metalness={0.48}
              roughness={0.34}
              side={DoubleSide}
            />
          </mesh>
        )
      })}

      {/* Patterned geometric-chevron courtyard lantern light columns */}
      {corridorLanterns.map(([lx, lz], idx) => {
        const ly = terrainService.getHeight(lx, lz) + 0.15
        return (
          <group key={idx} position={[lx, ly, lz]} rotation={[0, exhibitYaw, 0]}>
            <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.15, 0.17, 1.04, 12]} />
              <meshStandardMaterial color="#c8cccf" roughness={0.48} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.21, 0.22, 0.1, 12]} />
              <meshStandardMaterial color="#878b8e" roughness={0.62} />
            </mesh>
            <mesh position={[0, 2.22, 0]} castShadow>
              <boxGeometry args={[0.27, 2.36, 0.27]} />
              <meshStandardMaterial map={lanternTex} roughness={0.42} />
            </mesh>
            <mesh position={[0, 3.44, 0]} castShadow>
              <boxGeometry args={[0.33, 0.08, 0.33]} />
              <meshStandardMaterial color="#2c3135" roughness={0.5} metalness={0.35} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
