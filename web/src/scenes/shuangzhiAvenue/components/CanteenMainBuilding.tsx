import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CANTEEN_LEVELS, CANTEEN_PLAN } from '../../../config/canteenOuter'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/**
 * Generates high-resolution 1024x1024 dry-hung warm cream-beige limestone PBR textures
 * (albedo + bump + roughness) calibrated directly against reference image
 * and reference image.
 *
 * Eliminates the muddy dark-grey cast of generic beige_wall_001 on south-facing shadowed walls.
 */
function createLimestoneCladdingPBR() {
  const size = 1024
  const rng = seeded(20260524)

  // 1. Albedo Canvas: warm cream-ivory dry-hung limestone panels (8 cols x 14 rows per repeat)
  const albCanvas = document.createElement('canvas')
  albCanvas.width = albCanvas.height = size
  const actx = albCanvas.getContext('2d')!

  // 2. Bump Canvas: crisp recessed shadow joints + subtle honed stone relief
  const bmpCanvas = document.createElement('canvas')
  bmpCanvas.width = bmpCanvas.height = size
  const bctx = bmpCanvas.getContext('2d')!

  // 3. Roughness Canvas: matte-honed architectural limestone (0.68..0.86)
  const rghCanvas = document.createElement('canvas')
  rghCanvas.width = rghCanvas.height = size
  const rctx = rghCanvas.getContext('2d')!

  actx.fillStyle = '#c2b8a6'
  actx.fillRect(0, 0, size, size)
  bctx.fillStyle = '#404040'
  bctx.fillRect(0, 0, size, size)
  rctx.fillStyle = '#dcdcdc'
  rctx.fillRect(0, 0, size, size)

  const cols = 8
  const rows = 12
  const cw = size / cols
  const rh = size / rows

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw
      const y = r * rh
      // Subtle warm travertine/limestone slab-to-slab tonal richness (#ebe3d3 .. #ddd2bd)
      const delta = (rng() - 0.5) * 14
      const warm = (rng() - 0.5) * 6
      const R = Math.min(250, Math.max(205, Math.round(234 + delta + warm)))
      const G = Math.min(242, Math.max(196, Math.round(224 + delta + warm * 0.5)))
      const B = Math.min(226, Math.max(178, Math.round(206 + delta - warm * 0.4)))

      // Subtle vertical gradient across each stone panel for micro-depth
      const grad = actx.createLinearGradient(x, y, x, y + rh)
      grad.addColorStop(0, `rgb(${Math.min(255, R + 4)},${Math.min(255, G + 4)},${Math.min(255, B + 3)})`)
      grad.addColorStop(1, `rgb(${Math.max(0, R - 4)},${Math.max(0, G - 4)},${Math.max(0, B - 4)})`)
      actx.fillStyle = grad
      actx.fillRect(x + 2, y + 2, cw - 4, rh - 4)

      // Delicate travertine sedimentary veining
      actx.strokeStyle = `rgba(175, 162, 140, ${0.07 + rng() * 0.08})`
      actx.lineWidth = 1.5
      for (let v = 0; v < 3; v++) {
        const vy = y + 8 + rng() * (rh - 16)
        actx.beginPath()
        actx.moveTo(x + 4, vy)
        actx.bezierCurveTo(
          x + cw * 0.35,
          vy + (rng() - 0.5) * 6,
          x + cw * 0.65,
          vy + (rng() - 0.5) * 6,
          x + cw - 4,
          vy + (rng() - 0.5) * 4,
        )
        actx.stroke()
      }

      // Bump: raised bevelled stone panel face with dark recessed dry-hang joint
      const bVal = Math.round(212 + (rng() - 0.5) * 16)
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`
      bctx.fillRect(x + 3, y + 3, cw - 6, rh - 6)
      bctx.strokeStyle = '#9a9a9a'
      bctx.lineWidth = 2
      bctx.strokeRect(x + 2.5, y + 2.5, cw - 5, rh - 5)

      // Roughness: slightly smoother honed stone face vs matte joint
      const rVal = Math.round(182 + (rng() - 0.5) * 22)
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`
      rctx.fillRect(x + 2, y + 2, cw - 4, rh - 4)
    }
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 14000; i++) {
    const px = rng() * size
    const py = rng() * size
    const light = rng() > 0.5
    actx.fillStyle = light ? 'rgba(255,252,244,0.09)' : 'rgba(128,116,98,0.09)'
    actx.fillRect(px, py, 2, 2)
    bctx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(90,90,90,0.08)'
    bctx.fillRect(px, py, 2, 2)
  }

  const mkTex = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(canvas)
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    return t
  }

  return {
    map: mkTex(albCanvas, true),
    bumpMap: mkTex(bmpCanvas, false),
    roughnessMap: mkTex(rghCanvas, false),
  }
}

/**
 * Photorealistic architectural curtain-wall glass texture (day & night variants).
 * Replaces flat electric-blue plastic with deep sky-reflecting teal-slate glass showing
 * subtle interior ceiling depth, venetian blinds, and warm dining room glow at night.
 */
function createArchitecturalGlassTexture(night: boolean) {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const rng = seeded(night ? 9921 : 4489)

  if (night) {
    const g = ctx.createLinearGradient(0, 0, 0, size)
    g.addColorStop(0, '#ffe6ad')
    g.addColorStop(0.35, '#e8c484')
    g.addColorStop(0.7, '#756654')
    g.addColorStop(1, '#3b3733')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
    // Recessed warm interior ceiling light bars
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = 'rgba(255, 248, 224, 0.55)'
      ctx.fillRect(28 + i * 124, 34, 82, 18)
    }
  } else {
    // Deep architectural teal-slate glazing with natural sky reflection gradient (reference image)
    const g = ctx.createLinearGradient(0, 0, 0, size)
    g.addColorStop(0, '#5a83a1')
    g.addColorStop(0.28, '#3b627f')
    g.addColorStop(0.62, '#244157')
    g.addColorStop(1, '#1a2d3d')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)

    // Subtle soft cloud reflection streaks across upper glass
    for (let i = 0; i < 18; i++) {
      const cx = rng() * size
      const cy = rng() * size * 0.48
      const rx = 40 + rng() * 90
      const ry = 10 + rng() * 22
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx)
      rg.addColorStop(0, 'rgba(195, 222, 242, 0.16)')
      rg.addColorStop(1, 'rgba(195, 222, 242, 0)')
      ctx.fillStyle = rg
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, -0.18, 0, Math.PI * 2)
      ctx.fill()
    }
    // Subtle dark interior ceiling / blind depth lines behind the glass
    ctx.fillStyle = 'rgba(14, 24, 34, 0.16)'
    for (let y = 12; y < size * 0.45; y += 14) {
      ctx.fillRect(0, y, size, 3)
    }
    // Delicate dark edge gasket vignette per pane
    ctx.strokeStyle = 'rgba(15, 22, 28, 0.45)'
    ctx.lineWidth = 10
    ctx.strokeRect(0, 0, size, size)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

/**
 * Fine LED display fascia dot-matrix texture for the signature dark horizontal band
 * across the projecting Canteen central portal (reference image).
 */
function createLedFasciaTexture(night: boolean) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 96
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#241f1d'
  ctx.fillRect(0, 0, 1024, 96)
  // Subtle LED cabinet module grid seams
  ctx.strokeStyle = '#332d2a'
  ctx.lineWidth = 2
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 96)
    ctx.stroke()
  }
  ctx.strokeRect(4, 4, 1016, 88)
  if (night) {
    ctx.fillStyle = '#ffbf60'
    ctx.shadowColor = 'rgba(255, 175, 64, 0.7)'
    ctx.shadowBlur = 10
    ctx.font = 'bold 42px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('湖 北 恩 施 学 院  ·  食 光 里 阳 光 餐 饮 中 心', 512, 49)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/**
 * Creates a box geometry with world-space triplanar-consistent UVs (in metres) so
 * dry-hung limestone panels maintain identical 1.2m x 0.72m coursing on every wall & pier!
 */
function makeWorldUVBox(w: number, h: number, d: number, tileW = 9.6, tileH = 8.64) {
  const g = new THREE.BoxGeometry(w, h, d)
  const pos = g.attributes.position
  const nrm = g.attributes.normal
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const nx = Math.abs(nrm.getX(i))
    const ny = Math.abs(nrm.getY(i))
    if (ny > 0.5) {
      uv.setXY(i, (x * 1.2) / tileW, (z * 1.2) / tileW)
    } else if (nx > 0.5) {
      uv.setXY(i, (z * 1.2) / tileW, y / tileH)
    } else {
      uv.setXY(i, (x * 1.2) / tileW, y / tileH)
    }
  }
  uv.needsUpdate = true
  return g
}

/**
 * Generates sloped dark matte-slate hipped roof geometry wrapping the 3F perimeter
 * with a crisp cantilevered light-ivory soffit canopy and authentic ~16.25 m ridge elevation.
 */
function buildCanteenHippedRoof() {
  const mkLoop = (outer: [number, number][], inner: [number, number][]) => {
    const s = new THREE.Shape()
    outer.forEach(([x, z], i) => (i === 0 ? s.moveTo(x, -z) : s.lineTo(x, -z)))
    s.closePath()
    const hole = new THREE.Path()
    inner.forEach(([x, z], i) => (i === 0 ? hole.moveTo(x, -z) : hole.lineTo(x, -z)))
    hole.closePath()
    s.holes.push(hole)
    return s
  }

  const eo = CANTEEN_PLAN.eaveOutset + 0.35 // crisp generous modern overhang matching reference image
  const ox0 = CANTEEN_PLAN.westX - eo
  const ox1 = CANTEEN_PLAN.eastX + eo
  const oz0 = CANTEEN_PLAN.northZ - eo
  const oz1 = CANTEEN_PLAN.southZ + eo
  const { atriumWestX: ix0, atriumEastX: ix1, atriumNorthZ: iz0, atriumSouthZ: iz1 } = CANTEEN_PLAN

  const eaveShape = mkLoop(
    [
      [ox0, oz0],
      [ox1, oz0],
      [ox1, oz1],
      [ox0, oz1],
    ],
    [
      [ix0, iz0],
      [ix0, iz1],
      [ix1, iz1],
      [ix1, iz0],
    ],
  )
  const eaveDepth = CANTEEN_LEVELS.eaveTopY - CANTEEN_LEVELS.eaveBottomY
  const eaveGeo = new THREE.ExtrudeGeometry(eaveShape, { depth: eaveDepth, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, CANTEEN_LEVELS.eaveBottomY, 0)

  const ridgeDeckShape = mkLoop(
    [
      [285.5, -176.5],
      [328.5, -176.5],
      [328.5, -131.5],
      [285.5, -131.5],
    ],
    [
      [295.5, -171.2],
      [295.5, -136.8],
      [318.5, -136.8],
      [318.5, -171.2],
    ],
  )
  const ridgeDeckGeo = new THREE.ExtrudeGeometry(ridgeDeckShape, { depth: 0.16, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, CANTEEN_LEVELS.ridgeY - 0.14, 0)

  const oRing: [number, number][] = [
    [ox0, oz0],
    [ox1, oz0],
    [ox1, oz1],
    [ox0, oz1],
  ]
  const rOutRing: [number, number][] = [
    [285.5, -176.5],
    [328.5, -176.5],
    [328.5, -131.5],
    [285.5, -131.5],
  ]
  const rInRing: [number, number][] = [
    [295.5, -171.2],
    [318.5, -171.2],
    [318.5, -136.8],
    [295.5, -136.8],
  ]
  const iRing: [number, number][] = [
    [ix0, iz0],
    [ix1, iz0],
    [ix1, iz1],
    [ix0, iz1],
  ]

  const pos: number[] = []
  const uvs: number[] = []
  const addQuadUp = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    pos.push(...a, ...d, ...c, ...a, ...c, ...b)
    const uvOf = (p: [number, number, number]): [number, number] => [p[0] * 0.22, p[2] * 0.22]
    uvs.push(...uvOf(a), ...uvOf(d), ...uvOf(c), ...uvOf(a), ...uvOf(c), ...uvOf(b))
  }
  const yLow = CANTEEN_LEVELS.eaveTopY - 0.02
  const yHigh = CANTEEN_LEVELS.ridgeY
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    addQuadUp(
      [oRing[i][0], yLow, oRing[i][1]],
      [oRing[j][0], yLow, oRing[j][1]],
      [rOutRing[j][0], yHigh, rOutRing[j][1]],
      [rOutRing[i][0], yHigh, rOutRing[i][1]],
    )
    addQuadUp(
      [rInRing[i][0], yHigh, rInRing[i][1]],
      [rInRing[j][0], yHigh, rInRing[j][1]],
      [iRing[j][0], yLow, iRing[j][1]],
      [iRing[i][0], yLow, iRing[i][1]],
    )
  }
  const slopeGeo = new THREE.BufferGeometry()
  slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  slopeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  slopeGeo.computeVertexNormals()

  return { eaveGeo, ridgeDeckGeo, slopeGeo, eo }
}

const roofMeshes = buildCanteenHippedRoof()

// Main structural limestone massing blocks (x, y, z, w, h, d)
const WALL_H = CANTEEN_LEVELS.wall2TopY - 0.44 // 9.41 m
const WALL_CY = 0.44 + WALL_H / 2 // 5.145 m

// Main 4 wings + 2-story West Annex Wing + Monumental Stepped South Portal Piers
const LIMESTONE_BLOCKS: [number, number, number, number, number, number][] = [
  // 4 core courtyard wings
  [289.5, WALL_CY, -154, 21, WALL_H, 56], // West hall (x=279..300)
  [324.5, WALL_CY, -152, 21, WALL_H, 52], // East hall (x=314..335)
  [322.5, WALL_CY, -180, 17, WALL_H, 4], // NE recess backing
  [307, WALL_CY, -175.5, 14, WALL_H, 13], // North hall
  [307, WALL_CY, -135.2, 14, WALL_H, 7.6], // South hall behind recessed atrium
  // Protruding 2-story West Annex Wing (reference image)
  [277.0, WALL_CY, -148.7, 4.4, WALL_H, 25.8],
  [273.3, 2.38, -137.4, 2.95, 4.3, 0.42], // 1-story west arcade south stone return
  // Monumental Stepped-In South Main Entrance Portal Piers (reference image 1:1!)
  // Left (West) stepped limestone piers: outer broad block -> slit 1 -> fin -> slit 2 -> inner reveal
  [294.1, 4.72, -125.62, 4.8, 8.56, 1.56],
  [297.55, 4.72, -126.15, 1.25, 8.56, 1.15],
  [299.55, 4.72, -127.05, 1.85, 8.56, 2.4],
  // Right (East) symmetrical stepped limestone piers
  [319.9, 4.72, -125.62, 4.8, 8.56, 1.56],
  [316.45, 4.72, -126.15, 1.25, 8.56, 1.15],
  [314.45, 4.72, -127.05, 1.85, 8.56, 2.4],
  // Two slender freestanding square limestone columns inside the recessed double-height portal
  [303.55, 4.85, -127.15, 0.56, 8.85, 0.56],
  [310.45, 4.85, -127.15, 0.56, 8.85, 0.56],
  // Recessed South Portal Warm Limestone Ceiling Soffit
  [307.0, 9.08, -127.55, 27.6, 0.34, 6.2],
]

// Architectural Concrete Cornices, 3F Structural Pilasters & Eave Framing (clean light-grey architectural concrete)
function buildArchitectureDetailKit(night: boolean) {
  const k = new Kit()
  const concreteLight = '#d4d5d0'
  const concreteMid = '#aeb1ae'
  const concreteDark = '#8d9192'
  const frameDark = '#272f37'
  const steelBright = '#cfd5da'
  const roofDark = '#3a424c'

  // 1. Dark granite base plinth ring under main wings
  for (const [x, z, w, d] of [
    [289.5, -154, 21.15, 56.15],
    [324.5, -152, 21.15, 52.15],
    [307, -175.5, 14.15, 13.15],
    [277.0, -148.7, 4.5, 25.9],
  ] as const) {
    k.boxes.push([x, 0.24, z, w, 0.48, d, '#9c9b94'])
  }

  // 2. Continuous 2F-3F Projecting Architectural Concrete Belt Cornice (y = 9.85..10.48 m)
  for (const [x, z, w, d] of [
    [289.5, -154, 21.8, 56.8],
    [324.5, -152, 21.8, 52.8],
    [322.5, -180, 17.8, 4.8],
    [307, -175.5, 14.8, 13.8],
    [307, -135.2, 14.8, 8.4],
  ] as const) {
    k.boxes.push([x, 10.14, z, w, 0.58, d, concreteMid])
    k.boxes.push([x, 10.46, z, w + 0.16, 0.1, d + 0.16, concreteLight])
  }
  // West Annex Wing 2F flat stone parapet cornice
  k.boxes.push([277.0, 10.06, -148.7, 4.82, 0.42, 26.2, concreteMid])
  k.boxes.push([277.0, 10.31, -148.7, 4.92, 0.09, 26.3, concreteLight])

  // 3. Projecting Central South Portal Upper Stone Cornice Cap & Recessed Dark LED Surround (reference image!)
  // Spans x = 291.5..322.5 (width 31.0), projecting cleanly forward to z = -124.75
  k.boxes.push([307.0, 10.22, -125.65, 31.3, 0.52, 2.05, concreteLight])
  k.boxes.push([307.0, 10.52, -125.55, 31.5, 0.12, 2.25, '#e6e7e3'])
  // Dark bronze-charcoal recessed LED display surround housing (y = 8.98..9.92 m)
  k.boxes.push([307.0, 9.45, -125.68, 30.8, 0.96, 1.82, '#282320'])
  k.boxes.push([307.0, 8.95, -125.62, 31.0, 0.08, 1.92, concreteMid])

  // 4. 3F Rhythmic Colonnade Pilasters (11 wide pilasters dividing 10 crisp 3-pane bays on each face!)
  // Matches reference image 1:1!
  const gi = CANTEEN_PLAN.galleryInset
  const gx0 = CANTEEN_PLAN.westX + gi
  const gx1 = CANTEEN_PLAN.eastX - gi
  const gz0 = CANTEEN_PLAN.northZ + gi
  const gz1 = CANTEEN_PLAN.southZ - gi
  const g3CY = (CANTEEN_LEVELS.gallery3BottomY + CANTEEN_LEVELS.gallery3TopY) / 2 // 12.18 m
  const g3H = CANTEEN_LEVELS.gallery3TopY - CANTEEN_LEVELS.gallery3BottomY // 3.40 m

  // Continuous 3F sill & header concrete beams
  for (const sz of [gz1, gz0]) {
    k.boxes.push([307, CANTEEN_LEVELS.gallery3BottomY + 0.14, sz, gx1 - gx0 + 0.6, 0.28, 0.62, concreteDark])
    k.boxes.push([307, CANTEEN_LEVELS.gallery3TopY - 0.22, sz, gx1 - gx0 + 0.6, 0.44, 0.68, concreteDark])
  }
  for (const sx of [gx0, gx1]) {
    k.boxes.push([sx, CANTEEN_LEVELS.gallery3BottomY + 0.14, -154, 0.62, 0.28, gz1 - gz0 + 0.6, concreteDark])
    k.boxes.push([sx, CANTEEN_LEVELS.gallery3TopY - 0.22, -154, 0.68, 0.44, gz1 - gz0 + 0.6, concreteDark])
  }

  const bays = 10
  const spanX = gx1 - gx0
  const spanZ = gz1 - gz0
  for (let i = 0; i <= bays; i++) {
    const px = gx0 + (spanX * i) / bays
    const pz = gz0 + (spanZ * i) / bays
    // Major substantial warm-grey concrete structural pilasters (reference image)
    for (const sz of [gz1, gz0]) {
      const nz = sz === gz1 ? 1 : -1
      k.boxes.push([px, g3CY, sz + nz * 0.14, 0.62, g3H + 0.04, 0.62, concreteMid])
    }
    for (const sx of [gx1, gx0]) {
      const nx = sx === gx1 ? 1 : -1
      k.boxes.push([sx + nx * 0.14, g3CY, pz, 0.62, g3H + 0.04, 0.62, concreteMid])
    }
    if (i < bays) {
      const bx0 = gx0 + (spanX * i) / bays
      const bz0 = gz0 + (spanZ * i) / bays
      const bayW = spanX / bays
      // 3 crisp dark-bronze window units per bay (2 intermediate vertical mullions + upper transom bar!)
      for (const sz of [gz1 + 0.04, gz0 - 0.04]) {
        for (const frac of [1 / 3, 2 / 3]) {
          k.boxes.push([bx0 + bayW * frac, g3CY - 0.06, sz, 0.11, g3H - 0.56, 0.16, frameDark])
        }
        // Horizontal upper transom bar & bottom sill frame
        k.boxes.push([bx0 + bayW / 2, g3CY + 0.58, sz, bayW - 0.55, 0.09, 0.16, frameDark])
        k.boxes.push([bx0 + bayW / 2, CANTEEN_LEVELS.gallery3BottomY + 0.32, sz, bayW - 0.55, 0.07, 0.14, frameDark])
      }
      for (const sx of [gx1 + 0.04, gx0 - 0.04]) {
        for (const frac of [1 / 3, 2 / 3]) {
          k.boxes.push([sx, g3CY - 0.06, bz0 + bayW * frac, 0.16, g3H - 0.56, 0.11, frameDark])
        }
        k.boxes.push([sx, g3CY + 0.58, bz0 + bayW / 2, 0.16, 0.09, bayW - 0.55, frameDark])
      }
    }
  }

  // 5. Refined South Portal Recessed Slits, Cantilevered Steel-Glass Canopy, Tie-Rods & 1F/2F Framing
  for (const side of [-1, 1]) {
    // Deep dark-bronze frames centered cleanly inside the two vertical limestone slits per side (u = 10.29, 8.60)
    for (const u of [10.29, 8.6]) {
      const sx = 307 + side * u
      k.boxes.push([sx, 4.72, -126.22, 0.44, 8.56, 0.24, frameDark])
      for (let t = 1; t <= 4; t++) {
        k.boxes.push([sx, 0.44 + t * 1.72, -126.06, 0.44, 0.06, 0.16, frameDark])
      }
    }
    // Silver-framed campus notice board on 1F inner limestone reveal
    k.boxes.push([307 + side * 7.55, 1.85, -125.92, 1.88, 1.24, 0.12, '#8b9196'])
  }

  // 2F mezzanine floor slab & sleek cantilevered steel-ribbed entrance canopy (y = 4.58 m)
  k.slab([307, -128.4, 15.8, 5.2], '#b7b9b5', CANTEEN_LEVELS.floor2Y, 0.24)
  // Thin projecting brushed-steel canopy edge & outrigger ribs (reference image!)
  k.boxes.push([307, CANTEEN_LEVELS.floor2Y - 0.04, -124.75, 14.2, 0.09, 0.14, '#7d858c'])
  for (let i = -5; i <= 5; i++) {
    k.boxes.push([307 + i * 1.32, CANTEEN_LEVELS.floor2Y - 0.08, -125.55, 0.065, 0.12, 1.65, '#687178'])
  }
  // 4 ultra-slim brushed stainless steel suspension tie-rods from canopy up to portal ceiling soffit!
  for (const u of [-5.25, -1.75, 1.75, 5.25]) {
    k.cylinders.push([307 + u, 6.84, -124.95, 0.055, 4.46, 0.055, steelBright])
    // Machined top & bottom clevis fittings
    k.cylinders.push([307 + u, 4.66, -124.95, 0.11, 0.16, 0.11, '#858d94'])
    k.cylinders.push([307 + u, 8.95, -124.95, 0.12, 0.14, 0.12, '#858d94'])
  }
  // Slim stainless top handrail & vertical posts along 2F balcony balustrade
  k.boxes.push([307, CANTEEN_LEVELS.floor2Y + 0.96, -125.82, 14.0, 0.05, 0.06, steelBright])
  for (let i = -5; i <= 5; i++) {
    k.boxes.push([307 + i * 1.32, CANTEEN_LEVELS.floor2Y + 0.48, -125.82, 0.04, 0.96, 0.04, '#8d949a'])
  }
  // Solid dark aluminum floor threshold beam at 1F entrance base (prevents any sub-apron light-leak!)
  k.boxes.push([307, 0.48, -130.58, 15.6, 0.12, 0.26, frameDark])
  // Recessed 1F & 2F aluminum entrance door & window frames (z = -130.65)
  for (const floor of [0, 1]) {
    const y = floor === 0 ? 2.52 : 6.84
    const h = floor === 0 ? 4.02 : 4.25
    k.boxes.push([307, y, -130.72, 15.6, h, 0.16, frameDark])
    for (let i = -6; i <= 6; i++) {
      const x = 307 + i * 1.18
      k.boxes.push([x, y, -130.56, 0.065, h, 0.12, frameDark])
      k.boxes.push([x, y + 0.86, -130.56, 1.18, 0.065, 0.12, frameDark])
      if (!floor && Math.abs(i) <= 3) {
        k.boxes.push([x + 0.34, 1.52, -130.48, 0.032, 0.68, 0.07, steelBright])
      }
    }
  }
  if (night) {
    k.lit.push([307, 4.45, -128.4, 13.6, 0.06, 2.2, '#fff5db'])
    k.lit.push([307, 8.9, -128.2, 13.6, 0.06, 2.6, '#eef6ff'])
  }

  // 6. Refined Compact Recessed 7x4 Square Architectural Apertures + Tall Corner Windows on South Wings
  // (Matches reference image: subtle recessed 0.25x0.28 shadow pockets, NOT huge black dots!)
  for (const wx of [284.4, 329.4]) {
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row < 4; row++) {
        const ax = wx - 3.3 + col * 1.12
        const ay = 5.25 + row * 1.05
        const litPane = night && wx < 307 && row <= 2 && col >= 1 && col <= 5 && (row + col) % 2 === 0
        // Crisp recessed stone reveal trim around each compact square aperture
        k.boxes.push([ax, ay, -125.98, 0.31, 0.34, 0.06, '#bfb5a2'])
        ;(litPane ? k.lit : k.boxes).push([ax, ay, -125.95, 0.24, 0.26, 0.07, litPane ? '#d9ece2' : '#4a4d50'])
      }
    }
    // Tall narrow corner window right beside the projecting central portal (x = 290.4 left, 323.4 right)
    const vx = wx < 307 ? 290.4 : 323.4
    k.boxes.push([vx, 6.98, -125.95, 1.42, 3.05, 0.14, frameDark])
    k.boxes.push([vx, 7.65, -125.88, 1.38, 0.06, 0.12, frameDark])
    k.boxes.push([vx, 6.18, -125.88, 1.38, 0.06, 0.12, frameDark])
  }

  // 7. Crisp Stepped Overhanging Eave Trim, Fascia, Ridge Caps, Skylight Framing & Rooftop HVAC
  const edgeY = CANTEEN_LEVELS.eaveTopY - 0.04
  const eo = roofMeshes.eo
  const ox0 = CANTEEN_PLAN.westX - eo
  const ox1 = CANTEEN_PLAN.eastX + eo
  const oz0 = CANTEEN_PLAN.northZ - eo
  const oz1 = CANTEEN_PLAN.southZ + eo
  const addEdge = (x0: number, x1: number, z: number, nz: number) => {
    const len = x1 - x0
    const cx = (x0 + x1) / 2
    k.boxes.push([cx, edgeY - 0.08, z + nz * 0.03, len + 0.08, 0.32, 0.14, '#e9e8e3'])
    k.boxes.push([cx, edgeY + 0.08, z + nz * 0.04, len + 0.1, 0.11, 0.16, roofDark])
    k.boxes.push([cx, edgeY - 0.25, z + nz * 0.08, len + 0.1, 0.09, 0.14, '#565c62'])
  }
  const addEdgeZ = (z0: number, z1: number, x: number, nx: number) => {
    const len = z1 - z0
    const cz = (z0 + z1) / 2
    k.boxes.push([x + nx * 0.03, edgeY - 0.08, cz, 0.14, 0.32, len + 0.08, '#e9e8e3'])
    k.boxes.push([x + nx * 0.04, edgeY + 0.08, cz, 0.16, 0.11, len + 0.1, roofDark])
    k.boxes.push([x + nx * 0.08, edgeY - 0.25, cz, 0.14, 0.09, len + 0.1, '#565c62'])
  }
  addEdge(ox0, ox1, oz1, 1)
  addEdge(ox0, ox1, oz0, -1)
  addEdgeZ(oz0, oz1, ox1, 1)
  addEdgeZ(oz0, oz1, ox0, -1)
  // Inner atrium eave trim
  addEdge(300, 314, -139, -1)
  addEdge(300, 314, -169, 1)
  addEdgeZ(-169, -139, 314, -1)
  addEdgeZ(-169, -139, 300, 1)

  // Ridge caps & 4 diagonal hip ridges
  const ridgeY = CANTEEN_LEVELS.ridgeY + 0.06
  k.boxes.push([307, ridgeY, -176.5, 43.2, 0.15, 0.26, roofDark])
  k.boxes.push([307, ridgeY, -131.5, 43.2, 0.15, 0.26, roofDark])
  k.boxes.push([285.5, ridgeY, -154, 0.26, 0.15, 45.2, roofDark])
  k.boxes.push([328.5, ridgeY, -154, 0.26, 0.15, 45.2, roofDark])
  for (const [ox, oz, ix, iz] of [
    [ox0, oz0, 285.5, -176.5],
    [ox1, oz0, 328.5, -176.5],
    [ox1, oz1, 328.5, -131.5],
    [ox0, oz1, 285.5, -131.5],
  ]) {
    const dx = ix - ox,
      dz = iz - oz,
      dy = CANTEEN_LEVELS.ridgeY - (CANTEEN_LEVELS.eaveTopY - 0.02)
    const flat = Math.hypot(dx, dz)
    k.boxes.push([
      (ox + ix) / 2,
      (CANTEEN_LEVELS.eaveTopY + CANTEEN_LEVELS.ridgeY) / 2 + 0.03,
      (oz + iz) / 2,
      0.18,
      0.13,
      Math.hypot(flat, dy) + 0.08,
      roofDark,
      Math.atan2(dx, dz),
      -Math.atan2(dy, flat),
    ])
  }

  // Closed central atrium skylight roof & mullions
  const skyY = CANTEEN_LEVELS.eaveTopY + 0.45
  k.boxes.push([307, skyY, -154, 14.3, 0.3, 30.3, '#d4d6d2'])
  for (const sz of [-1, 1]) {
    k.boxes.push([307, skyY - 0.14, -154 + sz * 15.02, 14.7, 0.5, 0.3, '#4c545e'])
    k.boxes.push([307, skyY + 0.24, -154 + sz * 14.62, 14.9, 0.18, 0.44, '#4c545e'])
  }
  for (const sx of [-1, 1]) {
    k.boxes.push([307 + sx * 7.02, skyY - 0.14, -154, 0.3, 0.5, 30.3, '#4c545e'])
    k.boxes.push([307 + sx * 6.82, skyY + 0.24, -154, 0.44, 0.18, 30.5, '#4c545e'])
  }
  for (const sx of [-3.4, 3.4]) {
    for (const off of [-1.15, 1.15]) k.boxes.push([307 + sx + off, skyY + 0.3, -154, 0.1, 0.12, 24.4, '#5a636c'])
    for (let i = -6; i <= 6; i++) k.boxes.push([307 + sx, skyY + 0.3, -154 + i * 4, 2.4, 0.12, 0.09, '#5a636c'])
  }
  k.boxes.push([307, skyY + 0.28, -154, 1.6, 0.12, 24.8, '#e6e7e2'])

  // Rooftop HVAC units
  const hvacBase = CANTEEN_LEVELS.ridgeY + 0.02
  for (const [rx, rz] of [
    [291, -173],
    [321, -173],
    [323, -155],
    [291, -148],
  ]) {
    k.boxes.push([rx, hvacBase + 0.44, rz, 3.4, 0.85, 2.2, '#b6bbc0'])
    k.boxes.push([rx, hvacBase + 0.92, rz, 2.6, 0.16, 1.5, '#6d737a'])
    for (const dx of [-0.85, 0.85])
      k.cylinders.push([rx + dx, hvacBase + 1.03, rz, 0.95, 0.13, 0.95, '#4e555b'])
  }

  // Night golden architectural LED cove line right under outer canopy overhang
  if (night) {
    const ledY = CANTEEN_LEVELS.eaveBottomY - 0.05
    k.lit.push([307, ledY, oz0 + 0.18, ox1 - ox0 - 0.4, 0.09, 0.09, '#ffcf6b'])
    k.lit.push([307, ledY, oz1 - 0.18, ox1 - ox0 - 0.4, 0.09, 0.09, '#ffcf6b'])
    k.lit.push([ox0 + 0.18, ledY, -154, 0.09, 0.09, oz1 - oz0 - 0.4, '#ffcf6b'])
    k.lit.push([ox1 - 0.18, ledY, -154, 0.09, 0.09, oz1 - oz0 - 0.4, '#ffcf6b'])
  }

  return k
}

export function CanteenMainBuilding({ night }: { night: boolean }) {
  const limestone = useMemo(createLimestoneCladdingPBR, [])
  const glassTex = useMemo(() => createArchitecturalGlassTexture(night), [night])
  const ledTex = useMemo(() => createLedFasciaTexture(night), [night])
  const archKit = useMemo(() => buildArchitectureDetailKit(night), [night])

  // Pre-build world-UV limestone geometries for every structural wall & monumental stepped pier
  const stoneMeshes = useMemo(
    () =>
      LIMESTONE_BLOCKS.map(([x, y, z, w, h, d]) => ({
        pos: [x, y, z] as [number, number, number],
        geo: makeWorldUVBox(w, h, d),
      })),
    [],
  )

  useEffect(() => {
    return () => {
      limestone.map.dispose()
      limestone.bumpMap.dispose()
      limestone.roughnessMap.dispose()
      stoneMeshes.forEach((m) => m.geo.dispose())
    }
  }, [limestone, stoneMeshes])

  useEffect(() => {
    return () => {
      glassTex.dispose()
      ledTex.dispose()
    }
  }, [glassTex, ledTex])

  const gi = CANTEEN_PLAN.galleryInset
  const g3W = CANTEEN_PLAN.width - gi * 2
  const g3D = CANTEEN_PLAN.depth - gi * 2
  const g3H = CANTEEN_LEVELS.gallery3TopY - CANTEEN_LEVELS.gallery3BottomY - 0.56
  const g3CY = (CANTEEN_LEVELS.gallery3BottomY + CANTEEN_LEVELS.gallery3TopY) / 2 - 0.05

  // Shared photorealistic architectural glass material (crisp reflective teal-sky slate, matching reference image!)
  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: glassTex,
        color: night ? '#fff3d6' : '#dcebf6',
        emissive: night ? '#b88642' : '#1b354a',
        emissiveMap: night ? glassTex : null,
        emissiveIntensity: night ? 0.52 : 0.28,
        roughness: 0.08,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.94,
        envMapIntensity: 1.35,
      }),
    [glassTex, night],
  )
  useEffect(() => () => glassMat.dispose(), [glassMat])

  return (
    <group name="食光里食堂主楼高精度建筑">
      {/* 1. Bespoke Warm Dry-Hung Limestone Cladding (1024px Albedo + Bump + Roughness, warm sunlit GI bounce!) */}
      {stoneMeshes.map((m, idx) => (
        <mesh key={idx} geometry={m.geo} position={m.pos} castShadow receiveShadow>
          <meshStandardMaterial
            map={limestone.map}
            bumpMap={limestone.bumpMap}
            bumpScale={0.035}
            roughnessMap={limestone.roughnessMap}
            roughness={0.82}
            metalness={0.02}
            color={night ? '#bfb7a7' : '#f4eee2'}
            emissive={night ? '#000000' : '#4a4134'}
            emissiveIntensity={night ? 0 : 0.2}
            envMapIntensity={0.85}
          />
        </mesh>
      ))}

      {/* 2. Architectural Concrete Cornices, 3F Pilasters, Portal Steel Canopy, Tie-Rods & Roof Eave Trim */}
      <SiteKit kit={archKit} />

      {/* 3. Iconic Dark Bronze-Charcoal Full-Width LED Display Band across Projecting Central Portal */}
      <mesh position={[307.0, 9.45, -124.75]}>
        <planeGeometry args={[30.5, 0.86]} />
        <meshStandardMaterial
          map={ledTex}
          emissive={night ? '#ffad42' : '#000000'}
          emissiveMap={night ? ledTex : undefined}
          emissiveIntensity={night ? 0.95 : 0}
          roughness={0.48}
          metalness={0.18}
        />
      </mesh>

      {/* 4. 3F Clerestory Curtain-Wall Glazing (all 4 outer elevations + subtle tilted open sashes) */}
      <mesh position={[307, g3CY, CANTEEN_PLAN.southZ - gi + 0.01]} material={glassMat}>
        <planeGeometry args={[g3W, g3H]} />
      </mesh>
      <mesh position={[307, g3CY, CANTEEN_PLAN.northZ + gi - 0.01]} rotation={[0, Math.PI, 0]} material={glassMat}>
        <planeGeometry args={[g3W, g3H]} />
      </mesh>
      <mesh position={[CANTEEN_PLAN.eastX - gi + 0.01, g3CY, -154]} rotation={[0, Math.PI / 2, 0]} material={glassMat}>
        <planeGeometry args={[g3D, g3H]} />
      </mesh>
      <mesh position={[CANTEEN_PLAN.westX + gi - 0.01, g3CY, -154]} rotation={[0, -Math.PI / 2, 0]} material={glassMat}>
        <planeGeometry args={[g3D, g3H]} />
      </mesh>
      {/* Subtle tilted open casement sashes along South 3F face (reference image!) */}
      {[-19.2, -8.1, 3.2, 14.3, 21.6].map((dx) => (
        <mesh
          key={dx}
          position={[307 + dx, g3CY - 0.25, CANTEEN_PLAN.southZ - gi + 0.22]}
          rotation={[0.24, 0, 0]}
          material={glassMat}
        >
          <boxGeometry args={[1.15, 1.65, 0.05]} />
        </mesh>
      ))}

      {/* 5. South Portal Recessed 1F & 2F Glazing, Dual Vertical Slit Windows & Corner Tall Windows */}
      <mesh position={[307, 2.52, -130.6]} material={glassMat}>
        <planeGeometry args={[15.2, 3.96]} />
      </mesh>
      <mesh position={[307, 6.84, -130.6]} material={glassMat}>
        <planeGeometry args={[15.2, 4.1]} />
      </mesh>
      {[-1, 1].flatMap((side) =>
        [10.29, 8.6].map((u) => (
          <mesh key={`${side}_${u}`} position={[307 + side * u, 4.72, -126.08]} material={glassMat}>
            <planeGeometry args={[0.36, 8.35]} />
          </mesh>
        )),
      )}
      {[290.4, 323.4].map((vx) => (
        <mesh key={vx} position={[vx, 6.98, -125.86]} material={glassMat}>
          <planeGeometry args={[1.28, 2.9]} />
        </mesh>
      ))}
      {/* Transparent tinted glass on cantilevered 2F rain canopy & 2F balcony balustrade */}
      <mesh position={[307, CANTEEN_LEVELS.floor2Y - 0.02, -125.55]}>
        <boxGeometry args={[14.0, 0.05, 1.6]} />
        <meshPhysicalMaterial color="#8eb2c4" transparent opacity={0.44} roughness={0.08} metalness={0.12} depthWrite={false} />
      </mesh>
      <mesh position={[307, CANTEEN_LEVELS.floor2Y + 0.48, -125.82]}>
        <boxGeometry args={[13.9, 0.88, 0.04]} />
        <meshPhysicalMaterial color="#8eb2c4" transparent opacity={0.38} roughness={0.08} metalness={0.12} depthWrite={false} />
      </mesh>

      {/* 6. Crisp Cantilevered Light-Ivory Roof Soffit + Refined Matte Slate-Tile Hipped Roof */}
      <mesh geometry={roofMeshes.eaveGeo} receiveShadow castShadow>
        <meshStandardMaterial
          color={night ? '#c8c8c2' : '#ecebe6'}
          emissive={night ? '#000000' : '#3a3934'}
          emissiveIntensity={night ? 0 : 0.14}
          roughness={0.76}
        />
      </mesh>
      <mesh geometry={roofMeshes.slopeGeo} receiveShadow castShadow>
        <CampusSurface id="grey_roof_tiles" color="#454d58" repeat={[1.35, 1.35]} double />
      </mesh>
      <mesh geometry={roofMeshes.ridgeDeckGeo} receiveShadow>
        <meshStandardMaterial color="#8d939a" roughness={0.88} />
      </mesh>
      {/* Central atrium dual skylight glass ribbons */}
      {[303.6, 310.4].map((px) => (
        <mesh key={px} position={[px, CANTEEN_LEVELS.eaveTopY + 0.73, -154]} receiveShadow>
          <boxGeometry args={[2.1, 0.08, 24.2]} />
          <meshPhysicalMaterial
            color="#6e93ab"
            roughness={0.1}
            metalness={0.2}
            clearcoat={0.9}
            clearcoatRoughness={0.08}
            envMapIntensity={1.25}
          />
        </mesh>
      ))}
    </group>
  )
}
