import { useMemo } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CatmullRomCurve3,
  Vector3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  SRGBColorSpace,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Polygon } from 'polygon-clipping'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PathLighting } from '../../../engine/components/PathLighting'
import { Streetscape } from '../../../engine/components/Streetscape'
import { sundialCorner as corner } from '../../../config/sundialCorner'
import { LibraryVerge } from './LibraryVerge'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import { curveStrip, surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'
import { local, type XYZ } from '../../../config/planScale'
import { exhibit, exhibitPoint, type Point } from '../../../config/sitePlan'
import {
  bermHeight,
  annexWestZone,
  forecourtEdgeWall,
  outerCurvedWalks,
  outerDisplayTotems,
  outerLightColumns,
  outerPlazaPolygon,
  partyHistoryWall,
  wallPoint,
  telecomStation,
  wedgeLawnTrees,
  wedgePergola,
  westPlazaNorthPlanter,
  zhijingEastRoad,
} from '../../../config/zhijingOuter'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'

function createSpiritTotemTexture(title: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const ctx = c.getContext('2d')!

  // Brushed silver-lavender aluminum gradient (Photo 5)
  const g = ctx.createLinearGradient(0, 0, 512, 0)
  g.addColorStop(0, '#8d8c98')
  g.addColorStop(0.35, '#c4c3ce')
  g.addColorStop(0.75, '#a8a7b4')
  g.addColorStop(1, '#7e7d8a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 1024)

  // Subtle horizontal brush sheen
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  for (let y = 0; y < 1024; y += 6) ctx.fillRect(0, y, 512, 2)

  // Header subtitle "中国共产党人精神谱系"
  ctx.fillStyle = '#383842'
  ctx.font = 'bold 24px "SimHei", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('中国共产党人精神谱系', 256, 86)

  // Large vertical silver-embossed title (e.g. "脱贫攻坚精神")
  ctx.fillStyle = '#edeae0'
  ctx.strokeStyle = '#5c5852'
  ctx.lineWidth = 3
  ctx.font = 'bold 54px "SimHei", "Microsoft YaHei", sans-serif'
  const chars = Array.from(title)
  const col1 = chars.slice(0, 4)
  const col2 = chars.slice(4)
  col1.forEach((ch, idx) => {
    ctx.strokeText(ch, 210, 175 + idx * 66)
    ctx.fillText(ch, 210, 175 + idx * 66)
  })
  col2.forEach((ch, idx) => {
    ctx.strokeText(ch, 290, 175 + idx * 66)
    ctx.fillText(ch, 290, 175 + idx * 66)
  })

  // Archival B&W photo plate in middle
  ctx.fillStyle = '#e8e8ea'
  ctx.fillRect(110, 480, 292, 170)
  ctx.fillStyle = '#4e5256'
  ctx.fillRect(120, 490, 272, 150)
  ctx.fillStyle = '#9aa0a6'
  ctx.beginPath()
  ctx.moveTo(120, 620)
  ctx.lineTo(205, 530)
  ctx.lineTo(290, 585)
  ctx.lineTo(392, 520)
  ctx.lineTo(392, 640)
  ctx.lineTo(120, 640)
  ctx.closePath()
  ctx.fill()

  // Audio guide QR badge + descriptive text lines
  ctx.strokeStyle = '#3c3d46'
  ctx.lineWidth = 4
  ctx.strokeRect(130, 700, 64, 64)
  ctx.fillStyle = '#3c3d46'
  ctx.fillRect(142, 712, 18, 18)
  ctx.fillRect(166, 736, 16, 16)
  for (let r = 0; r < 5; r++) {
    ctx.fillRect(216, 706 + r * 14, 170 - (r % 2) * 28, 6)
  }

  // Lower rows of circular decorative perforations (Photo 5)
  ctx.fillStyle = '#25262c'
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

function createPartyHistoryTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 512
  const ctx = c.getContext('2d')!

  // Left crimson title monolith (approx 11% of width, matches Video 00:19–00:20)
  const titleW = 228
  const grad = ctx.createLinearGradient(0, 0, titleW, 512)
  grad.addColorStop(0, '#a32327')
  grad.addColorStop(1, '#7c181c')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, titleW, 512)

  // Vertical white calligraphy title "中国共产党的光辉历程"
  ctx.fillStyle = '#f8f2e4'
  ctx.font = 'bold 34px "SimHei", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  Array.from('中国共产党的').forEach((ch, idx) => {
    ctx.fillText(ch, 78, 95 + idx * 54)
  })
  ctx.fillStyle = '#fae8c8'
  ctx.font = 'bold 52px "KaiTi", "STKaiti", serif'
  Array.from('光辉历程').forEach((ch, idx) => {
    ctx.fillText(ch, 152, 130 + idx * 84)
  })

  // Main timeline brushed silver-grey vertical panels + bold crimson top header beam (Video 00:20–00:24)
  const bodyX = titleW + 6
  const bodyW = 2048 - bodyX - 186
  const headerH = 64
  ctx.fillStyle = '#941d22'
  ctx.fillRect(bodyX, 0, bodyW + 186, headerH)

  const congresses = [
    ['1921', '中共一大'],
    ['1922', '中共二大'],
    ['1923', '中共三大'],
    ['1925', '中共四大'],
    ['1927', '中共五大'],
    ['1928', '中共六大'],
    ['1945', '中共七大'],
    ['1956', '中共八大'],
    ['1969', '中共九大'],
    ['1973', '中共十大'],
    ['1977', '中共十一大'],
    ['1982', '中共十二大'],
    ['1987', '中共十三大'],
    ['1992', '中共十四大'],
    ['1997', '中共十五大'],
    ['2002', '中共十六大'],
    ['2007', '中共十七大'],
    ['2012', '中共十八大'],
    ['2017', '中共十九大'],
    ['2022', '中共二十大'],
  ]
  const colW = bodyW / congresses.length
  congresses.forEach(([year, title], i) => {
    const x = bodyX + i * colW
    // Subtle alternating brushed stone-grey panels
    ctx.fillStyle = i % 2 === 0 ? '#c7c8c1' : '#bcbeb7'
    ctx.fillRect(x, headerH, colW - 2, 512 - headerH)
    // Vertical seam
    ctx.fillStyle = '#75766f'
    ctx.fillRect(x + colW - 2, headerH, 2, 512 - headerH)

    // Large outlined watermark year (alternating top/bottom as in Photo 3)
    ctx.save()
    ctx.strokeStyle = 'rgba(72, 74, 68, 0.45)'
    ctx.lineWidth = 2
    ctx.font = 'bold 34px Arial, sans-serif'
    ctx.translate(x + colW * 0.68, i % 2 === 0 ? headerH + 62 : 412)
    ctx.rotate(Math.PI / 2)
    ctx.strokeText(year, 0, 0)
    ctx.restore()

    // Small year + vertical title
    ctx.fillStyle = '#2d2e2b'
    ctx.font = 'bold 16px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(year, x + colW * 0.34, headerH + 34)
    ctx.font = 'bold 18px "SimHei", "Microsoft YaHei", sans-serif'
    Array.from(title).forEach((ch, ci) => {
      ctx.fillText(ch, x + colW * 0.34, headerH + 60 + ci * 20)
    })

    // Archival photo box
    ctx.fillStyle = '#3c403e'
    ctx.fillRect(x + 8, headerH + 178, colW - 18, 62)
    ctx.fillStyle = '#757975'
    ctx.fillRect(x + 12, headerH + 184, colW - 26, 26)

    // Dense simulated Chinese history paragraphs
    ctx.fillStyle = '#4a4c47'
    for (let r = 0; r < 9; r++) {
      ctx.fillRect(x + 10, headerH + 256 + r * 12, colW - 22, 4)
    }
  })

  // Right-end crimson panel + bright vertical red/white LED poster lightbox (Video 00:21–00:24)
  const ledX = 2048 - 180
  ctx.fillStyle = '#941d22'
  ctx.fillRect(ledX, headerH, 180, 512 - headerH)
  ctx.fillStyle = '#f7f4ee'
  ctx.fillRect(ledX + 18, headerH + 38, 92, 290)
  ctx.fillStyle = '#c42428'
  ctx.fillRect(ledX + 26, headerH + 54, 76, 150)
  ctx.fillStyle = '#2d3138'
  ctx.fillRect(ledX + 46, headerH + 104, 36, 90)
  // White vertical subtitle lines on right crimson margin
  ctx.fillStyle = 'rgba(250,242,230,0.82)'
  for (let r = 0; r < 6; r++) {
    ctx.fillRect(ledX + 124, headerH + 110 + r * 22, 38 - (r % 2) * 10, 6)
  }

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Local rain covers for the bikes at the end of the row. Sweep the fabric
// over bowed ribs and carry the two thin struts down to the rear rack.
function coveredScooter(lot: Parking, detail: Streetscape, x: number, y: number, z: number, seed: number) {
  const heading = Math.PI / 2 + Math.sin(seed * 13.7) * 0.105
  lot.scooter(x, y, z, Math.PI / 2, seed)
  const c = Math.cos(heading), s = Math.sin(heading)
  const at = (u: number, h: number, v: number): XYZ => [
    x + local(u * c + v * s), y + h, z + local(v * c - u * s),
  ]
  const color = new Color(seed % 3 ? '#394c57' : '#b4ad9e')
  const canopy = new BufferGeometry()
  const positions: number[] = [], colors: number[] = [], faces: number[] = []
  const profile = new CatmullRomCurve3([
    new Vector3(-0.94, 1.58, 0), new Vector3(-0.79, 1.79, 0),
    new Vector3(-0.43, 1.85, 0), new Vector3(0.27, 1.84, 0),
    new Vector3(0.49, 1.8, 0), new Vector3(0.63, 1.68, 0),
  ])
  const pts = profile.getSpacedPoints(18)
  for (const [i, p] of pts.entries()) {
    for (let j = 0; j <= 10; j++) {
      const t = (j - 5) / 5
      const u = t * (0.418 - 0.052 * (2 * i / 18 - 1) ** 6)
      positions.push(...at(u, p.y - 0.092 * t * t, p.x))
      const shade = j === 0 || j === 10 ? 0.43 : 1
      colors.push(color.r * shade, color.g * shade, color.b * shade)
      const a = i * 11 + j
      if (i && j) faces.push(a - 12, a - 1, a, a - 12, a, a - 11)
    }
  }
  canopy.setAttribute('position', new Float32BufferAttribute(positions, 3))
  canopy.setAttribute('color', new Float32BufferAttribute(colors, 3))
  canopy.setIndex(faces)
  canopy.computeVertexNormals()
  for (const side of [-1, 1]) {
    const frame = '#42494a'
    detail.stem(at(side * 0.23, 0.62, -0.56), at(side * 0.32, 1.8, -0.73), 0.014, 0.012, frame)
    detail.stem(at(side * 0.31, 1.03, 0.41), at(side * 0.36, 1.28, 0.68), 0.011, 0.011, frame)
    detail.stem(at(side * 0.36, 1.28, 0.68), at(side * 0.36, 1.65, 0.61), 0.011, 0.011, frame)
  }
  lot.pieces.glass.push([...at(0, 1.455, 0.64), local(0.72), 0.385, 0.014, '#859ca2', heading, -0.155])
  return canopy
}

function buildStaticLayout() {
  const lot = new Parking()
  const k = lot.pieces
  const glow = new Kit()
  const detail = new Streetscape(k)
  const heads: XYZ[] = []
  const pathLamps: XYZ[] = []
  const corridorLamps: XYZ[] = []
  const trees: Plant[] = []
  const apronTrees: Plant[] = []
  const covers: BufferGeometry[] = []

  // 1. Unified granite plaza apron + curved walkways (clipped cleanly clear of ExhibitionWalk & east road)
  const plazaPoly: Polygon = [[...outerPlazaPolygon, outerPlazaPolygon[0]]]
  const curvePolys: Polygon[] = outerCurvedWalks.map((w) => curveStrip(w.points, w.width, 0.55))
  const walkEdge = zhijingEastRoad.sidewalkX + zhijingEastRoad.sidewalkWidth / 2
  const exLen = Math.hypot(exhibit.dx, exhibit.dz)
  const exHalf = exhibit.halfWidth + 0.15
  const exRing: Point[] = [
    exhibitPoint(-0.5, -exHalf),
    exhibitPoint(exLen + 0.5, -exHalf),
    exhibitPoint(exLen + 0.5, exHalf),
    exhibitPoint(-0.5, exHalf),
  ]
  const merged = clip(
    'difference',
    clip('union', plazaPoly, ...curvePolys),
    [
      [
        [170, -92],
        [walkEdge, -92],
        [walkEdge, -29],
        [170, -29],
        [170, -92],
      ],
    ],
    [[...exRing, exRing[0]]],
  )
  const plazaGeo = surface(merged, (x, z) => terrainService.getHeight(x, z) + 0.148, 1.1)

  // Narrow mullions wrap the four frosted faces above a pale stone base.
  for (const { pos: [x, z], yaw } of outerLightColumns) {
    const y = terrainService.getHeight(x, z) + 0.147
    const s = Math.sin(yaw), c = Math.cos(yaw)
    k.slab([x, z, 0.36, 0.36, yaw], '#777976', y + 0.076, 0.09)
    k.boxes.push([x, y + 0.45, z, 0.27, 0.77, 0.27, '#c8c6b8', yaw])
    for (const h of [0.82, 3.36])
      k.slab([x, z, 0.324, 0.324, yaw], '#53534e', y + h + 0.036, 0.07)
    k.boxes.push([x, y + 2.09, z, 0.268, 2.48, 0.268, '#ece5d3', yaw])
    for (const u of [-0.136, 0.136]) for (const v of [-0.136, 0.136])
      k.steel.push([x + c * u + s * v, y + 2.09, z - s * u + c * v,
        0.024, 2.52, 0.024, '#484a48', yaw])
    glow.lit.push([x, y + 2.09, z, 0.27, 2.46, 0.27, '#fff6d8', yaw])
    heads.push([x, y + 2.15, z])
  }

  // 3. Protruding crimson backplates, Party emblem badge & bases for the curved Spirit Totems (Video 00:15–00:19)
  for (const {
    pos: [x, z],
    yaw,
  } of outerDisplayTotems) {
    const y = terrainService.getHeight(x, z) + 0.12
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    // Concrete flush base
    k.boxes.push([x, y + 0.04, z, 0.74, 0.08, 0.36, '#4c4e54', yaw])
    // Protruding vertical crimson fin/backplate slightly offset behind & taller than the curved cylinder
    k.boxes.push([x - 0.1 * s - 0.12 * c, y + 1.24, z - 0.1 * c + 0.12 * s, 0.68, 2.44, 0.09, '#982226', yaw])
    // Golden Party emblem accent on upper exposed crimson corner
    k.boxes.push([x - 0.04 * s - 0.28 * c, y + 2.26, z - 0.04 * c + 0.28 * s, 0.14, 0.14, 0.11, '#d8b45c', yaw])
  }

  // 3b. Artistic bronze-brown tree-branch steel pergola ("树枝仿生金属廊架", Photos 5 & 7)
  {
    const {
      center: [px, pz],
      length: pl,
      width: pw,
      height: ph,
      yaw: pyaw,
    } = wedgePergola
    const py = terrainService.getHeight(px, pz) + 0.14
    const c = Math.cos(pyaw),
      s = Math.sin(pyaw)
    const toW = (u: number, yOff: number, v: number): XYZ => [
      px + u * c + v * s,
      py + yOff,
      pz - u * s + v * c,
    ]
    const put = (
      u: number,
      yOff: number,
      v: number,
      w: number,
      h: number,
      d: number,
      col: string,
      pitch = 0,
      roll = 0,
    ) => {
      const [wx, wy, wz] = toW(u, yOff, v)
      k.boxes.push([wx, wy, wz, w, h, d, col, pyaw, pitch, roll])
    }
    const bronze = '#6e5044'
    const bronzeDark = '#563e35'
    // Dark stone floor inside pergola
    put(0, 0.03, 0, pl + 0.4, 0.06, pw + 0.4, '#5a5b58')
    // 4 heavy corner H-beam steel columns + perimeter fascia beams
    for (const u of [-pl / 2, pl / 2]) {
      for (const v of [-pw / 2, pw / 2]) {
        put(u, ph / 2, v, 0.24, ph, 0.24, bronze)
        put(u, ph / 2, v, 0.27, ph, 0.07, bronzeDark)
      }
      put(u, ph - 0.14, 0, 0.26, 0.28, pw + 0.34, bronze)
    }
    for (const v of [-pw / 2, pw / 2]) {
      put(0, ph - 0.14, v, pl + 0.34, 0.28, 0.26, bronze)
    }
    // Dark wood-slat pergola roof beams
    for (let u = -pl / 2 + 0.28; u <= pl / 2 - 0.28; u += 0.34) {
      put(u, ph - 0.08, 0, 0.09, 0.14, pw - 0.16, '#433b33')
    }
    // Sculpted vertical + angled Y-branching steel tree struts & leaf plaques along both sides (Photo 7)
    for (const vSign of [-1, 1]) {
      const v = vSign * (pw / 2 - 0.06)
      for (let i = 0; i < 11; i++) {
        const u = -pl / 2 + 0.65 + i * ((pl - 1.3) / 10)
        // Main vertical/slightly leaning steel trunk bar
        put(u, (ph - 0.26) / 2, v, 0.1, ph - 0.26, 0.12, bronze, 0, ((i % 3) - 1) * 0.05)
        // Branching diagonal Y-strut every other bay
        if (i % 2 === 0 && i < 10) {
          detail.stem(toW(u, 0.15, v), toW(u + 0.52, ph - 0.28, v), 0.06, 0.055, bronze)
          detail.stem(toW(u + 0.35, 1.3, v), toW(u - 0.22, ph - 0.28, v), 0.05, 0.045, bronzeDark)
        }
        // Welded stylized oval leaf plaques along outer face (Photo 7)
        if (i % 2 === 1) {
          const ly = 1.15 + (i % 3) * 0.42
          put(u + 0.08, ly, v + vSign * 0.08, 0.14, 0.34, 0.035, '#867267', 0.22, 0.48)
        }
      }
    }
    // Round dark-metal garden table & 4 outdoor slatted chairs inside pergola (Photo 18)
    {
      const [tcx, tcy, tcz] = toW(0.2, 0, 0)
      k.cylinders.push([tcx, tcy + 0.72, tcz, 1.05, 0.055, 1.05, '#2b2e31'])
      k.cylinders.push([tcx, tcy + 0.36, tcz, 0.09, 0.7, 0.09, '#25282b'])
      k.cylinders.push([tcx, tcy + 0.05, tcz, 0.56, 0.04, 0.56, '#25282b'])
      for (const a of [0.4, 1.97, 3.54, 5.11]) {
        const chx = tcx + Math.cos(a) * 0.84
        const chz = tcz + Math.sin(a) * 0.84
        const cyaw = -a + Math.PI / 2
        k.boxes.push([chx, tcy + 0.44, chz, 0.48, 0.05, 0.46, '#2d3034', cyaw])
        k.boxes.push([
          chx + Math.cos(a) * 0.2,
          tcy + 0.74,
          chz + Math.sin(a) * 0.2,
          0.48,
          0.52,
          0.05,
          '#2d3034',
          cyaw,
        ])
        for (const lx of [-0.19, 0.19]) {
          for (const lz of [-0.19, 0.19]) {
            k.boxes.push([chx + lx, tcy + 0.22, chz + lz, 0.035, 0.44, 0.035, '#232629'])
          }
        }
      }
      // Woody climbing wisteria vine branches twisting up the corner steel post & roof fascia (Photo 18)
      for (let vi = 0; vi < 6; vi++) {
        const u0 = -pl / 2 - 0.12 + (vi % 3) * 0.14
        const v0 = -pw / 2 - 0.22 + Math.floor(vi / 3) * 0.18
        detail.stem(toW(u0 - 0.45, 0.05, v0 - 0.35), toW(u0 + 0.05, 1.45, v0 + 0.05), 0.045, 0.032, '#5a4a3a')
        detail.stem(
          toW(u0 + 0.05, 1.45, v0 + 0.05),
          toW(u0 + 0.25, ph + 0.12, v0 + 0.22),
          0.032,
          0.022,
          '#625241',
        )
        detail.stem(
          toW(u0 + 0.25, ph + 0.12, v0 + 0.22),
          toW(u0 + 1.45, ph + 0.24, v0 + 0.65),
          0.024,
          0.014,
          '#5e4f3f',
        )
      }
    }
  }

  // 3d. North-South asphalt service road + SUNKEN (-1.55 m) sloped grass embankment
  // + 10-step granite entrance stair & 106 corridor along Zhijing East Wing (Photos 9–15)
  const bermGeo = new BufferGeometry()
  {
    const {
      xCenter,
      asphaltWidth,
      zStart,
      zEnd,
      bermWestX,
      bermEastX,
      sunkenDrop,
      stairZ,
      stairWidth,
      stairTopX,
      stairFootX,
      sidewalkX,
      sidewalkWidth,
      grateZs,
      hydrantPos,
      bermHydrantPos,
      bermTreeZs,
      bermLampZs,
    } = zhijingEastRoad
    // Stop at one shared granite threshold. The last paving course falls
    // from the raised sidewalk to the level of the sundial square.
    const { rampLength, bermEnd: bZ1 } = zhijingEastRoad
    const throat = zEnd - rampLength
    const roadLen = throat - zStart
    const midZ = (zStart + throat) / 2
    const roadY = 0.15
    const apronY = roadY + sunkenDrop
    const curbX = xCenter + asphaltWidth / 2
    const left = xCenter - asphaltWidth / 2
    const right = sidewalkX + sidewalkWidth / 2
    k.roads.push([xCenter, roadY - 0.045, midZ, asphaltWidth, 0.09, roadLen, '#606567'])
    k.slab([curbX - 0.22, midZ - 0.08, 0.108, roadLen - 0.68], '#e6e4dc', roadY + 0.009, 0.012)
    k.slab([curbX + 0.078, midZ, 0.156, roadLen], '#888780', roadY + 0.14, 0.18)
    k.pave(
      [(curbX + 0.156 + right) / 2, midZ, right - curbX - 0.156, roadLen],
      '#92928d',
      roadY + 0.135,
      0.15,
    )
    const slope = (x: number, w: number, high: number, color: string, batch = k.paving) => {
      const drop = high - 0.12,
        pitch = Math.atan2(drop, rampLength)
      const h = 0.092
      batch.push([
        x,
        (high + 0.12 - h * Math.cos(pitch)) / 2,
        throat + rampLength / 2 - (h * Math.sin(pitch)) / 2,
        w,
        h,
        Math.hypot(drop, rampLength),
        color,
        0,
        pitch,
      ])
    }
    slope(xCenter, asphaltWidth, roadY, '#606567', k.roads)
    slope(curbX + 0.078, 0.156, roadY + 0.14, '#99978f', k.boxes)
    slope((curbX + 0.156 + right) / 2, right - curbX - 0.156, roadY + 0.135, '#92928d')
    // A transverse trench drain forms the end of the blacktop, well clear of the plaza.
    const grateStart = corner.wallEndX
    const grateWidth = curbX - grateStart
    const grateX = grateStart + grateWidth / 2
    k.slab([grateX, throat - 0.107, grateWidth, 0.214], '#292f31', roadY + 0.005, 0.036)
    for (const dz of [-0.19, -0.024])
      k.slab([grateX, throat + dz, grateWidth, 0.026], '#959792', roadY + 0.011, 0.02)
    for (let i = 0; i < 92; i++)
      k.steel.push([
        grateStart + ((i + 0.5) * grateWidth) / 92,
        roadY + 0.009,
        throat - 0.107,
        0.032,
        0.014,
        0.15,
        '#686d6d',
      ])
    const bZ0 = zhijingEastRoad.bermStart
    const stairZ0 = stairZ - stairWidth / 2
    const stairZ1 = stairZ + stairWidth / 2
    for (const [segA, segB] of [
      [bZ0, stairZ0],
      [stairZ1, bZ1],
    ] as const) {
      k.slab(
        [(bermEastX + left) / 2, (segA + segB) / 2, left - bermEastX, segB - segA],
        '#787976',
        roadY + 0.155,
        0.34,
      )
    }

    // Sloped green grass embankment descending from road curb (bermEastX, roadY+0.14)
    // DOWN to Zhijing East concrete apron (bermWestX, apronY) — split cleanly around the 10-step stair!
    const nx = 32
    const bPos: number[] = [],
      bUv: number[] = [],
      bIdx: number[] = []
    let vOffset = 0
    for (const [segA, segB] of [
      [bZ0, stairZ0],
      [stairZ1, bZ1],
    ] as const) {
      const nz = Math.max(4, Math.ceil((segB - segA) / 0.65))
      for (let iz = 0; iz <= nz; iz++) {
        const tz = iz / nz
        const z = segA + (segB - segA) * tz
        for (let ix = 0; ix <= nx; ix++) {
          const tx = ix / nx // 0 at sunken building apron (LOW), 1 at road curb (HIGH)
          const x = bermWestX + (bermEastX - bermWestX) * tx
          const y = bermHeight(x, z)
          bPos.push(x, y, z)
          bUv.push(x * 0.45, -z * 0.45)
        }
      }
      for (let iz = 0; iz < nz; iz++) {
        for (let ix = 0; ix < nx; ix++) {
          const a = vOffset + iz * (nx + 1) + ix
          const b = a + 1
          const c = a + (nx + 1)
          const d = c + 1
          bIdx.push(a, c, b, b, c, d)
        }
      }
      vOffset += (nz + 1) * (nx + 1)
    }
    // Wrap the exposed north end of the cutting into the lawn behind the
    // last stone pier instead of leaving a vertical gap beside the apron.
    const apronEdge = 175
    for (let i = 0; i <= 22; i++) {
      const z = -86 + i * 0.182
      const y = bermHeight(bermWestX, z)
      for (const x of [173.98, apronEdge]) {
        bPos.push(x, x === apronEdge ? y : 0.012, z)
        bUv.push(x * 0.45, -z * 0.45)
      }
      const a = vOffset + i * 2
      if (i) bIdx.push(a - 2, a, a - 1, a - 1, a, a + 1)
    }
    bermGeo.setAttribute('position', new Float32BufferAttribute(bPos, 3))
    bermGeo.setAttribute('uv', new Float32BufferAttribute(bUv, 2))
    bermGeo.setIndex(bIdx)
    bermGeo.computeVertexNormals()

    // 10-step wide dark-granite sunken entrance staircase descending from road curb to Zhijing 1F 106 doorway (Photos 13 & 15)
    {
      // Granite nosings use entranceRisers in SundialPaving. The threshold
      // and the landing share the exact levels of the first and last steps.
      // Low stone edging follows the bank, set outside the clear stair width.
      for (const side of [-1, 1]) {
        const cz = stairZ + side * (stairWidth / 2 + 0.045)
        const span = stairTopX - bermWestX
        for (let i = 0; i < 18; i++) {
          const a = bermWestX + (i * span) / 18, b = a + span / 18
          const low = bermHeight(a), high = bermHeight(b)
          const roll = Math.atan2(high - low, b - a)
          k.boxes.push([(a + b) / 2, (high + low) / 2 - 0.035, cz,
            Math.hypot(b - a, high - low), 0.105, 0.11, '#a49f93', 0, 0, roll])
          k.slab([(a + b) / 2, cz, b - a, 0.09], '#756f64', low - 0.023, low - apronY + 0.15)
        }
      }
      k.slab([(left + stairTopX) / 2, stairZ, left - stairTopX, stairWidth], '#908e87', roadY, 0.12)
      const apronStart = 175.44
      const width = stairFootX - apronStart
      const roll = -Math.atan2(0.05, width)
      k.paving.push([(apronStart + stairFootX) / 2 + 0.07 * Math.sin(roll),
        apronY + 0.025 - 0.07 * Math.cos(roll), stairZ, Math.hypot(width, 0.05), 0.14, stairWidth,
        '#aca9a1', 0, 0, roll])
      // Cast-iron cover on the landing, with its rim and diagonal lattice.
      const coverX = 175.99, coverZ = stairZ + 1.09
      const coverY = apronY + 0.05 * (stairFootX - coverX) / width + 0.019
      for (const [r, h, col] of [[0.34, 0, '#353835'], [0.31, 0.004, '#565751']] as const)
        k.cylinders.push([coverX, coverY + h - 0.022, coverZ, r * 2, 0.044, r * 2, col, 0, 0, roll])
      for (let i = -4; i <= 4; i++) {
        const u = i * 0.06, w = 2 * Math.sqrt(0.3 ** 2 - u ** 2)
        k.steel.push([coverX, coverY + 0.006, coverZ + u, w, 0.005, 0.009, '#333530', 0, 0, roll],
          [coverX + u, coverY + 0.006 + u * Math.tan(roll), coverZ, 0.009, 0.005, w, '#383a35'])
      }

      // Open brightly lit indoor through-corridor ("106 光纤通信实验室") recessed into Zhijing East Wing (Photos 13 & 14)
      const corrLen = 175.44 - zhijingEastRoad.corridorBack
      const corrW = zhijingEastRoad.corridorWidth
      const corrH = 3.25
      const corrCx = 175.44 - corrLen / 2
      // Dark aluminum entrance frame & upper glazed transom bar
      k.boxes.push([175.45, apronY + corrH + 0.06, stairZ, 0.16, 0.12, corrW + 0.16, '#2d343b'])
      for (const side of [-1, 1]) {
        k.boxes.push([
          175.45,
          apronY + corrH / 2,
          stairZ + side * (corrW / 2 + 0.06),
          0.16,
          corrH,
          0.12,
          '#2d343b',
        ])
      }
      k.boxes.push([175.42, apronY + 2.58, stairZ, 0.12, 0.08, corrW, '#2d343b'])
      k.glass.push([175.4, apronY + 2.94, stairZ, 0.05, 0.64, corrW - 0.1, '#7a929e'])
      // Interior speckled terrazzo floor, bright white side walls, dark baseboards & lit ceiling
      k.pave([corrCx, stairZ, corrLen, corrW], '#d5d6d2', apronY + 0.05, 0.1)
      for (const side of [-1, 1]) {
        k.boxes.push([
          corrCx,
          apronY + corrH / 2,
          stairZ + side * (corrW / 2),
          corrLen,
          corrH,
          0.14,
          '#ebeae4',
        ])
        k.boxes.push([
          corrCx,
          apronY + 0.12,
          stairZ + side * (corrW / 2 - 0.08),
          corrLen,
          0.16,
          0.04,
          '#36383b',
        ])
        // Overhead white cable tray conduits along ceiling edges (Photo 14)
        k.boxes.push([
          corrCx,
          apronY + corrH - 0.34,
          stairZ + side * (corrW / 2 - 0.45),
          corrLen - 0.4,
          0.12,
          0.24,
          '#e2e4e6',
        ])
      }
      // Back wall & ceiling + round ceiling LED fixtures + room plaque
      k.boxes.push([175.44 - corrLen, apronY + corrH / 2, stairZ, 0.2, corrH, corrW, '#d8d8d2'])
      k.boxes.push([corrCx, apronY + corrH, stairZ, corrLen, 0.12, corrW, '#f0f0eb'])
      // Lab doors down the south wall, continuous skirting, ceiling trays
      // and the narrow light above the opposite partition (IMG_214149).
      for (const x of [173.52, 169.77, 166.45]) {
        const z = stairZ + 1.483
        k.boxes.push(
          [x, apronY + 1.17, z, 1.08, 2.31, 0.09, '#797c7c'],
          [x, apronY + 1.134, z - 0.05, 0.985, 2.23, 0.07, '#d2d2cc'],
        )
        k.steel.push([x - 0.34, apronY + 1.06, z - 0.114, 0.161, 0.045, 0.072, '#686861'])
        k.boxes.push([x - 0.81, apronY + 1.71, z, 0.256, 0.181, 0.034, '#25537d'])
        k.slab([x, stairZ, corrW + 0.02, 3.08], '#dedbd2', apronY + corrH - 0.043, 0.062)
        k.slab([x, stairZ, 0.79, 3.12], '#e9e7e1', apronY + corrH - 0.082, 0.205)
        k.cylinders.push([x, apronY + corrH - 0.19, stairZ, 0.333, 0.042, 0.333, '#7c7c79'])
        k.lit.push([x, apronY + corrH - 0.218, stairZ, 0.24, 0.017, 0.24, '#f7f7f1'])
        corridorLamps.push([x, apronY + corrH - 0.23, stairZ])
        k.boxes.push([x, apronY + 2.16, stairZ - 1.49, 1.54, 0.57, 0.1, '#535858'])
        k.glass.push([x, apronY + 2.16, stairZ - 1.423, 1.456, 0.486, 0.046, '#405968'])
      }
      k.boxes.push([164.27, apronY + 1.49, stairZ + 1.43, 0.12, 0.208, 0.17, '#922e24'])
      k.slab([164.89, stairZ, 2.7, corrW], '#4c504e', apronY + 0.12, 0.096)
      k.slab([164.85, stairZ, 0.31, corrW], '#707575', apronY + 2.93, 0.26)
      for (const z of [-1.41, 0.94, 1.43])
        k.steel.push([164.85, apronY + 1.42, stairZ + z, 0.09, 2.8, 0.062, '#484e4c'])
      k.glass.push([164.85, apronY + 1.46, stairZ + 1.21, 0.054, 2.71, 0.46, '#456066'])
      for (const dz of [-0.11, 0.11])
        k.cylinders.push([165.96, apronY + 0.28, stairZ + 1.28 + dz, 0.15, 0.51, 0.15, '#b33727'])
      for (let j = 0; j < 15; j++)
        k.slab([174.96 - j * 0.8, stairZ, 0.008, 3.074], '#8f8e88', apronY + 0.052, 0.008)
      for (const dz of [-0.8, 0, 0.8])
        k.slab([corrCx, stairZ + dz, corrLen, 0.009], '#8f8e88', apronY + 0.052, 0.008)
      const bx = sidewalkX + 0.5,
        bz = stairZ - 0.45,
        by = roadY + 0.135
      k.slab([bx, bz, 0.55, 1.12], '#343738', by + 0.12, 0.12)
      for (const side of [-1, 1]) {
        const z = bz + side * 0.269
        k.steel.push([bx, by + 0.465, z, 0.505, 0.706, 0.521, '#424842'])
        k.steel.push([bx + 0.19, by + 0.895, z, 0.123, 0.167, 0.521, '#222b2d'])
        k.steel.push([bx - 0.262, by + 0.614, z, 0.015, 0.133, 0.223, side < 0 ? '#64837b' : '#727f9a'])
        k.steel.push([bx - 0.274, by + 0.606, z, 0.012, 0.024, 0.14, '#dedcd1'])
      }
      for (const dz of [-0.54, 0, 0.54]) k.steel.push([bx, by + 0.9, bz + dz, 0.52, 0.22, 0.027, '#555a5b'])
      k.steel.push([bx, by + 1.034, bz, 0.6, 0.061, 1.16, '#343c3e'])
    }

    // The drip apron follows the bottom of the bank as it rises around
    // the north end of the wing. Leave the lab threshold uninterrupted.
    for (const [from, to] of [[-86, stairZ0], [stairZ1, bZ1]]) {
      const n = Math.ceil((to - from) / 0.54)
      for (let i = 0; i < n; i++) {
        const a = from + (to - from) * i / n, b = a + (to - from) / n
        const y0 = bermHeight(bermWestX, a), y1 = bermHeight(bermWestX, b)
        const pitch = Math.atan2(y0 - y1, b - a)
        k.paving.push([(175 + bermWestX) / 2, (y0 + y1) / 2 - 0.07 * Math.cos(pitch),
          (a + b) / 2 - 0.07 * Math.sin(pitch), bermWestX - 175, 0.14,
          Math.hypot(y1 - y0, b - a), '#b6ab99', 0, pitch])
      }
    }

    // Low parapet from the building to the last bay, with a projecting
    // coping, recessed drip and stone courses facing the lower bank.
    const wallWidth = corner.wallEndX - 175
    const top = corner.top + 0.33
    const wallZ = (bZ1 + corner.wallZ) / 2
    const wallX = 175 + wallWidth / 2
    k.walls.push([wallX, (top + apronY) / 2 - 0.08, wallZ, wallWidth, top - apronY + 0.16,
      corner.wallZ - bZ1, '#b5a48a'])
    k.slab([wallX, wallZ, wallWidth + 0.024, 0.256], '#827666', top + 0.032, 0.034)
    for (let i = 0; i < 7; i++) {
      const mid = 175 + wallWidth * (i + 0.5) / 7
      k.slab([mid, wallZ, wallWidth / 7 - 0.006, 0.316], '#d0c4ac', top + 0.116, 0.085)
      k.slab([mid, wallZ, wallWidth / 7 - 0.009, 0.296], '#dcd0b8', top + 0.13, 0.014)
    }
    for (let i = 1; i < 6; i++)
      k.boxes.push([wallX, top - 0.308 * i, bZ1, wallWidth, 0.012, 0.01, '#887865'])
    for (let i = 0; i < 10; i++) {
      const x = 175.98 + 0.326 * i
      k.foliage.push([x, bermHeight(x) + 0.14, -31.1, 0.75, 0.51, 0.84,
        i % 3 ? '#39552d' : '#32482b', i * 2.3])
    }
    // Slabs are seated on the actual convex shoulder, not the straight chord below it.
    for (let i = 0; i < 5; i++) {
      const a = bermWestX + 0.24 + i * 0.634,
        b = a + 0.626
      const rise = bermHeight(b) - bermHeight(a),
        roll = Math.atan2(rise, b - a)
      const h = (bermHeight(a) + bermHeight(b)) * 0.5
      const span = Math.hypot(b - a, rise),
        x = (a + b) / 2
      k.paving.push([x, h - 0.019, -34.22, span, 0.114, 1.19, i % 2 ? '#998e7e' : '#a79a89', 0, 0, roll])
      for (const t of [-1, 1]) {
        k.boxes.push([x, h - 0.006, -34.22 + t * 0.627, span, 0.143, 0.059, '#c2bbac', 0, 0, roll])
        k.boxes.push([
          x - 0.06 * Math.sin(roll),
          h + 0.06 * Math.cos(roll),
          -34.22 + t * 0.433,
          0.164,
          0.009,
          0.033,
          '#4c4943',
          0,
          0,
          roll,
        ])
      }
    }
    // The bark itself carries the lime wash, including any trunk lean.
    for (const [ti, tz] of bermTreeZs.entries()) {
      const tx = ti === 0 ? 177.52 : 177.64 + 0.16 * Math.sin(ti * 1.73)
      apronTrees.push([
        tx,
        bermHeight(tx, tz) - 0.05,
        tz,
        ti === 0 ? 9.1 : 8.2 + 0.6 * Math.sin(ti * 1.7),
        ti === 0 ? 5.1 : 3.9 + 0.35 * Math.cos(ti * 2.03),
        ti * 1.5 + 0.63,
      ])
    }
    for (const [x, z, y] of [
      [178.82, -31.62, bermHeight(178.82)],
      [175.45, -29.91, corner.top],
      [171.21, -28.97, corner.top],
    ]) {
      k.cylinders.push(
        [x, y + 0.17, z, 0.073, 0.42, 0.073, '#373c3b'],
        [x, y + 0.396, z, 0.148, 0.056, 0.148, '#42433d'],
      )
      k.boxes.push([x, y + 0.466, z, 0.131, 0.13, 0.131, '#c4c5bd'])
      glow.lit.push([x, y + 0.466, z, 0.132, 0.131, 0.132, '#fff1d6'])
      k.slab([x, z, 0.167, 0.167], '#494d4b', y + 0.55, 0.029)
      pathLamps.push([x, y + 0.48, z])
    }
    // Tall slim grey streetlamp poles standing just behind the west curb (Photos 11 & 12)
    for (const lz of bermLampZs) {
      const ly = bermHeight(bermEastX - 0.18) - 0.08
      detail.stem([bermEastX - 0.18, ly, lz], [bermEastX - 0.18, ly + 6.4, lz], 0.085, 0.055, '#9ea3a6')
      k.boxes.push([bermEastX + 0.28, ly + 6.32, lz, 0.96, 0.11, 0.26, '#5c6268'])
      glow.lit.push([bermEastX + 0.45, ly + 6.24, lz, 0.52, 0.05, 0.2, '#f4f7ff'])
      heads.push([bermEastX + 0.55, ly + 5.8, lz])
    }
    // Red fire hydrant tucked behind the south berm tree (Photo 10)
    {
      const [bhx, bhz] = bermHydrantPos
      detail.hydrant(bhx, bermHeight(bhx) - 0.02, bhz)
    }

    // Flush square cast-iron utility/drainage grates set into east sidewalk (Photo 9)
    for (const gz of grateZs) {
      const gy = terrainService.getHeight(sidewalkX, gz) + 0.285
      k.slab([sidewalkX - 0.25, gz, 1.32, 1.32], '#2c2f32', gy, 0.024)
      for (let g = -5; g <= 5; g++) {
        k.slab([sidewalkX - 0.25 + g * 0.11, gz, 0.025, 1.24], '#4b4f54', gy + 0.008, 0.015)
        k.slab([sidewalkX - 0.25, gz + g * 0.11, 1.24, 0.025], '#4b4f54', gy + 0.008, 0.015)
      }
    }
    // Narrow individual stalls with open stretches between parked groups.
    // Run the last pair down the short transition beside the parapet.
    const bayDepth = 1.72, bayX = left + 0.155 + bayDepth / 2
    const paint = '#f2c955'
    const covered = new Set([2, 5, 6, 13, 33, 46])
    const occupied = new Set([1, 2, 5, 6, 7, 13, 21, 23, 29, 32, 33, 35, 39, 42, 43, 46, 47, 48])
    const surfaceY = (z: number) => roadY - 0.03 * Math.max(0, (z - throat) / rampLength)
    const stroke = (x: number, a: number, b: number) => {
      const fall = surfaceY(a) - surfaceY(b)
      k.boxes.push([x, (surfaceY(a) + surfaceY(b)) / 2 + 0.008, (a + b) / 2,
        0.069, 0.012, Math.hypot(b - a, fall), paint, 0, Math.atan2(fall, b - a)])
    }
    for (const [start, end] of [[bZ0, stairZ0 - 0.68], [stairZ1 + 0.46, bZ1 - 0.09]]) {
      for (const x of [bayX - bayDepth / 2, bayX + bayDepth / 2]) {
        if (start < throat) stroke(x, start, Math.min(throat, end))
        if (end > throat) stroke(x, throat, end)
      }
      const count = Math.round((end - start) / 0.94)
      const pitch = (end - start) / count
      for (let i = 0; i <= count; i++) {
        const z = start + pitch * i
        k.slab([bayX, z, bayDepth - 0.069, 0.056], paint, surfaceY(z) + 0.014, 0.012)
        if (i === count || end > throat || !occupied.has(i)) continue
        const seed = i * 13 + 1
        const cz = z + 0.5 * pitch + 0.046 * Math.sin(seed)
        const cx = bayX + 0.035 * Math.sin(i)
        // The standard kit uses seed % 4 === 2 for a rigid roof.
        const openSeed = seed % 4 === 2 ? seed + 1 : seed
        if (covered.has(i)) covers.push(coveredScooter(lot, detail, cx, roadY, cz, openSeed))
        else lot.scooter(cx, roadY, cz, Math.PI / 2, openSeed)
      }
    }
    // Red campus fire hydrant standing on the open lawn east of the sidewalk (Photo 9)
    const [hx, hz] = hydrantPos
    const hy = terrainService.getHeight(hx, hz) + 0.12
    k.cylinders.push([hx, hy + 0.42, hz, 0.16, 0.84, 0.16, '#9c2c2c'])
    k.cylinders.push([hx, hy + 0.86, hz, 0.2, 0.08, 0.2, '#b33434'])
    k.boxes.push([hx, hy + 0.62, hz, 0.28, 0.1, 0.1, '#8c2626'])
  }

  // 3f. Ashlar stone retaining walls with double-tier trimmed hedges & linear slot drain
  // framing the west edge of Library West Forecourt overlooking Sundial Plaza (Photo 17)
  {
    const { wallX, wallHeight, zSegments, drainX } = forecourtEdgeWall
    const fy = terrainService.getHeight(wallX, 0) + 0.12
    // Recessed stainless-steel linear slot drain along the forecourt edge (Photo 17 bottom-left)
    k.slab([drainX, 0, 0.16, 53.0], '#2c2f32', fy + 0.025, 0.024)
    k.slab([drainX - 0.09, 0, 0.04, 53.0], '#7a7d7f', fy + 0.028, 0.024)
    k.slab([drainX + 0.09, 0, 0.04, 53.0], '#7a7d7f', fy + 0.028, 0.024)
    // Beige ashlar stone block retaining walls topped with dense green boxwood + red Photinia hedge
    for (const [za, zb] of zSegments) {
      const zc = (za + zb) / 2
      const zLen = zb - za
      // Main ashlar stone block retaining wall with crisp overhang stone cap
      k.walls.push([wallX, fy + wallHeight / 2, zc, 2.6, wallHeight, zLen, '#aba08b'])
      k.slab([wallX, zc, 2.78, zLen + 0.16], '#bfb49f', fy + wallHeight + 0.05, 0.1)
      k.slab([wallX, zc, 2.41, zLen - 0.29], '#4f4133', fy + wallHeight + 0.061, 0.043)
    }
  }

  // 3g. Telecom shelter, protective cage, pedestal and staked trees (Photo 19)
  {
    const {
      towerPos: [tx, tz],
      shelterCenter: [sx, sz],
      shelterSize: [sw, sh, sd],
      yaw,
      lawnTrees,
    } = telecomStation
    const ty = terrainService.getHeight(tx, tz)
    // Circular concrete foundation plinth, anchor-bolt flange & red "通信设备" sign collar on telecom tower
    k.cylinders.push([tx, ty + 0.16, tz, 1.65, 0.32, 1.65, '#9d9d97'])
    k.cylinders.push([tx, ty + 0.36, tz, 1.12, 0.08, 1.12, '#62666a'])
    k.cylinders.push([tx, ty + 2.45, tz, 0.78, 0.24, 0.78, '#a6262a'])

    // Light-grey metal telecom equipment shelter on low concrete pad (Photo 19 right)
    const sy = terrainService.getHeight(sx, sz)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const put = (u: number, yOff: number, v: number, w: number, h: number, d: number, col: string) => {
      k.boxes.push([sx + u * c + v * s, sy + yOff, sz - u * s + v * c, w, h, d, col, yaw])
    }
    put(0, 0.11, 0, sw + 0.28, 0.22, sd + 0.28, '#8f918d')
    put(0, 0.22 + sh / 2, 0, sw, sh, sd, '#c6cacb')
    // Dark overhanging flat roof cap
    put(0, 0.22 + sh + 0.05, 0, sw + 0.22, 0.1, sd + 0.22, '#454a4f')
    // Side intake louvers & AC condenser module
    put(-sw / 2 - 0.03, 1.52, -0.35, 0.06, 0.56, 0.52, '#4c5257')
    put(sw / 2 + 0.16, 1.85, 0, 0.32, 0.58, 0.72, '#d6d7d2')
    // Protective white steel equipment cage attached to the west/front face + yellow high-voltage sign
    const cageU = -0.15,
      cageV = -sd / 2 - 0.52
    put(cageU, 0.22 + 0.75, cageV, 1.45, 0.05, 1.0, '#c9cdcf')
    put(cageU, 0.22 + 0.08, cageV, 1.45, 0.05, 1.0, '#c9cdcf')
    for (let gi = -3; gi <= 3; gi++) {
      put(cageU + gi * 0.22, 0.22 + 0.75, cageV - 0.48, 0.035, 1.38, 0.035, '#cfd3d5')
      put(cageU + gi * 0.22, 0.22 + 0.75, cageV + 0.48, 0.035, 1.38, 0.035, '#cfd3d5')
    }
    put(cageU - 0.35, 1.15, cageV - 0.51, 0.32, 0.26, 0.02, '#e2c236')

    // Deciduous trees with circular soil pits and timber stakes
    for (const [ti, [lx, lz]] of lawnTrees.entries()) {
      const ly = terrainService.getHeight(lx, lz)
      trees.push([lx, ly, lz, 8.1 + 0.7 * Math.sin(ti * 1.9), 3.9, ti * 2.2])
      k.disk(lx, lz, 0.88, ly + 0.055, '#4c3e30')
      for (const a of [0.5, 2.59, 4.69]) {
        detail.stem(
          [lx + 0.95 * Math.cos(a), ly, lz + 0.95 * Math.sin(a)],
          [lx + 0.14 * Math.cos(a), ly + 2.55, lz + 0.14 * Math.sin(a)],
          0.032,
          0.025,
          ti % 2 ? '#8f969c' : '#5e4c3b',
        )
      }
    }
  }

  // 3e. Continuous raised dark-granite planter along north edge of Library West Forecourt
  // with upward tree spotlights, yellow-collar trees & north-side yellow e-scooter bays (Photo 8)
  {
    const { xStart, xEnd, zCenter, depth, height, scooterBayZ } = westPlazaNorthPlanter
    const len = xEnd - xStart
    const cx = (xStart + xEnd) / 2
    const py = terrainService.getHeight(cx, zCenter) + 0.13
    // Dark granite retaining block walls & crisp stone coping
    k.boxes.push([cx, py + height / 2, zCenter, len, height, depth, '#545553'])
    k.slab([cx, zCenter, len + 0.14, depth + 0.14], '#686966', py + height + 0.04, 0.08)
    // Dark mulch/shrub bed inside planter
    k.boxes.push([cx, py + height + 0.003, zCenter, len - 0.36, 0.1, depth - 0.36, '#39322b'])
    // Apply limewash on the trunk mesh so the paint follows its taper.
    for (let i = 0; i < 4; i++) {
      const tx = xStart + 3.2 + i * 6.5
      apronTrees.push([tx, py + height, zCenter, 8.6 + 0.5 * Math.sin(i * 1.8), 4.2, i * 2.1])
      // Upward landscape spotlight beside each tree
      glow.lit.push([tx + 0.55, py + height + 0.08, zCenter - 0.55, 0.14, 0.12, 0.14, '#ffe7a6'])
      heads.push([tx + 0.55, py + height + 0.65, zCenter - 0.55])
    }
    // Yellow diagonal e-scooter parking stripes & parked scooters along north face of planter (Photo 8)
    k.slab([cx, scooterBayZ - 0.75, len, 0.075], '#c9a63a', py + 0.035, 0.016)
    for (let x = xStart + 0.6; x <= xEnd - 0.6; x += 1.55) {
      k.slab([x, scooterBayZ, 0.07, 1.55, 0.32], '#c9a63a', py + 0.035, 0.016)
      if (Math.round(x) % 3 === 0) {
        lot.scooter(x + 0.45, py + 0.03, scooterBayZ + 0.15, Math.PI + 0.28, Math.round(x))
      }
    }
  }

  // 3c. Library NW Annex west-side walkway, double-tier Photinia/holly hedge,
  // cantilevered glass entrance canopy with underside LED, AC units, & corner curved bed (Photos 4 & 6)
  {
    const {
      walkwayCenter: [wx, wz],
      walkwayWidth,
      walkwayLength,
      hedgeX,
      hedgeZStart,
      hedgeZEnd,
      canopyCenter: [cx, cz],
      cornerBedCenter: [bx, bz],
      lawnTrees,
    } = annexWestZone
    const baseY = terrainService.getHeight(wx, wz) + 0.15
    // Dark rectangular stone walkway along NW Annex west face with crisp border curbs
    k.pave([wx, wz, walkwayWidth, walkwayLength], '#6e706d', baseY + 0.012, 0.06)
    for (const side of [-1, 1]) {
      k.slab([wx + side * (walkwayWidth / 2 + 0.09), wz, 0.18, walkwayLength], '#4f514f', baseY + 0.032, 0.07)
    }
    // Double-tier foundation hedge bed along NW Annex west glass facade (leaving doorway gap at cz)
    for (let z = hedgeZStart; z <= hedgeZEnd; z += 0.72) {
      if (Math.abs(z - cz) < 1.35) continue
      const hy = terrainService.getHeight(hedgeX, z) + 0.12
      // Front lower dark-purple Photinia trim row
      k.foliage.push([hedgeX - 0.36, hy + 0.38, z, 0.62, 0.56, 0.68, '#4e2c2e'])
      // Back taller rounded green holly/boxwood shrubs
      k.foliage.push([
        hedgeX + 0.28,
        hy + 0.74,
        z,
        0.92,
        0.95 + 0.14 * Math.sin(z * 1.7),
        0.88,
        Math.round(z) % 2 ? '#36582a' : '#2d4b24',
      ])
    }
    // West entrance cantilevered flat canopy with bright underside LED light strip (Photo 6)
    const cy = terrainService.getHeight(cx, cz) + 0.12
    k.boxes.push([cx, cy + 3.45, cz, 1.55, 0.16, 3.1, '#2c333a'])
    glow.lit.push([cx - 0.12, cy + 3.35, cz, 1.18, 0.04, 2.75, '#fff6df'])
    heads.push([cx - 0.4, cy + 3.15, cz])
    // Corner curved shrub bed & dual stacked AC units at NW corner of Library Annex (Photo 4)
    const cby = terrainService.getHeight(bx, bz) + 0.14
    k.disk(bx, bz, 2.15, cby + 0.09, '#4c4e4a')
    k.disk(bx, bz, 1.98, cby + 0.13, '#3b5228')
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      k.foliage.push([
        bx + Math.cos(a) * 1.15,
        cby + 0.52,
        bz + Math.sin(a) * 1.15,
        0.95,
        0.78,
        0.95,
        i % 2 ? '#3a572a' : '#532d2f',
      ])
    }
    // Dual stacked white AC condenser units against NW Annex north glass wall (Photo 4)
    for (const ay of [0.58, 1.42]) {
      k.boxes.push([229.6, cby + ay, -45.35, 0.92, 0.68, 0.42, '#d9d8d0'])
      k.cylinders.push([229.45, cby + ay, -45.57, 0.46, 0.04, 0.46, '#4c5154', 0, Math.PI / 2])
    }
    // White-trunk deciduous trees with circular dark-soil tree pits in the west lawn (Photo 6)
    for (const [ti, [lx, lz]] of lawnTrees.entries()) {
      const ly = terrainService.getHeight(lx, lz)
      apronTrees.push([lx, ly, lz, 8.2 + 0.6 * Math.sin(ti * 2.1), 4.1, ti * 1.4])
      k.disk(lx, lz, 0.85, ly + 0.145, '#4c3e30')
    }
  }

  // 4. White-trunk deciduous trees with tripod wooden support stakes in the wedge lawn (Photo 1)
  for (const [i, [x, z]] of wedgeLawnTrees.entries()) {
    const y = terrainService.getHeight(x, z)
    const h = 7.4 + 0.85 * Math.sin(i * 1.9)
    trees.push([x, y, z, h, 3.8 + 0.4 * Math.cos(i * 1.3), i * 1.7])
    // Three-legged wooden tripod support stakes
    for (const a of [0.3, 2.39, 4.49]) {
      const fx = x + 0.72 * Math.cos(a)
      const fz = z + 0.72 * Math.sin(a)
      const tx = x + 0.12 * Math.cos(a)
      const tz = z + 0.12 * Math.sin(a)
      detail.stem([fx, y, fz], [tx, y + 2.15, tz], 0.036, 0.028, '#5a4938')
    }
  }

  // 5. Party History Timeline Wall structural frame, bold crimson header, plinth & right LED glow (Video 00:19–00:24)
  // Oriented cleanly parallel to ExhibitionWalk (exhibitYaw), facing NW (-v):
  // +u is NE / viewer-LEFT (crimson title monolith), -u is SW / viewer-RIGHT (中共二十大 + red poster lightbox).
  const {
    center: [wx, wz],
    length: wl,
    height: wh,
    depth: wd,
    yaw: wyaw,
    plinthHeight,
    plinthDepth,
  } = partyHistoryWall
  const wy = terrainService.getHeight(wx, wz) + 0.15

  // Low grass & granite curb plinth under the wall
  k.boxes.push([wx, wy + plinthHeight / 2, wz, wl + 0.8, plinthHeight, plinthDepth, '#7c7e78', wyaw])
  k.turf.push([wx, wy + plinthHeight + 0.015, wz, wl + 0.5, 0.04, plinthDepth - 0.14, '#567435', wyaw])
  // Crimson title monolith core on viewer-LEFT (+u)
  const titleLen = wl * 0.115
  const [tx, tz] = wallPoint(wl / 2 - titleLen / 2, 0)
  k.boxes.push([tx, wy + plinthHeight + wh / 2, tz, titleLen, wh, wd, '#941d22', wyaw])
  // Main timeline backing core on viewer-RIGHT (-u)
  const headerLen = wl * 0.885
  const [hx, hz] = wallPoint(-wl * 0.0575, 0)
  k.boxes.push([hx, wy + plinthHeight + wh / 2, hz, headerLen, wh, wd, '#686b6e', wyaw])
  // Bold crimson continuous top header beam across the entire wall (Video 00:20–00:24)
  k.boxes.push([wx, wy + plinthHeight + wh - 0.13, wz, wl + 0.12, 0.31, wd + 0.08, '#941d22', wyaw])
  // Thin crimson vertical end fins framing both ends of the wall
  for (const endU of [wl / 2 - 0.03, -wl / 2 + 0.03]) {
    const [ex, ez] = wallPoint(endU, 0)
    k.boxes.push([ex, wy + plinthHeight + wh / 2, ez, 0.08, wh, wd + 0.05, '#941d22', wyaw])
  }
  // Vertical dividers at the joints of the 20 brushed silver-grey timeline panels
  const faceWidth = wl * (2048 - 234 - 186) / 2048
  for (let i = 0; i <= 20; i++) {
    const [px, pz] = wallPoint(wl * (0.5 - 234 / 2048) - faceWidth * i / 20, -wd / 2 - 0.017)
    k.steel.push([px, wy + plinthHeight + wh * 0.435, pz, i % 4 ? 0.012 : 0.022,
      wh * 0.86, 0.017, '#64676b', wyaw])
  }
  // Illuminated SW-end vertical poster lightbox glow (Video 00:21–00:24)
  const [lx, lz] = wallPoint(-wl / 2 + 0.92, -(wd / 2 + 0.025))
  const [lhx, lhz] = wallPoint(-wl / 2 + 0.92, -0.75)
  glow.lit.push([lx, wy + plinthHeight + 1.08, lz, 0.78, 1.32, 0.02, '#fff9ee', wyaw])
  heads.push([lhx, wy + plinthHeight + 1.35, lhz])

  const canopies = covers.length ? mergeGeometries(covers, false) : null
  for (const cover of covers) cover.dispose()
  return {
    lot,
    glow,
    canopies,
    plazaGeo,
    bermGeo,
    stakesGeo: detail.geometry(),
    heads,
    pathLamps,
    corridorLamps,
    trees,
    apronTrees,
    wallY: wy + plinthHeight,
  }
}

export function ZhijingOuterZone({ night }: { night: boolean }) {
  const layout = useMemo(() => buildStaticLayout(), [])
  const partyTex = useMemo(() => createPartyHistoryTexture(), [])
  const totemGeo = useMemo(
    () => new CylinderGeometry(0.32, 0.32, 2.08, 20, 1, false, -Math.PI * 0.48, Math.PI * 0.96),
    [],
  )
  const totemTextures = useMemo(() => outerDisplayTotems.map((t) => createSpiritTotemTexture(t.title)), [])

  const {
    center: [wx, wz],
    length: wl,
    height: wh,
    depth: wd,
    yaw: wyaw,
  } = partyHistoryWall

  return (
    <group>
      {/* Unified campus stone paving for outer plaza apron and curved walkways (matches ExhibitionWalk & LibraryGarden) */}
      <mesh geometry={layout.plazaGeo} receiveShadow>
        <CampusSurface
          id="precast_stone_paving"
          color={night ? '#6e6c66' : '#a8a59b'}
          repeat={[0.29, 0.55]}
        />
      </mesh>

      {/* Sloped green grass embankment rising from east road curb to Zhijing East apron (Photos 10–12) */}
      <mesh geometry={layout.bermGeo} receiveShadow>
        <CampusSurface id="grass_ground" color={night ? '#64834c' : '#729d50'} repeat={[0.6, 0.6]} />
      </mesh>

      {/* Structural fixtures, light columns, display totem backplates, pergola, scooters, wall frame & plinth */}
      <StreetParking layout={layout.lot} />
      {layout.canopies && (
        <mesh geometry={layout.canopies} castShadow receiveShadow>
          <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.81} />
        </mesh>
      )}

      {/* Curved brushed-steel Spirit of the CPC monoliths (Photos 1 & 5) */}
      {outerDisplayTotems.map(({ pos: [tx, tz], yaw }, idx) => {
        const ty = terrainService.getHeight(tx, tz) + 0.16
        return (
          <mesh
            key={idx}
            geometry={totemGeo}
            position={[tx, ty + 1.04, tz]}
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

      {/* Wooden tripod stakes */}
      <mesh geometry={layout.stakesGeo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      <LibraryVerge />
      <TreeStand plants={layout.apronTrees} limewash />
      {/* Wedge lawn deciduous trees */}
      <TreeStand plants={layout.trees} range={210} species="Ash Small" limewash />

      {/* Party History Timeline Wall front face (facing NW onto open diagonal plaza) */}
      <mesh
        position={[
          wx - (wd / 2 + 0.014) * Math.sin(wyaw),
          layout.wallY + wh / 2,
          wz - (wd / 2 + 0.014) * Math.cos(wyaw),
        ]}
        rotation={[0, wyaw + Math.PI, 0]}
        receiveShadow
      >
        <planeGeometry args={[wl, wh]} />
        <meshStandardMaterial
          map={partyTex}
          alphaTest={0.5}
          roughness={0.62}
          metalness={0.08}
          emissive={night ? '#26221c' : '#000000'}
          emissiveIntensity={night ? 0.35 : 0}
        />
      </mesh>

      {/* Nighttime illumination for light columns and Party History LED display */}
      {night && (
        <>
          <SiteKit kit={layout.glow} />
          {layout.pathLamps.map(([x, y, z]) => (
            <pointLight key={x} position={[x, y, z]} distance={4.6} intensity={1.45} decay={2} color="#ffe1b7" />
          ))}
          {zhijingEastRoad.bermLampZs.map((z) => (
            <pointLight key={z} position={[zhijingEastRoad.bermEastX + 0.28, 6.46, z]} color="#fff1da" intensity={37} distance={18} decay={2} />
          ))}
          <PathLighting heads={layout.pathLamps} radius={1.48} strength={0.49} />
          <PathLighting heads={layout.corridorLamps} radius={2} strength={0.51} cool />
          <PathLighting heads={layout.heads} radius={6.5} strength={1.55} />
        </>
      )}
    </group>
  )
}
