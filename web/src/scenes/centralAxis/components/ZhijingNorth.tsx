import { useMemo } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Detail, DetailMesh, steel } from '../../../engine/components/CampusDetail'
import { Kit } from '../../../engine/components/SiteKit'
import { avenueHeight, walkLift, westGrade } from '../../../config/westGrade'

const wallBeige = '#e0d2b8'
const wallPilaster = '#e6d9c2'
const wallJoint = '#bfb198'
const darkEave = '#2a323b'
const curbColor = '#b4b5af'
const trimGranite = '#d2d3cd'

// ============================================================================
// Procedural Textures (Granite Pavers, Grass-Paver Grid, Lantern Lattice,
// Granite Pedestal & Gold Confucius Inscription, Bronze Relief)
// ============================================================================

function createGranitePaverTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#c5c7c2'
  ctx.fillRect(0, 0, 512, 512)

  // Running-bond rectangular light-grey granite blocks matching Video 1 & 2
  const rows = 16
  const cols = 4
  const rh = 512 / rows
  const cw = 512 / cols
  let seed = 419
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5)
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset
      const y = r * rh
      const v = 186 + Math.floor((rand() - 0.5) * 28)
      const warm = Math.floor((rand() - 0.5) * 6)
      ctx.fillStyle = `rgb(${v + warm}, ${v + warm}, ${v - 2})`
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4)
      // Fine granite speckle
      for (let s = 0; s < 14; s++) {
        const sx = x + 3 + rand() * (cw - 6)
        const sy = y + 3 + rand() * (rh - 6)
        const sv = v + (rand() > 0.5 ? 16 : -20)
        ctx.fillStyle = `rgba(${sv},${sv},${sv},0.45)`
        ctx.fillRect(sx, sy, 2, 2)
      }
    }
    // Crisp dark mortar line
    ctx.fillStyle = '#8b8e89'
    ctx.fillRect(0, r * rh, 512, 2)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

function createGrassPaverTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!

  // Concrete paver base
  ctx.fillStyle = '#c4c5be'
  ctx.fillRect(0, 0, 512, 512)

  // Interlocking concrete hollow-grid grass pavers (植草砖) matching Video 1 & 2
  const cellsX = 8
  const cellsY = 8
  const cw = 512 / cellsX
  const ch = 512 / cellsY
  let seed = 907
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

  for (let row = 0; row < cellsY; row++) {
    const shift = (row % 2) * (cw * 0.5)
    for (let col = -1; col <= cellsX; col++) {
      const cx = col * cw + shift
      const cy = row * ch
      // Subtle concrete block shade
      const cv = 188 + Math.floor((rand() - 0.5) * 18)
      ctx.fillStyle = `rgb(${cv},${cv + 1},${cv - 3})`
      ctx.fillRect(cx + 1, cy + 1, cw - 2, ch - 2)
      ctx.strokeStyle = '#979991'
      ctx.lineWidth = 2
      ctx.strokeRect(cx + 1, cy + 1, cw - 2, ch - 2)

      // Two recessed soil/grass pockets per block
      for (const px of [0.16, 0.56]) {
        const gx = cx + cw * px
        const gy = cy + ch * 0.2
        const gw = cw * 0.28
        const gh = ch * 0.6
        // Dark shadow rim inside concrete hole
        ctx.fillStyle = '#4e5938'
        ctx.fillRect(gx, gy, gw, gh)
        // Lush grass fill
        const gr = 86 + Math.floor(rand() * 24)
        const gg = 110 + Math.floor(rand() * 28)
        const gb = 52 + Math.floor(rand() * 16)
        ctx.fillStyle = `rgb(${gr},${gg},${gb})`
        ctx.fillRect(gx + 2, gy + 2, gw - 4, gh - 4)
        // Grass blade micro-specks
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = rand() > 0.4 ? '#7c9448' : '#4a5f2d'
          ctx.fillRect(gx + 2 + rand() * (gw - 5), gy + 2 + rand() * (gh - 5), 2, 3)
        }
      }
    }
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  return tex
}

function createLanternLatticeTexture(night: boolean): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 1024
  const ctx = c.getContext('2d')!

  // Backlit cream-gold diffuser behind geometric diamond-chevron fretwork (Video 1 00:00.000)
  ctx.fillStyle = night ? '#ffe49e' : '#e6dfb8'
  ctx.fillRect(0, 0, 256, 1024)

  // Subtle vertical warm gradient
  const grad = ctx.createLinearGradient(0, 0, 256, 0)
  grad.addColorStop(0, 'rgba(70,65,45,0.22)')
  grad.addColorStop(0.5, 'rgba(255,250,225,0.12)')
  grad.addColorStop(1, 'rgba(70,65,45,0.22)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 1024)

  // Crisp charcoal geometric chevron/lattice fretwork
  ctx.strokeStyle = '#2c3135'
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
  // Outer dark frame borders
  ctx.lineWidth = 22
  ctx.strokeRect(11, 11, 234, 1002)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createConfuciusInscriptionTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 680
  const ctx = c.getContext('2d')!

  // Matte dark charcoal-brown granite stone matching uploaded photo
  const bg = ctx.createLinearGradient(0, 0, 0, 680)
  bg.addColorStop(0, '#44413e')
  bg.addColorStop(0.5, '#3b3937')
  bg.addColorStop(1, '#312f2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1024, 680)

  // Subtle natural granite speckle
  let seed = 1337
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 1024
    const y = rand() * 680
    const s = 48 + Math.floor(rand() * 34)
    ctx.fillStyle = `rgba(${s},${s - 2},${s - 3},0.28)`
    ctx.fillRect(x, y, 2, 2)
  }

  // Subtle carved shadow + brushed gold KaiTi inscription matching uploaded photo verbatim
  const drawGold = (text: string, x: number, y: number, font: string, align: CanvasTextAlign = 'center') => {
    ctx.font = font
    ctx.textAlign = align
    ctx.fillStyle = 'rgba(20,16,10,0.65)'
    ctx.fillText(text, x + 2, y + 2)
    ctx.fillStyle = '#d9bf7a'
    ctx.fillText(text, x, y)
  }

  drawGold('孔  子', 512, 165, 'bold 62px "KaiTi", "STKaiti", "SimSun", serif', 'center')
  drawGold('（公元前551—公元前479年）', 512, 226, '32px "KaiTi", "STKaiti", "SimSun", serif', 'center')

  const lines = [
    '名丘，字仲尼，春秋鲁国陬邑人（今山东曲阜人）。春秋末期',
    '思想家、政治家、教育家，儒家学派创始人。曾删《诗》《书》，订',
    '《礼》《乐》，赞《周易》，作《春秋》。聚徒讲学，弟子凡三千之',
    '众，身通六艺者七十二人，后世尊为“至圣先师”。',
  ]
  const startY = 328
  const lineGap = 68
  lines.forEach((line, idx) => {
    const x = idx === 0 ? 116 : 66
    drawGold(line, x, startY + idx * lineGap, '31px "KaiTi", "STKaiti", "SimSun", serif', 'left')
  })

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function createDarkGraniteTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#3d3b39'
  ctx.fillRect(0, 0, 256, 256)
  let seed = 771
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 3200; i++) {
    const v = 42 + Math.floor(rand() * 38)
    ctx.fillStyle = `rgba(${v},${v - 1},${v - 2},0.35)`
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2)
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  return tex
}

// ============================================================================
// Organic Curved Hardscape & Terrain-Conforming Surfaces
// ============================================================================

// Elevation of the north forecourt smoothly ramping from the blue track south curb
// (z = -91.5) down to the flat courtyard datum (+0.145) at z = -83.8.
export function zhijingNorthForecourtY(x: number, z: number): number {
  const t = Math.max(0, Math.min(1, (-z - 83.8) / (91.5 - 83.8)))
  const smooth = t * t * (3 - 2 * t)
  const blueTop = avenueHeight(x) + walkLift(x, false) - 0.005
  return 0.145 * (1 - smooth) + blueTop * smooth
}

function buildGradedPatch(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  heightFn: (x: number, z: number) => number,
  nx = 24,
  nz = 16,
  uvScale = 0.28,
): BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= nz; j++) {
      const x = x0 + ((x1 - x0) * i) / nx
      const z = z0 + ((z1 - z0) * j) / nz
      const base = pos.length / 3
      pos.push(x, heightFn(x, z), z)
      uv.push(x * uvScale, -z * uvScale)
      if (i < nx && j < nz) {
        idx.push(base, base + 1, base + nz + 1, base + 1, base + nz + 2, base + nz + 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Smooth East-side curved shrub bed boundary points (mirrored across x = 137 for West side)
function curvedBedInnerCurve(side: -1 | 1): CatmullRomCurve3 {
  const pts: [number, number][] = [
    [137 + side * 12.1, -83.8],
    [137 + side * 7.8, -83.6],
    [137 + side * 5.8, -82.8],
    [137 + side * 5.5, -80.4],
    [137 + side * 5.5, -76.5],
    [137 + side * 6.0, -74.2],
    [137 + side * 7.8, -72.3],
    [137 + side * 11.2, -71.0],
    [137 + side * 15.2, -70.45],
    [137 + side * 17.85, -70.35],
  ]
  return new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)))
}

// Swept chamfered curved granite kerb ribbon following a 2D curve on XZ
function buildCurvedKerb(curve: CatmullRomCurve3, samples = 48, width = 0.2, height = 0.16, baseY = 0.14): BufferGeometry {
  const pos: number[] = []
  const idx: number[] = []
  // 4-point chamfered cross-section in (offsetAcross, y)
  const profile: [number, number][] = [
    [-width / 2, 0],
    [-width / 2, height - 0.025],
    [-width / 2 + 0.025, height],
    [width / 2 - 0.025, height],
    [width / 2, height - 0.025],
    [width / 2, 0],
  ]
  const nProf = profile.length
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const p = curve.getPointAt(t)
    const tang = curve.getTangentAt(t)
    // Right normal in XZ
    const nx = -tang.z
    const nz = tang.x
    const len = Math.hypot(nx, nz) || 1
    const ux = nx / len
    const uz = nz / len
    for (const [off, py] of profile) {
      pos.push(p.x + ux * off, baseY + py, p.z + uz * off)
    }
    if (i > 0) {
      const prev = (i - 1) * nProf
      const curr = i * nProf
      for (let j = 0; j < nProf - 1; j++) {
        idx.push(prev + j, curr + j, curr + j + 1, prev + j, curr + j + 1, prev + j + 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Curved mounded lawn inside each symmetrical courtyard shrub bed
function buildCurvedBedTurf(side: -1 | 1): BufferGeometry {
  const curve = curvedBedInnerCurve(side)
  const pts = curve.getPoints(36)
  const shape = new Shape()
  // Note Shape lies on XY, we rotateX(-PI/2) so shape (x, y) -> world (x, 0, -y)
  shape.moveTo(pts[0].x, -pts[0].z)
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, -pts[i].z)
  // Close along building wing inner face & north wing gable line
  const wingFaceX = 137 + side * 17.95
  shape.lineTo(wingFaceX, 82.0)
  shape.lineTo(137 + side * 12.1, 83.8)
  shape.closePath()

  const g = new ShapeGeometry(shape, 1)
  g.rotateX(-Math.PI / 2)
  // Gentle mounded crown inside bed so turf rises softly inside the kerb
  const p = g.attributes.position
  const uv = g.attributes.uv
  const cx = 137 + side * 12.5
  const cz = -77.5
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const d = Math.hypot((x - cx) / 6.5, (z - cz) / 6.5)
    const crown = 0.1 * Math.max(0, 1 - d * d)
    p.setY(i, 0.255 + crown)
    uv.setXY(i, x * 0.45, -z * 0.45)
  }
  g.computeVertexNormals()
  return g
}

// Curved grass-paver pocket filling the space between the south arc of the shrub bed and z = -69.5
function buildCurvedGrassPaverPocket(side: -1 | 1): BufferGeometry {
  const curve = curvedBedInnerCurve(side)
  // Sample the southern sweeping arc (t ∈ [0.46, 0.96])
  const arcPts: Vector3[] = []
  for (let i = 0; i <= 24; i++) {
    const t = 0.46 + (0.96 - 0.46) * (i / 24)
    arcPts.push(curve.getPointAt(t))
  }
  const shape = new Shape()
  const startX = 137 + side * 5.85
  shape.moveTo(startX, 69.75)
  for (const pt of arcPts) {
    shape.lineTo(pt.x, -pt.z)
  }
  shape.lineTo(137 + side * 16.5, 69.75)
  shape.closePath()

  const g = new ShapeGeometry(shape, 1)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    p.setY(i, 0.151)
    uv.setXY(i, x * 0.52, -z * 0.52)
  }
  g.computeVertexNormals()
  return g
}

// ============================================================================
// High-Detail Sculpted Bronze Confucius Statue & Chamfered Granite Pedestal
// ============================================================================

function buildChamferedBlock(w: number, h: number, d: number, bevel = 0.035): BufferGeometry {
  const hw = w / 2 - bevel
  const hd = d / 2 - bevel
  const shape = new Shape()
  shape.moveTo(-hw, -hd)
  shape.lineTo(hw, -hd)
  shape.lineTo(hw, hd)
  shape.lineTo(-hw, hd)
  shape.closePath()
  const geo = new ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, bevel, 0)
  geo.computeVertexNormals()
  return geo
}

// Build a draped, pleated bronze Confucius sculpture facing -Z (north).
// Local origin y = 0 sits directly on top of the upper granite plinth tier.
function buildConfuciusBronzeGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = []

  // Helper to displace a LatheGeometry with organic sculpted drapery folds & front/back asymmetry
  const makeDrapedLathe = (
    profile: [number, number][],
    radialSegs: number,
    zScale: number,
    foldAmp: number,
    foldFreq: number,
    yOffset = 0,
    zOffset = 0,
  ) => {
    const pts = profile.map(([r, y]) => new Vector2(Math.max(0.002, r), y))
    const g = new LatheGeometry(pts, radialSegs)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i)
      const vy = p.getY(i)
      const vz = p.getZ(i)
      const a = Math.atan2(vz, vx)
      const r = Math.hypot(vx, vz)
      if (r > 0.01) {
        const fold =
          1 +
          foldAmp * Math.sin(a * foldFreq + vy * 1.4) +
          foldAmp * 0.55 * Math.cos(a * (foldFreq + 3) - vy * 2.1)
        p.setXYZ(i, vx * fold, vy + yOffset, vz * zScale * fold + zOffset)
      } else {
        p.setXYZ(i, vx, vy + yOffset, vz + zOffset)
      }
    }
    g.computeVertexNormals()
    const nonIndexed = g.toNonIndexed()
    nonIndexed.deleteAttribute('uv')
    return nonIndexed
  }

  // 1) Main sculpted scholar robe body (y = 0 .. 3.22 m)
  // Wide flared pleated hem -> narrow waist taper -> billowing mid-robe -> broad draped shoulders -> collar
  const robeProfile: [number, number][] = [
    [0.64, 0.0],
    [0.66, 0.14],
    [0.61, 0.36],
    [0.57, 0.72],
    [0.63, 1.12],
    [0.74, 1.56],
    [0.86, 2.02],
    [0.84, 2.46],
    [0.68, 2.86],
    [0.44, 3.12],
    [0.24, 3.28],
  ]
  parts.push(makeDrapedLathe(robeProfile, 36, 0.64, 0.065, 7, 0, 0.02))

  // 2) Flowing flared side sleeve wings (iconic broad sweeping sleeve silhouette from photo)
  for (const s of [-1, 1]) {
    const sleeveArc = new CatmullRomCurve3([
      new Vector3(s * 0.12, 2.66, -0.34),
      new Vector3(s * 0.52, 2.52, -0.26),
      new Vector3(s * 0.78, 2.02, -0.14),
      new Vector3(s * 0.84, 1.38, -0.02),
      new Vector3(s * 0.88, 0.86, 0.06),
    ])
    const tube = new TubeGeometry(sleeveArc, 22, 0.25, 12, false)
    // Taper sleeve width & flatten slightly along Z
    const p = tube.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const t = Math.max(0, Math.min(1, (2.66 - y) / 1.85))
      const flare = 0.85 + 0.35 * Math.sin(t * Math.PI)
      p.setX(i, p.getX(i) * (0.94 + 0.08 * flare))
      p.setZ(i, p.getZ(i) * 0.82)
    }
    tube.computeVertexNormals()
    const ni = tube.toNonIndexed()
    ni.deleteAttribute('uv')
    parts.push(ni)

    // Sweeping diagonal drapery ridges cascading across front sleeves (matches photo's crisp V-folds)
    for (let f = 0; f < 5; f++) {
      const off = f * 0.11
      const ridgeCurve = new CatmullRomCurve3([
        new Vector3(s * (0.04 + f * 0.055), 2.74 - off * 0.55, -0.44 + f * 0.03),
        new Vector3(s * (0.32 + f * 0.085), 2.24 - off * 0.75, -0.41 + f * 0.04),
        new Vector3(s * (0.58 + f * 0.08), 1.56 - off * 0.9, -0.3 + f * 0.05),
        new Vector3(s * (0.76 + f * 0.04), 0.98 - off * 0.65, -0.1 + f * 0.04),
      ])
      const rGeo = new TubeGeometry(ridgeCurve, 16, 0.068 - f * 0.006, 8, false).toNonIndexed()
      rGeo.deleteAttribute('uv')
      parts.push(rGeo)
    }

    // Lower robe hem fold drapes
    for (let b = 0; b < 3; b++) {
      const hemCurve = new CatmullRomCurve3([
        new Vector3(s * (0.28 + b * 0.14), 1.45 - b * 0.15, -0.28 + b * 0.06),
        new Vector3(s * (0.36 + b * 0.14), 0.72, -0.31 + b * 0.08),
        new Vector3(s * (0.44 + b * 0.14), 0.08, -0.26 + b * 0.08),
      ])
      const hGeo = new TubeGeometry(hemCurve, 12, 0.085, 8, false).toNonIndexed()
      hGeo.deleteAttribute('uv')
      parts.push(hGeo)
    }

    // Ceremonial upturned scholar shoes (云头履) peeking from front base hem
    const shoeCurve = new CatmullRomCurve3([
      new Vector3(s * 0.24, 0.12, -0.26),
      new Vector3(s * 0.28, 0.11, -0.44),
      new Vector3(s * 0.29, 0.18, -0.52),
    ])
    const shoe = new TubeGeometry(shoeCurve, 10, 0.115, 10, false).toNonIndexed()
    shoe.deleteAttribute('uv')
    parts.push(shoe)
  }

  // 3) Clasped hands arched mound (拱手礼) tucked into central front sleeve folds
  const claspCurve = new CatmullRomCurve3([
    new Vector3(-0.38, 2.52, -0.34),
    new Vector3(-0.18, 2.74, -0.46),
    new Vector3(0.0, 2.8, -0.49),
    new Vector3(0.18, 2.74, -0.46),
    new Vector3(0.38, 2.52, -0.34),
  ])
  const clasp = new TubeGeometry(claspCurve, 18, 0.155, 10, false).toNonIndexed()
  clasp.deleteAttribute('uv')
  parts.push(clasp)

  // 4) Central carved front apron panel (蔽膝) hanging down the front centerline
  const apronProfile: [number, number][] = [
    [0.24, 0.18],
    [0.25, 0.5],
    [0.24, 1.0],
    [0.22, 1.5],
    [0.19, 1.95],
  ]
  const apron = makeDrapedLathe(apronProfile, 16, 0.35, 0.08, 5, 0, -0.35)
  parts.push(apron)

  // 5) Layered crossing collar (交领) & shoulders
  for (const s of [-1, 1]) {
    const collarCurve = new CatmullRomCurve3([
      new Vector3(s * 0.22, 3.24, -0.04),
      new Vector3(s * 0.24, 3.06, -0.2),
      new Vector3(0, 2.86, -0.31),
    ])
    const colGeo = new TubeGeometry(collarCurve, 12, 0.072, 8, false).toNonIndexed()
    colGeo.deleteAttribute('uv')
    parts.push(colGeo)
  }

  // 6) Sculpted neck, dignified head, facial structure & Confucian scholar's topknot (发髻/儒冠)
  const headProfile: [number, number][] = [
    [0.145, 3.22], // neck base
    [0.132, 3.35], // neck
    [0.165, 3.44], // jaw
    [0.195, 3.58], // cheeks
    [0.205, 3.72], // temples / brow
    [0.19, 3.86], // forehead / crown
    [0.14, 3.95], // top of cranium
    [0.098, 3.99], // topknot base
    [0.115, 4.08], // scholar cap / bun
    [0.075, 4.14], // top cap
    [0.01, 4.16],
  ]
  parts.push(makeDrapedLathe(headProfile, 24, 1.08, 0.02, 4, 0, -0.05))

  // Sculpted ears, brow ridge & nose bridge
  for (const s of [-1, 1]) {
    const earCurve = new CatmullRomCurve3([
      new Vector3(s * 0.2, 3.71, -0.05),
      new Vector3(s * 0.22, 3.63, -0.03),
      new Vector3(s * 0.195, 3.54, -0.05),
    ])
    const ear = new TubeGeometry(earCurve, 8, 0.036, 7, false).toNonIndexed()
    ear.deleteAttribute('uv')
    parts.push(ear)
  }
  const browCurve = new CatmullRomCurve3([
    new Vector3(-0.11, 3.72, -0.23),
    new Vector3(0, 3.73, -0.255),
    new Vector3(0.11, 3.72, -0.23),
  ])
  const brow = new TubeGeometry(browCurve, 10, 0.026, 7, false).toNonIndexed()
  brow.deleteAttribute('uv')
  parts.push(brow)

  const noseCurve = new CatmullRomCurve3([
    new Vector3(0, 3.72, -0.245),
    new Vector3(0, 3.62, -0.282),
    new Vector3(0, 3.58, -0.26),
  ])
  const nose = new TubeGeometry(noseCurve, 8, 0.024, 7, false).toNonIndexed()
  nose.deleteAttribute('uv')
  parts.push(nose)

  // 7) Long flowing sculpted scholar's beard (长须) cascading from chin to upper chest
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.038
    const lenDrop = 0.56 - Math.abs(i) * 0.06
    const beardCurve = new CatmullRomCurve3([
      new Vector3(u * 0.7, 3.53 - Math.abs(i) * 0.015, -0.24 + Math.abs(i) * 0.012),
      new Vector3(u * 0.95, 3.3, -0.295 + Math.abs(i) * 0.014),
      new Vector3(u * 1.05, 3.08, -0.34 + Math.abs(i) * 0.015),
      new Vector3(u * 0.72, 3.53 - lenDrop, -0.375 + Math.abs(i) * 0.015),
    ])
    const bGeo = new TubeGeometry(beardCurve, 14, 0.034 - Math.abs(i) * 0.004, 7, false).toNonIndexed()
    bGeo.deleteAttribute('uv')
    parts.push(bGeo)
  }

  // Sculpted pedestal-contact bronze base pad
  const basePad = makeDrapedLathe(
    [
      [0.72, -0.02],
      [0.72, 0.06],
      [0.66, 0.1],
    ],
    28,
    0.66,
    0.04,
    6,
    0,
    0.01,
  )
  parts.push(basePad)

  const merged = mergeGeometries(parts, false)
  parts.forEach((g) => g.dispose())
  merged.computeVertexNormals()
  return merged
}

// ============================================================================
// Organic Shrub Balls & Ornamental Courtyard Trees (NOT boxy!)
// ============================================================================

function addPhotiniaBall(k: Kit, x: number, y: number, z: number, r: number, seed: number) {
  // Multi-lobe clipped red-tip photinia (红叶石楠球) with dark-green body + subtle bronze-red new shoots
  const tones = ['#38542a', '#436131', '#4c6936', '#5c4b32', '#6e3f32']
  k.foliage.push([x, y + r * 0.52, z, r * 0.92, r * 0.82, r * 0.92, '#354f27', seed])
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7 + seed * 0.7
    const elev = 0.25 + 0.42 * ((i % 3) / 2)
    const dist = r * (0.32 + 0.16 * Math.sin(i * 2.1 + seed))
    const col = i === 1 || i === 5 ? tones[3 + (Math.abs(Math.floor(seed)) % 2)] : tones[i % 3]
    k.foliage.push([
      x + Math.cos(a) * dist,
      y + r * (0.36 + elev * 0.45),
      z + Math.sin(a) * dist,
      r * 0.52,
      r * 0.44,
      r * 0.52,
      col,
      a,
    ])
  }
  // Short dark woody stem beneath foliage
  k.cylinders.push([x, y + 0.12, z, 0.12, 0.26, 0.12, '#4f4034'])
}

function addOrnamentalTree(
  l: Detail,
  x: number,
  y: number,
  z: number,
  height: number,
  seed: number,
  whitewash = true,
) {
  const k = l.pieces
  // Tapered whitewashed lower trunk + natural brown upper trunk + branching limbs
  const splitY = y + height * 0.36
  if (whitewash) {
    l.poles.stem([x, y - 0.05, z], [x, y + 1.25, z], 0.135, 0.11, '#eceae0', 10)
    l.poles.stem([x, y + 1.25, z], [x, splitY, z], 0.108, 0.075, '#594a3c', 8)
    // Subtle yellow pest-tape band (Video 2)
    l.poles.stem([x, y + 1.18, z], [x, y + 1.32, z], 0.118, 0.118, '#d4c038', 10)
  } else {
    l.poles.stem([x, y - 0.05, z], [x, splitY, z], 0.13, 0.08, '#594a3c', 8)
  }
  // 4 diverging upper limbs
  for (let b = 0; b < 4; b++) {
    const a = (b * Math.PI) / 2 + seed * 0.6
    const reach = height * 0.18
    l.poles.stem(
      [x, splitY - 0.1, z],
      [x + Math.cos(a) * reach, splitY + height * 0.24, z + Math.sin(a) * reach],
      0.06,
      0.025,
      '#594a3c',
      6,
    )
  }
  // Layered airy organic evergreen/camphor foliage crown
  const crownY = y + height * 0.6
  const r = height * 0.34
  const greens = ['#3f5c2e', '#4b6b36', '#56763d', '#365027']
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12 + seed * 1.1
    const ring = i < 4 ? 0.22 : 0.56 + 0.18 * Math.sin(i * 1.9)
    const dy = (i < 4 ? 0.36 : -0.14 + 0.28 * Math.cos(i * 2.3)) * r
    k.foliage.push([
      x + Math.cos(a) * r * ring,
      crownY + dy,
      z + Math.sin(a) * r * ring,
      r * (0.56 - (i < 4 ? 0.06 : 0)),
      r * 0.44,
      r * 0.54,
      greens[i % greens.length],
      a,
    ])
  }
}

// ============================================================================
// Refined Zhijing North Courtyard & North Gable Facades (matching Videos 1 & 2)
// ============================================================================

// Recessed ground-floor corner passage portal (架空门洞) + 3 granite entrance steps
// + 2F corridor glazing with railing + side stone planter (Video 1 00:00.000 & 00:02.500)
function addCornerPortal(l: Detail, xFace: number, inwardDir: number) {
  // inwardDir: +1 for West wing (facing East into courtyard), -1 for East wing (facing West)
  const f = l.facade(xFace, -67.65, inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2)
  const k = l.pieces
  const pw = 4.3
  const ph = 3.65
  const depth = 4.6

  // 3 low light-grey granite entrance steps stepping up from courtyard (0.145) to passage (0.48)
  for (let s = 0; s < 3; s++) {
    const stepH = 0.112
    const topY = 0.145 + (s + 1) * stepH
    f.box(0, topY - stepH / 2, 0.42 - s * 0.36, pw + 0.12, stepH, 0.38, s % 2 ? '#c9cac4' : '#bfc1bb')
  }
  // Recessed interior passage floor, bright plaster side walls, shadowed back & ceiling soffit
  f.box(0, 0.44, -depth / 2 - 0.1, pw, 0.1, depth, '#bcbdb8')
  f.box(0, ph + 0.06, -depth / 2 - 0.1, pw + 0.12, 0.14, depth + 0.2, '#cfd1cc')
  for (const s of [-1, 1]) {
    f.box(s * (pw / 2 - 0.08), ph / 2 + 0.15, -depth / 2, 0.18, ph, depth, '#e4e5e0')
  }
  // Dark interior passage back depth + bright side-lit corridor exit cue
  f.box(0, ph / 2 + 0.15, -depth + 0.05, pw, ph, 0.18, '#3d4144')
  f.box(0.85 * inwardDir, ph / 2 - 0.2, -depth + 0.2, 1.4, 2.35, 0.08, '#c8ccc8')
  // Overhead doorway lintel eyebrow & warm recessed ceiling panel
  f.box(0, ph + 0.14, 0.22, pw + 0.56, 0.16, 0.48, '#cbbca4')
  f.box(0, ph - 0.02, -1.6, 1.15, 0.05, 0.36, l.night ? '#fff0c2' : '#eef0ea', l.night ? k.lit : k.boxes)

  // Small cream stone planter box right beside the portal's south jamb (Video 1 00:02.500)
  f.box(inwardDir * (pw / 2 + 0.52), 0.38, 0.42, 0.88, 0.48, 0.62, '#d9cdb5')
  f.box(inwardDir * (pw / 2 + 0.52), 0.64, 0.42, 0.94, 0.06, 0.68, '#ece4d3')
  k.foliage.push([
    xFace + inwardDir * 0.42,
    0.76,
    -67.65 + (pw / 2 + 0.52),
    0.42,
    0.26,
    0.34,
    '#4c6634',
    inwardDir,
  ])

  // 2nd, 3rd, 4th floor large corridor/stairwell glazing directly above the portal
  for (let fl = 1; fl < 4; fl++) {
    const fy = 2.0 + fl * 3.65
    f.pane(0, fy, 0.04, pw - 0.25, 2.82, 3, true)
    f.box(0, fy - 1.48, 0.12, pw + 0.15, 0.14, 0.24, '#c7b89f')
  }
  // 5th floor continuous clerestory above portal
  f.pane(0, 16.95, 0.1, pw + 0.2, 2.45, 3)
}

// Refined courtyard window bay matching Video 1 & Confucius close-up photo:
// tall dark-framed recessed window with horizontal transom, side vent casement, sheer curtain reflection
function addZhijingWindow(
  f: ReturnType<Detail['facade']>,
  u: number,
  fy: number,
  w: number,
  h: number,
  fl: number,
  seed: number,
  night: boolean,
  k: Kit,
) {
  const lit = night && (seed * 7 + fl * 5) % 9 < 3
  // Dark outer reveal box
  f.box(u, fy, 0.03, w + 0.16, h + 0.12, 0.08, '#232c33')
  // Glass pane with varied natural sky/curtain reflection tones
  const dayGlass = ['#536c7a', '#637a84', '#465e6c', '#6e8188'][seed % 4]
  f.box(u, fy, 0.075, w, h, 0.04, lit ? '#f2d9a4' : dayGlass, lit ? k.lit : k.glass)
  // Subtle sheer interior vertical curtain hint on lower 4 floors (matches Confucius close-up!)
  if (!lit && fl < 4 && seed % 3 !== 0) {
    f.box(u - w * 0.24, fy - 0.04, 0.092, w * 0.34, h - 0.12, 0.02, '#8b999a')
  }
  // Crisp dark-charcoal aluminum frame, transom & side vent casement
  f.box(u, fy + h * 0.22, 0.112, w, 0.052, 0.06, steel)
  f.box(u, fy - h * 0.2, 0.112, w, 0.044, 0.055, steel)
  f.box(u + w * 0.16, fy, 0.112, 0.048, h, 0.06, steel)
  for (const s of [-1, 1]) {
    f.box(u + s * (w / 2), fy, 0.112, 0.052, h + 0.06, 0.065, steel)
    f.box(u, fy + s * (h / 2), 0.112, w + 0.06, 0.054, 0.065, steel)
  }
  // Beveled stone sill & upper lintel drip
  f.box(u, fy - h / 2 - 0.085, 0.14, w + 0.26, 0.11, 0.22, '#bfb096')
}

// White AC outdoor unit with crisp fan grille & brackets (ground pad on 1F, brackets on 2F–4F)
function addZhijingAc(f: ReturnType<Detail['facade']>, u: number, y: number, v: number, onGround = false) {
  f.ac(u, y, v)
  // Blue brand badge & side grille accent
  f.box(u + 0.24, y + 0.14, v + 0.205, 0.12, 0.055, 0.02, '#2d6ea3')
  if (onGround) {
    f.box(u, y - 0.39, v, 0.88, 0.14, 0.48, '#a6a49b')
  } else {
    for (const s of [-1, 1]) {
      f.box(u + s * 0.28, y - 0.44, v - 0.05, 0.036, 0.24, 0.04, steel, undefined, 0, 0.55)
    }
  }
}

function addCentralLinkNorthFacade(l: Detail, night: boolean) {
  // Central Link North Face: x ∈ [119, 155] (width 36), z = -53.0, facing North (yaw = PI)
  const f = l.facade(137, -53.04, Math.PI)
  const k = l.pieces

  // Dry-hung beige stone tile horizontal & vertical seam lines (matching Confucius photo)
  for (let row = 0; row < 22; row++) {
    f.box(0, 0.65 + row * 0.72, 0.015, 35.8, 0.018, 0.025, wallJoint)
  }
  // 13 projecting vertical stone pilasters dividing 12 tall window bays
  const bays = 12
  const pitch = 34.8 / bays
  for (let i = 0; i <= bays; i++) {
    const u = -17.4 + i * pitch
    f.box(u, 8.95, 0.16, 0.82, 17.9, 0.34, wallPilaster)
    if (i < bays) {
      const bu = u + pitch / 2
      for (let fl = 0; fl < 4; fl++) {
        const fy = 2.02 + fl * 3.65
        addZhijingWindow(f, bu, fy, 1.56, 2.58, fl, i * 3 + fl + 1, night, k)
      }
      // 5th floor continuous dark-framed clerestory glazing
      f.pane(bu, 16.38, 0.08, 2.08, 2.24, 2)
    }
  }

  // Authentic white AC outdoor units matching Video 1 (00:01.000 - 00:01.500):
  // Placed cleanly on stone piers/spandrels without overlapping the Confucius statue!
  const acSpecs: [bayIdx: number, fl: number, doubleStack?: boolean][] = [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 0],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 1],
    [2, 2],
    [3, 0],
    [3, 2],
    [3, 3],
    [4, 0],
    [4, 1],
    [4, 3],
    [6, 1],
    [6, 2],
    [7, 0],
    [7, 2],
    [7, 3],
    [8, 0],
    [8, 1],
    [8, 2],
    [9, 0],
    [9, 1],
    [9, 3],
    [10, 0, true],
    [10, 2],
    [11, 0],
    [11, 1],
    [11, 2],
  ]
  for (const [bi, fl, dbl] of acSpecs) {
    const u = -17.4 + (bi + 0.5) * pitch + 0.92
    const y = fl === 0 ? 0.54 : 0.96 + fl * 3.65
    addZhijingAc(f, u, y, 0.36, fl === 0)
    if (dbl) addZhijingAc(f, u, y + 0.72, 0.36, false)
  }

  // Two vertical white PVC downpipes tucked into inner 90° corners (Video 1 00:01.750)
  for (const sx of [-1, 1]) {
    l.poles.stem([137 + sx * 17.74, 0.14, -53.26], [137 + sx * 17.74, 17.9, -53.26], 0.058, 0.058, '#e8e7e0', 8)
  }

  // Deep overhanging dark-charcoal roof eave soffit
  f.box(0, 17.98, 0.82, 37.2, 0.44, 2.05, darkEave)
}

function addInnerWingCourtyardFacade(l: Detail, xFace: number, inwardDir: number, night: boolean) {
  // West Wing inner face (x = 119, inwardDir = +1) or East Wing inner face (x = 155, inwardDir = -1)
  // Spans z ∈ [-82, -53] (length = 29 plan units, center z = -67.5)
  const f = l.facade(xFace, -67.5, inwardDir > 0 ? Math.PI / 2 : -Math.PI / 2)
  const k = l.pieces

  // Stone tile horizontal seam grid
  for (let row = 0; row < 23; row++) {
    const y = 0.65 + row * 0.72
    if (y >= 3.72) f.box(0, y, 0.015, 28.6, 0.018, 0.025, wallJoint)
    else for (const side of [-1, 1]) {
      const edge = 0.15 * inwardDir + side * 2.15
      f.box((edge + side * 14.3) / 2, y, 0.015, 14.3 - side * edge, 0.018, 0.025, wallJoint)
    }
  }

  // Portal sits at world z = -67.65 -> local u along facade:
  // For inwardDir = +1 (yaw = +PI/2): world z = -67.5 - u  => u = +0.15
  // For inwardDir = -1 (yaw = -PI/2): world z = -67.5 + u  => u = -0.15
  const portalU = inwardDir * 0.15
  addCornerPortal(l, xFace, inwardDir)

  // Window bays north & south of the corner portal
  const bayUs = [-12.2, -9.5, -6.8, -4.1, 4.1, 6.8, 9.5, 12.2]
  const pilasterUs = [-13.6, -10.85, -8.15, -5.45, -2.55, 2.55, 5.45, 8.15, 10.85, 13.6]

  for (const pu of pilasterUs) {
    f.box(pu, 9.45, 0.16, 0.82, 18.9, 0.34, wallPilaster)
  }

  bayUs.forEach((bu, idx) => {
    for (let fl = 0; fl < 4; fl++) {
      const fy = 2.02 + fl * 3.65
      addZhijingWindow(f, bu, fy, 1.54, 2.6, fl, idx * 5 + fl + (inwardDir > 0 ? 2 : 9), night, k)
    }
    // 5th floor continuous clerestory glazing
    f.pane(bu, 16.95, 0.08, 2.05, 2.45, 2)
  })

  // Authentic white AC outdoor units along inner wing facades (matching Video 1 00:00.000 & 00:02.500)
  bayUs.forEach((bu, idx) => {
    // Only add dense AC units on the courtyard-facing bays (near central link + portal jamb)
    const isNearPortal = Math.abs(bu - portalU) < 5.0
    for (let fl = 0; fl < 4; fl++) {
      if (isNearPortal && fl < 3) {
        addZhijingAc(f, bu - Math.sign(bu) * 0.85, fl === 0 ? 0.54 : 0.96 + fl * 3.65, 0.36, fl === 0)
      } else if ((idx + fl) % 2 === 0) {
        const y = fl === 0 ? 0.54 : 0.96 + fl * 3.65
        addZhijingAc(f, bu + 0.88, y, 0.36, fl === 0)
        if (fl === 0 && idx === 6) addZhijingAc(f, bu + 0.88, y + 0.72, 0.36, false)
      }
    }
  })

  // Deep overhanging dark-charcoal roof eave
  f.box(0, 18.98, 0.82, 30.2, 0.46, 2.15, darkEave)
}

// Clean dry-hung beige stone north gable ends (West Wing x=109, East Wing x=165, z=-82)
// Matching reference image & 004042012.png (replaces fake blue curtain wall slab!)
function addNorthWingGable(l: Detail, cx: number, night: boolean) {
  const f = l.facade(cx, -82.06, Math.PI)
  const k = l.pieces

  // Clean horizontal & vertical dry-hung stone panel joints
  for (let row = 0; row < 20; row++) {
    f.box(0, 0.7 + row * 0.78, 0.015, 19.9, 0.018, 0.025, wallJoint)
  }
  for (let col = -5; col <= 5; col++) {
    f.box(col * 1.95, 7.9, 0.015, 0.02, 15.8, 0.025, wallJoint)
  }
  // 4 vertical columns of recessed dark-framed narrow windows on floors 1-4 (matches VR photo)
  for (const [ci, u] of [-6.0, -2.0, 2.0, 6.0].entries()) {
    for (let fl = 0; fl < 4; fl++) {
      const fy = 2.05 + fl * 3.65
      addZhijingWindow(f, u, fy, 1.38, 2.45, fl, ci * 7 + fl + (cx > 137 ? 4 : 1), night, k)
    }
  }
  // 5th floor continuous dark-framed clerestory glazing recessed beneath the deep overhanging eave
  f.box(0, 15.62, 0.14, 20.1, 0.34, 0.36, '#767a7b')
  for (let i = -4; i <= 4; i++) {
    f.pane(i * 2.12, 17.08, 0.06, 1.88, 2.48, 2)
  }
  // Corner return stone pilasters & deep overhanging dark soffit eave
  for (const s of [-1, 1]) {
    f.box(s * 9.82, 7.9, 0.08, 0.56, 15.8, 0.24, wallBeige)
  }
  f.box(0, 18.96, 0.85, 23.0, 0.46, 2.2, darkEave)
}

// ============================================================================
// Main Courtyard Kit Assembly (Drain Grates, Bollards, Light Columns, Shrubs,
// Trees, Foundation Hedges, Tree Pits, Manhole Cover)
// ============================================================================

function buildZhijingNorthDetail(night: boolean) {
  const l = new Detail(night)
  const k: Kit = l.pieces

  // 1) Refined architectural facades around the entire north U-courtyard & north gables
  addCentralLinkNorthFacade(l, night)
  addInnerWingCourtyardFacade(l, 119.04, 1, night)
  addInnerWingCourtyardFacade(l, 154.96, -1, night)
  addNorthWingGable(l, 109, night)
  addNorthWingGable(l, 165, night)

  // 2) Crisp pale-granite border bands framing the central grass-paver bay & transverse walkway
  const borderY = 0.154
  k.slab([137, -83.6, 5.8, 0.34], trimGranite, borderY, 0.025)
  k.slab([137, -69.75, 5.8, 0.34], trimGranite, borderY, 0.025)
  for (const sx of [-1, 1]) {
    k.slab([137 + sx * 2.74, -76.68, 0.32, 13.85], trimGranite, borderY, 0.025)
    // Border strip between transverse walkway and Confucius lawn
    k.slab([137 + sx * 9.0, -65.78, 18.0, 0.28], trimGranite, borderY, 0.025)
    // Border strip separating curved grass-paver pockets from transverse walkway
    k.slab([137 + sx * 11.1, -69.62, 11.2, 0.3], trimGranite, borderY, 0.025)
  }

  // 3) Flush cast-iron square/rectangular storm drain grates (雨水箅子, Video 1 & 2)
  const grates: [number, number][] = [
    [125.45, -87.4],
    [148.55, -87.4],
    [131.82, -81.8],
    [142.18, -81.8],
    [131.82, -76.8],
    [142.18, -76.8],
    [131.82, -72.0],
    [142.18, -72.0],
    [124.2, -69.1],
    [149.8, -69.1],
  ]
  for (const [gx, gz] of grates) {
    const gy = gz < -83.8 ? zhijingNorthForecourtY(gx, gz) : 0.148
    k.slab([gx, gz, 0.62, 0.44], '#2c3033', gy + 0.004, 0.02)
    for (let j = -4; j <= 4; j++) {
      k.slab([gx + j * 0.062, gz, 0.022, 0.4], '#676c6e', gy + 0.011, 0.012)
    }
  }

  // 4) Brushed stainless-steel tapered bollards at both transverse walkway lawn corners (Video 1)
  for (const bx of [120.65, 153.35]) {
    l.poles.stem([bx, 0.14, -65.95], [bx, 1.06, -65.95], 0.088, 0.058, '#cfd4d6', 12)
    l.poles.stem([bx, 1.06, -65.95], [bx, 1.12, -65.95], 0.058, 0.02, '#e4e8ea', 12)
    k.disk(bx, -65.95, 0.125, 0.152, '#8b9094')
  }

  // 5) Clipped photinia shrub balls & ornamental trees inside the TWO curved courtyard beds
  for (const side of [-1, 1] as const) {
    const curve = curvedBedInnerCurve(side)
    for (const [idx, t] of [0.12, 0.25, 0.38, 0.52, 0.66, 0.8].entries()) {
      const p = curve.getPointAt(t)
      const tang = curve.getTangentAt(t)
      // Step inward into the shrub bed from the kerb
      const inX = -tang.z * side
      const inZ = tang.x * side
      const len = Math.hypot(inX, inZ) || 1
      const sx = p.x + (inX / len) * 1.18
      const sz = p.z + (inZ / len) * 1.18
      const rad = 0.86 + 0.16 * Math.sin(idx * 2.1 + side)
      addPhotiniaBall(k, sx, 0.28, sz, rad, idx * 3 + (side > 0 ? 1 : 10))
    }
    // Ornamental courtyard tree near each wing corner portal (Video 1 00:00.000)
    addOrnamentalTree(l, 137 + side * 14.8, 0.28, -73.0, 5.4, side > 0 ? 4 : 9, false)
  }

  // 6) North flanking lawns (x ∈ [99, 125] West, x ∈ [149, 175] East, z ∈ [-91.5, -82])
  // Low neatly trimmed foundation hedge along both wing north gables (Video 2 00:03-00:05)
  for (const [xStart, xEnd] of [
    [100.2, 118.4],
    [155.6, 173.8],
  ]) {
    for (let x = xStart; x <= xEnd; x += 0.68) {
      const y = westGrade(x, -82.65) + 0.12
      k.foliage.push([
        x,
        y + 0.34,
        -82.65,
        0.54,
        0.44,
        0.48,
        Math.floor(x * 3) % 2 ? '#3b5629' : '#4a6633',
        x,
      ])
    }
  }

  // Curved row of clipped photinia shrub balls along north-east & north-west lawns (Video 2 00:00-00:14)
  const northLawnShrubs: [number, number, number][] = [
    // East lawn curve
    [150.2, -85.2, 1.05],
    [152.8, -84.6, 0.96],
    [155.6, -84.5, 0.92],
    [158.6, -84.6, 0.95],
    [164.8, -84.8, 0.94],
    [168.4, -85.0, 0.98],
    [172.0, -85.4, 0.92],
    // West lawn curve
    [123.8, -85.2, 1.02],
    [121.2, -84.6, 0.96],
    [118.2, -84.6, 0.92],
    [111.5, -85.0, 0.94],
    [107.8, -85.2, 0.96],
    [103.5, -85.4, 0.92],
  ]
  northLawnShrubs.forEach(([sx, sz, sr], idx) => {
    const sy = westGrade(sx, sz) + 0.14
    addPhotiniaBall(k, sx, sy, sz, sr, 20 + idx)
  })

  // Ornamental lawn trees (whitewashed trunks + yellow tape, matching Video 2 00:02-00:07 & VR photo)
  const lawnTrees: [number, number, number][] = [
    [162.4, -86.2, 5.8], // Signature single tree in East lawn (Video 2 00:02-00:07)
    [151.6, -87.4, 5.2], // Smaller ornamental tree near NE plaza edge
    [114.4, -86.2, 5.6], // West lawn ornamental tree (reference image)
    [105.6, -86.0, 5.4],
  ]
  lawnTrees.forEach(([tx, tz, th], idx) => {
    const ty = westGrade(tx, tz) + 0.14
    addOrnamentalTree(l, tx, ty, tz, th, 40 + idx, true)
  })

  // Circular bare brown-soil tree pits (树池) + yellow pest-tape bands on avenue plane trees (Video 2)
  for (const px of [99, 109, 119, 151, 162, 173]) {
    const pz = -87.5
    const py = westGrade(px, pz) + 0.145
    // Circular bare reddish-brown soil pit
    k.disk(px, pz, 1.04, py + 0.008, '#7a563b')
    k.disk(px, pz, 0.82, py + 0.012, '#69472f')
    // Yellow pest-tape band atop the whitewashed lower trunk (Video 2 00:00, 00:01)
    l.poles.stem([px, py + 1.32, pz], [px, py + 1.48, pz], 0.195, 0.195, '#dfd03a', 12)
  }

  // Square cast-iron/concrete utility manhole cover in the East lawn (Video 2 00:02-00:15)
  const mx = 158.5
  const mz = -87.4
  const my = westGrade(mx, mz) + 0.145
  k.slab([mx, mz, 1.05, 1.05], '#9d9d95', my + 0.03, 0.06)
  k.slab([mx, mz, 0.86, 0.86], '#5a5b58', my + 0.042, 0.03)

  // Flush pale-granite curb edging along south edge of blue track (z = -91.5, Video 2 00:08-00:11)
  for (const [xStart, xEnd] of [
    [99, 125],
    [149, 175],
  ]) {
    for (let x = xStart; x < xEnd; x += 1.0) {
      const cx = x + 0.5
      const cy = avenueHeight(cx) + walkLift(cx, false)
      k.slab([cx, -91.42, 0.97, 0.18], '#c4c5be', cy + 0.008, 0.16)
    }
  }

  return l
}

export function ZhijingNorth({ night = false }: { night?: boolean }) {
  const detail = useMemo(() => buildZhijingNorthDetail(night), [night])

  const textures = useMemo(() => {
    const paver = createGranitePaverTexture()
    const grassPaver = createGrassPaverTexture()
    const lattice = createLanternLatticeTexture(night)
    const inscription = createConfuciusInscriptionTexture()
    const darkGranite = createDarkGraniteTexture()
    return { paver, grassPaver, lattice, inscription, darkGranite }
  }, [night])

  const geometries = useMemo(() => {
    // 1) Smoothly graded north granite entrance forecourt (z ∈ [-91.5, -83.8], x ∈ [125, 149])
    const forecourt = buildGradedPatch(125.0, 149.0, -91.5, -83.8, zhijingNorthForecourtY, 24, 16, 0.32)

    // 2) Twin straight granite walkways + East-West transverse granite walkway
    const westWalk = buildGradedPatch(131.5, 134.3, -83.8, -69.5, () => 0.148, 4, 16, 0.32)
    const eastWalk = buildGradedPatch(139.7, 142.5, -83.8, -69.5, () => 0.148, 4, 16, 0.32)
    const crossWalk = buildGradedPatch(119.0, 155.0, -69.5, -65.8, () => 0.148, 28, 4, 0.32)
    const northWalks = mergeGeometries([forecourt, westWalk, eastWalk, crossWalk], false)
    forecourt.dispose()
    westWalk.dispose()
    eastWalk.dispose()
    crossWalk.dispose()

    // 3) Central grass-paver bay + two symmetrical curved grass-paver pockets
    const centerPaver = buildGradedPatch(134.4, 139.6, -83.5, -69.85, () => 0.151, 6, 16, 0.52)
    const westPocket = buildCurvedGrassPaverPocket(-1)
    const eastPocket = buildCurvedGrassPaverPocket(1)
    // Convert all to non-indexed for safe merging with matching attributes
    const gpParts = [centerPaver, westPocket, eastPocket].map((g) => g.toNonIndexed())
    const grassPavers = mergeGeometries(gpParts, false)
    centerPaver.dispose()
    westPocket.dispose()
    eastPocket.dispose()
    gpParts.forEach((g) => g.dispose())

    // 4) Sweeping curved granite kerbs & mounded curved shrub bed lawns
    const westKerb = buildCurvedKerb(curvedBedInnerCurve(-1))
    const eastKerb = buildCurvedKerb(curvedBedInnerCurve(1))
    // Straight kerb edges framing the north forecourt opening (x = 125 & 149, z ∈ [-91.4, -83.8])
    const northSideKerbs = [-1, 1].map((side) => {
      const x = 137 + side * 12.1
      const c = new CatmullRomCurve3([new Vector3(x, 0, -91.4), new Vector3(x, 0, -83.8)])
      return buildCurvedKerb(c, 12, 0.2, 0.15, 0.14)
    })
    const kerbs = mergeGeometries([westKerb, eastKerb, ...northSideKerbs], false)
    westKerb.dispose()
    eastKerb.dispose()
    northSideKerbs.forEach((g) => g.dispose())

    const westBedTurf = buildCurvedBedTurf(-1)
    const eastBedTurf = buildCurvedBedTurf(1)

    // 5) North flanking lawns sloping seamlessly from blue track curb (z=-91.5) to wing north gables (z=-82)
    const lawnHeight = (x: number, z: number) => {
      const t = Math.max(0, Math.min(1, (-z - 82.0) / (91.5 - 82.0)))
      const smooth = t * t * (3 - 2 * t)
      const edgeY = avenueHeight(x) + walkLift(x, false) - 0.018
      return 0.135 * (1 - smooth) + edgeY * smooth
    }
    const westFlankLawn = buildGradedPatch(99.0, 125.0, -91.45, -81.95, lawnHeight, 20, 12, 0.45)
    const eastFlankLawn = buildGradedPatch(149.0, 175.0, -91.45, -81.95, lawnHeight, 20, 12, 0.45)

    // 6) Clean slightly-crowned rectangular Confucius courtyard lawn (x ∈ [119, 155], z ∈ [-65.8, -53.0])
    const confuciusLawn = buildGradedPatch(
      119.0,
      155.0,
      -65.8,
      -53.0,
      (x, z) => {
        const dx = (x - 137) / 18
        const dz = (z + 59.4) / 6.4
        const crown = 0.045 * Math.max(0, 1 - 0.55 * (dx * dx + dz * dz))
        return 0.148 + crown
      },
      24,
      12,
      0.45,
    )

    // 7) Confucius monument geometries (chamfered 2-tier granite pedestal + sculpted bronze statue)
    const lowerPedestal = buildChamferedBlock(2.48, 1.62, 1.32, 0.032)
    const upperPedestal = buildChamferedBlock(2.04, 0.28, 1.0, 0.025)
    const confuciusBronze = buildConfuciusBronzeGeometry()

    return {
      northWalks,
      grassPavers,
      kerbs,
      westBedTurf,
      eastBedTurf,
      westFlankLawn,
      eastFlankLawn,
      confuciusLawn,
      lowerPedestal,
      upperPedestal,
      confuciusBronze,
    }
  }, [])

  return (
    <group name="zhijing-north">
      {/* Detailed facades, portals, steps, AC units, storm drains, bollards, hedges, shrubs & trees */}
      <DetailMesh layout={detail} />

      {/* Graded north granite forecourt, twin walkways & transverse courtyard walkway */}
      <mesh geometry={geometries.northWalks} receiveShadow>
        <meshStandardMaterial map={textures.paver} roughness={0.84} metalness={0.04} />
      </mesh>

      {/* Central grass-paver bay & two symmetrical curved grass-paver pockets (植草砖) */}
      <mesh geometry={geometries.grassPavers} receiveShadow>
        <meshStandardMaterial map={textures.grassPaver} roughness={0.9} metalness={0.02} />
      </mesh>

      {/* Smoothly curved chamfered granite kerbs */}
      <mesh geometry={geometries.kerbs} castShadow receiveShadow>
        <meshStandardMaterial color={curbColor} roughness={0.78} />
      </mesh>

      {/* Mounded curved shrub bed lawns, north flanking lawns & Confucius courtyard lawn */}
      {[
        geometries.westBedTurf,
        geometries.eastBedTurf,
        geometries.westFlankLawn,
        geometries.eastFlankLawn,
        geometries.confuciusLawn,
      ].map((geo, i) => (
        <mesh key={i} geometry={geo} receiveShadow>
          <CampusSurface id="grass_ground" color="#6c8d42" repeat={[1, 1]} />
        </mesh>
      ))}

      {/* Two modern tall patterned courtyard lantern light columns (Video 1 00:00.000) */}
      {[-1, 1].map((side) => {
        const lx = 137 + side * 8.15
        const lz = -76.2
        return (
          <group key={side} position={[lx, 0.28, lz]}>
            {/* Cylindrical/octagonal pale-grey pedestal base */}
            <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.155, 0.175, 1.12, 12]} />
              <meshStandardMaterial color="#c8cccf" roughness={0.45} metalness={0.22} />
            </mesh>
            <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.21, 0.22, 0.12, 12]} />
              <meshStandardMaterial color="#8d9194" roughness={0.62} />
            </mesh>
            {/* Tall dark-framed backlit geometric lattice column */}
            <mesh position={[0, 2.24, 0]} castShadow>
              <boxGeometry args={[0.27, 2.24, 0.27]} />
              <meshStandardMaterial
                map={textures.lattice}
                emissive={night ? '#ffda88' : '#000000'}
                emissiveIntensity={night ? 0.65 : 0}
                roughness={0.42}
              />
            </mesh>
            {/* Top dark beveled cap */}
            <mesh position={[0, 3.4, 0]} castShadow>
              <boxGeometry args={[0.32, 0.08, 0.32]} />
              <meshStandardMaterial color="#2c3135" roughness={0.5} metalness={0.35} />
            </mesh>
          </group>
        )
      })}

      {/* Confucius Bronze Statue & Two-Tier Inscribed Dark Granite Pedestal (孔子雕像) */}
      <group name="confucius-statue" position={[137, 0.16, -55.45]}>
        {/* Lower main chamfered granite stele */}
        <mesh geometry={geometries.lowerPedestal} castShadow receiveShadow>
          <meshStandardMaterial map={textures.darkGranite} roughness={0.72} metalness={0.08} />
        </mesh>
        {/* Front (North-facing, -Z) gold KaiTi biography inscription */}
        <mesh position={[0, 0.82, -0.664]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.32, 1.48]} />
          <meshStandardMaterial
            map={textures.inscription}
            roughness={0.66}
            metalness={0.14}
            side={DoubleSide}
          />
        </mesh>
        {/* Upper chamfered granite plinth tier */}
        <mesh geometry={geometries.upperPedestal} position={[0, 1.62, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={textures.darkGranite} color="#4a4845" roughness={0.68} metalness={0.1} />
        </mesh>
        {/* Sculpted patinated antique-bronze Confucius statue */}
        <mesh geometry={geometries.confuciusBronze} position={[0, 1.9, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#4b3a2e" metalness={0.6} roughness={0.42} />
        </mesh>
      </group>
    </group>
  )
}
