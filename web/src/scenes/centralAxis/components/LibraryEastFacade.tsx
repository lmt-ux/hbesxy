import { useMemo } from 'react'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { library, shore } from '../../../config/axisLevels'

const stone = '#dcc9a6'
const stoneDark = '#c8b490'
const plinth = '#494e53'
const plinthSeam = '#363a3e'
const frame = '#242d35'
const canopyDark = '#2d3339'
const canopyTrim = '#4a525a'

/**
 * Authentic Library East Facade facing Ruqin Lake & Zhiyin Bridge (图书馆东立面).
 * Matches daytime & nighttime survey photos:
 * - Ground floor (1F) sits flush on the flat lakeside plaza at y = the lakeside apron
 *   with dark-grey granite podium, wide cantilevered dark steel canopy + tension tie-rods,
 *   stainless accessible ramp, and illuminated central entrance lobby with indoor grand stairs
 *   and glowing wooden bookshelves visible behind the glass.
 * - Upper 5 stories (2F–6F): projecting central beige-stone block organized into 3 × 3 deeply
 *   recessed window bays with horizontal metal safety railings, flanked by recessed vertical
 *   transition bays and projecting corner wings with continuous tall vertical glass slits.
 * - Top 7F recessed dark-glass attic clerestory beneath the deep overhanging dark-slate eaves.
 */
function buildEastFacade(night: boolean) {
  const l = new Detail(night)
  const k = l.pieces
  const lit = night ? k.lit : k.boxes
  // Facade anchor at x = 276.0 (east face of Main Library), z = 0, facing +X (yaw = Math.PI / 2)
  // Note: for yaw = Math.PI / 2, local +u maps to world -Z (north), local -u maps to world +Z (south),
  // and local +v maps to world +X (outward east toward Ruqin Lake).
  const face = l.facade(276.0, 0, Math.PI / 2)
  const baseY = shore.level
  const y1fTop = baseY + 5.02
  // The lakeside entrance moves with its plaza, but the top clerestory
  // belongs to the existing library roof. Fit the five repeated storeys
  // between the two, keeping doors, railings and frames coincident.
  const roofSpring = 23.36
  const detailRise = 5 * 4.5
  const fitY = (y: number) => y <= y1fTop ? y :
    y >= y1fTop + detailRise ? roofSpring + y - y1fTop - detailRise :
    y1fTop + (y - y1fTop) * (roofSpring - y1fTop) / detailRise
  const box = (...args: Parameters<typeof face.box>) => {
    const y = args[1], h = args[4], lo = fitY(y-h/2), hi = fitY(y+h/2)
    args[1] = (lo+hi)/2; args[4] = hi-lo
    return face.box(...args)
  }
  // 0. Solid lower structural backing behind the east wing (y = shore.level to library.y = +4.92)
  // so no gap or underside air is ever visible under Main Library.
  face.box(0, (baseY + library.y)/2, -4.6, 54.0, library.y-baseY, 9.0, '#3a3e42')

  // 1. 1F Ground-Floor Dark Charcoal-Grey Granite Podium (between the entry and the canopy)
  const h1f = y1fTop - baseY
  const mid1f = baseY + h1f / 2
  // Recessed dark interior wall behind 1F glass doors & windows
  box(0, mid1f, -0.35, 53.8, h1f, 0.4, '#24292e')
  // Solid dark-grey granite cladding on outer flanks & above/between window bays
  for (const s of [-1, 1]) {
    // Outer wing solid stone corners & piers
    box(s * 25.5, mid1f, 0.08, 3.0, h1f, 0.46, plinth)
    box(s * 20.6, mid1f, 0.08, 2.2, h1f, 0.46, plinth)
    box(s * 16.0, mid1f, 0.08, 2.1, h1f, 0.46, plinth)
    box(s * 10.6, mid1f, 0.08, 1.35, h1f, 0.46, plinth)
    box(s * 5.8, mid1f, 0.08, 1.35, h1f, 0.46, plinth)
    // Dark stone spandrel header above 1F glass openings
    box(s * 13.5, y1fTop - 0.42, 0.08, 27.0, 0.84, 0.48, plinth)
    // Subtle dark-granite horizontal joint lines on 1F podium
    for (const ry of [1.2, 2.4, 3.6, 4.45]) {
      box(s * 21.0, baseY + ry, 0.32, 12.0, 0.03, 0.02, plinthSeam)
    }
  }

  // Central Glass Entrance Lobby (u ∈ [-5.1, +5.1], y = baseY+0.14 .. baseY+4.18)
  const doorH = 4.04
  const doorMidY = baseY + 0.14 + doorH / 2
  // Bright warm-lit interior lobby with grand indoor staircase & glowing wooden bookshelves (Night Photo 3)
  box(0, doorMidY, -1.8, 10.4, doorH, 0.14, night ? '#ffdca0' : '#d5c7ad', lit)
  // Indoor grand staircase steps rising inside the lobby behind the glass
  for (let st = 0; st < 8; st++) {
    box(0, baseY + 0.35 + st * 0.24, -0.95 - st * 0.11, 5.2, 0.22, 0.26, night ? '#d9bc92' : '#9c9284', lit)
  }
  // Illuminated multi-tier wooden bookshelves visible above the lobby stair (Night Photo 3)
  for (let row = 0; row < 3; row++) {
    const sy = baseY + 2.25 + row * 0.56
    box(0, sy, -1.45, 6.2, 0.07, 0.32, '#69452a')
    box(0, sy + 0.24, -1.55, 6.0, 0.38, 0.18, night ? '#ffdf9a' : '#8d6442', lit)
  }
  // Central glass entrance frame & multi-pane mullions
  box(0, doorMidY, 0.06, 10.1, doorH, 0.08, night ? '#3c4c57' : '#2f4556', k.glass)
  for (let c = -4; c <= 4; c++) {
    box(c * 1.25, doorMidY, 0.12, 0.07, doorH, 0.1, frame, k.steel)
  }
  for (const ry of [0.18, 2.38, 3.28, 4.14]) {
    box(0, baseY + ry, 0.12, 10.15, 0.08, 0.1, frame, k.steel)
  }

  // Flanking 1F Mullioned Glass Bays (2 wide bays on each side + 2 recessed outer bays)
  for (const s of [-1, 1]) {
    for (const [bu, bw] of [
      [8.2, 3.45],
      [13.1, 3.55],
      [18.2, 2.3],
      [22.8, 2.2],
    ] as [number, number][]) {
      const u = s * bu
      const glowBay = night && bu < 15
      box(u, doorMidY, -0.14, bw, doorH - 0.1, 0.08, glowBay ? '#f7d89c' : '#263a47', glowBay ? k.lit : k.glass)
      box(u, doorMidY, 0.04, bw, doorH - 0.1, 0.06, '#324858', k.glass)
      // 3×3 mullion grid
      const cols = bw > 3 ? 3 : 2
      for (let c = 0; c <= cols; c++) {
        box(u - bw / 2 + (c * bw) / cols, doorMidY, 0.09, 0.065, doorH, 0.09, frame, k.steel)
      }
      for (const ry of [0.18, 1.38, 2.68, 4.08]) {
        box(u, baseY + ry, 0.09, bw + 0.05, 0.065, 0.09, frame, k.steel)
      }
    }
  }

  // Wide Flat Dark-Grey Cantilevered Entrance Canopy (z ∈ [-16.8, +16.8]) + Diagonal Tension Rods (Photo 2)
  const canopyY = y1fTop - 0.24
  box(0, canopyY, 1.48, 33.8, 0.42, 2.86, canopyDark, k.steel)
  box(0, canopyY - 0.22, 1.48, 33.5, 0.04, 2.74, canopyTrim)
  box(0, canopyY + 0.22, 2.91, 33.9, 0.05, 0.08, '#727b82', k.metal)
  // 8 diagonal stainless tension tie-rods anchoring the canopy outer lip back up to 2F piers
  for (const ru of [-15.2, -10.8, -6.4, -2.2, 2.2, 6.4, 10.8, 15.2]) {
    box(ru, canopyY + 0.24, 2.68, 0.12, 0.1, 0.16, '#8b949b', k.metal)
    box(ru, canopyY + 1.88, 0.26, 0.12, 0.14, 0.12, '#8b949b', k.metal)
    l.poles.stem([278.68, canopyY + 0.24, -ru], [276.26, fitY(canopyY + 1.88), -ru], 0.022, 0.022, '#aab3ba', 8)
  }
  // Recessed warm soffit downlights beneath canopy
  for (let lu = -14.5; lu <= 14.5; lu += 2.9) {
    box(lu, canopyY - 0.24, 1.7, 0.22, 0.03, 0.22, '#fff0c8', lit)
  }

  // Stainless-Steel Accessible Ramp & Tubular Handrail along South-Left Side of Entrance (Photo 2)
  // In local facade coords, south = negative u (u ∈ [-15.2, -5.6])
  {
    const rampY0 = baseY + 0.16
    box(-10.4, rampY0 + 0.14, 1.15, 9.4, 0.28, 1.65, '#a8a7a0')
    for (const rv of [0.38, 1.92]) {
      k.solid([276+rv,10.4,.056,9.4],rampY0+.22,.92)
      l.poles.stem([276.0 + rv, rampY0 + 1.12, 5.7], [276.0 + rv, rampY0 + 1.12, 15.1], 0.028, 0.028, '#c6cdd2', 10)
      l.poles.stem([276.0 + rv, rampY0 + 0.68, 5.7], [276.0 + rv, rampY0 + 0.68, 15.1], 0.02, 0.02, '#b8c0c6', 8)
      for (let rz = 5.7; rz <= 15.15; rz += 1.56) {
        l.poles.stem([276.0 + rv, rampY0 + 0.22, rz], [276.0 + rv, rampY0 + 1.14, rz], 0.024, 0.024, '#c2c9ce', 8)
      }
    }
  }

  // 2. 2F–6F Authentic Beige-Stone Facade (five storeys fitted below the fixed roof)
  const stories = 5
  const floorH = 4.5
  const upperH = stories * floorH
  const upperMidY = y1fTop + upperH / 2

  // 2a. Central Projecting Beige-Stone Block (u ∈ [-15.4, +15.4], projecting to v = +0.88)
  // Recessed dark window backing plane
  box(0, upperMidY, 0.12, 30.8, upperH, 0.24, '#222b33')
  // 4 major vertical projecting beige-stone pilasters separating the 3 × 3 window groups
  for (const pu of [-14.7, -5.0, 5.0, 14.7]) {
    box(pu, upperMidY, 0.56, 1.4, upperH, 0.96, stone, k.walls)
  }
  // Top attic cornice band above 6F across the central projecting block
  box(0, y1fTop + upperH - 0.34, 0.56, 30.8, 0.68, 0.96, stone, k.walls)

  // 3 Bay Groups × 3 Deeply Recessed Tall Windows × 5 Stories = 45 Windows (Photos 2 & Night 3)
  const groupCenters = [-9.85, 0, 9.85]
  for (const [gi, gc] of groupCenters.entries()) {
    // 2 intermediate vertical stone mullions separating the 3 windows inside each group
    for (const mu of [-1.42, 1.42]) {
      box(gc + mu, upperMidY, 0.54, 0.52, upperH, 0.92, stone, k.walls)
    }
    for (let fl = 0; fl < stories; fl++) {
      const fy = y1fTop + fl * floorH
      // Horizontal beige-stone spandrel beam between floors
      box(gc, fy + 0.52, 0.52, 8.6, 1.04, 0.88, stone, k.walls)
      // Crisp horizontal stone course line
      box(gc, fy + 0.06, 0.97, 8.6, 0.03, 0.02, stoneDark)

      for (const [wi, wuOff] of [-2.84, 0, 2.84].entries()) {
        const wu = gc + wuOff
        const winY = fy + 2.74
        const winW = 2.28
        const winH = 3.36
        // Realistic mixed study-room illumination at night (warm 2F/3F reading rooms + cool 5F/6F offices)
        const hash = (gi * 7 + wi * 13 + fl * 5) % 11
        const isLit = night && (fl <= 1 ? hash < 7 : fl === 3 ? hash < 6 : hash < 3)
        const roomCol = fl <= 1 ? '#ffe2a6' : fl === 3 ? '#dcefff' : '#ffebb8'
        box(wu, winY, 0.25, winW, winH, 0.08, isLit ? roomCol : '#243644', isLit ? k.lit : k.glass)
        // Dark window outer frame, vertical divider & upper transom
        box(wu, winY, 0.32, 0.06, winH, 0.09, frame, k.steel)
        box(wu, winY + 0.72, 0.32, winW, 0.065, 0.09, frame, k.steel)
        box(wu, fy + 1.06, 0.36, winW, 0.08, 0.14, frame, k.steel)
        // Distinctive horizontal louvered metal safety railing across the bottom 0.92 m of every window (Photo 2)
        for (let r = 0; r < 4; r++) {
          box(wu, fy + 1.24 + r * 0.22, 0.44, winW + 0.04, 0.035, 0.04, '#3a4249', k.steel)
        }
      }
    }
  }

  // 2b. Flanking Recessed Transition Bays (u ∈ [±15.4, ±20.4], v ≈ +0.25)
  for (const s of [-1, 1]) {
    box(s * 17.9, upperMidY, 0.1, 5.0, upperH, 0.56, stone, k.walls)
    for (let fl = 0; fl < stories; fl++) {
      const fy = y1fTop + fl * floorH
      for (const wu of [16.9, 18.95]) {
        const isLit = night && (fl + Math.round(wu) + (s > 0 ? 1 : 0)) % 3 === 0
        box(s * wu, fy + 2.65, 0.4, 1.15, 2.55, 0.08, isLit ? '#d8eeff' : '#233543', isLit ? k.lit : k.glass)
        box(s * wu, fy + 2.65, 0.45, 0.05, 2.55, 0.06, frame, k.steel)
      }
    }
  }

  // 2c. Outer Projecting Beige-Stone Corner Wings (u ∈ [±20.4, ±27.0], projecting to v = +1.35)
  // Features 4 continuous tall vertical dark-glass slits running unbroken through 2F–6F (Photos 2 & Night 3)
  for (const s of [-1, 1]) {
    box(s * 23.7, upperMidY, 0.55, 6.6, upperH, 1.55, stone, k.walls)
    for (let slit = 0; slit < 4; slit++) {
      const su = s * (21.55 + slit * 1.42)
      box(su, upperMidY - 0.15, 1.32, 0.68, upperH - 1.2, 0.1, '#263a4a', k.glass)
      // Floor spandrel bars & occasional lit study windows inside the vertical slits
      for (let fl = 0; fl < stories; fl++) {
        const fy = y1fTop + fl * floorH
        box(su, fy + 0.55, 1.38, 0.72, 0.55, 0.08, '#2d3740', k.steel)
        if (night && (slit + fl * 2 + (s > 0 ? 1 : 0)) % 5 === 0) {
          box(su, fy + 2.55, 1.35, 0.62, 2.4, 0.06, fl % 2 ? '#ffe1a4' : '#d2ebff', k.lit)
        }
      }
    }
  }

  // 3. 7F Recessed Dark-Glass Attic Clerestory Band (y = +23.36 .. +26.05 m) under Overhanging Eaves
  const atticY = y1fTop + upperH + 1.32
  box(0, atticY, -0.1, 53.6, 2.64, 0.45, '#1b242d')
  box(0, atticY, 0.16, 53.4, 2.25, 0.08, '#2a3d4c', k.glass)
  for (let u = -25.5; u <= 25.5; u += 2.55) {
    box(u, atticY, 0.24, 0.55, 2.55, 0.22, '#3d464f', k.steel)
  }
  // Deep dark-slate overhanging eave soffit at roof level (y ≈ +26.09 m)
  box(0, y1fTop + upperH + 2.66, 1.65, 57.6, 0.32, 4.1, '#26313e', k.steel)

  return l
}

export function LibraryEastFacade({ night }: { night: boolean }) {
  const layout = useMemo(() => buildEastFacade(night), [night])
  return <DetailMesh layout={layout} />
}
