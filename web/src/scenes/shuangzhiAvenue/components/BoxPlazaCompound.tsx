import { MarketWalk } from './MarketWalk'
import { PodocarpusRoundabout } from './PodocarpusRoundabout'
import { BoxPlazaCraft } from './BoxPlazaCraft'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { CampusSurface } from '../../../engine/components/CampusSurface'

function buildBoxPlazaGeometry() {
  // Raised granite plaza (x=207.25..255.15, z=-169..-105.4) with SE corner cleanly carved
  // around the circular roundabout outer curb (center=[260,-100], r=14.32).
  const s = new THREE.Shape()
  s.moveTo(207.25, 169) // -z = 169
  s.lineTo(255.15, 169)
  // East edge down to roundabout north opening (r=14.32 at x=255.15 -> z=-113.48)
  const r = 14.32
  const aStart = -Math.acos((255.15 - 260) / r) // ~-1.915 rad (top-left of circle)
  const aEnd = -Math.PI + Math.asin((105.4 - 100) / r) // ~-2.755 rad (bottom-left of circle)
  s.lineTo(255.15, 100 - r * Math.sin(aStart))
  const segs = 28
  for (let i = 1; i <= segs; i++) {
    const a = aStart + ((aEnd - aStart) * i) / segs
    const wx = 260 + Math.cos(a) * r
    const wz = -100 + Math.sin(a) * r
    s.lineTo(wx, -wz)
  }
  s.lineTo(207.25, 105.4)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.23, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  // World-scale planar UVs so granite tiles stay crisp without stretching
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.28, p.getZ(i) * 0.28)
  uv.needsUpdate = true
  g.computeVertexNormals()
  return g
}
const boxPlazaGeo = buildBoxPlazaGeometry()

function buildRoundedLawnGeometry(cx: number, cz: number, w: number, d: number, r: number, depth: number) {
  const hw = w / 2,
    hd = d / 2
  const s = new THREE.Shape()
  s.moveTo(cx - hw + r, -cz - hd)
  s.lineTo(cx + hw - r, -cz - hd)
  s.absarc(cx + hw - r, -cz - hd + r, r, -Math.PI / 2, 0, false)
  s.lineTo(cx + hw, -cz + hd - r)
  s.absarc(cx + hw - r, -cz + hd - r, r, 0, Math.PI / 2, false)
  s.lineTo(cx - hw + r, -cz + hd)
  s.absarc(cx - hw + r, -cz + hd - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(cx - hw, -cz - hd + r)
  s.absarc(cx - hw + r, -cz - hd + r, r, Math.PI, Math.PI * 1.5, false)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 })
  g.rotateX(-Math.PI / 2)
  g.computeVertexNormals()
  return g
}
// Video B 00:10–00:14: Graceful rounded-corner stone-curbed manicured green lawn east of MarketWalk
const eastLawnCurbGeo = buildRoundedLawnGeometry(244.8, -160.2, 11.4, 8.2, 1.55, 0.34)
const eastLawnTurfGeo = buildRoundedLawnGeometry(244.8, -160.2, 10.95, 7.75, 1.38, 0.365)

const CONTAINER_DARK = '#4d3b31'
const CONTAINER_CHARCOAL = '#363a40'
const CONTAINER_WHITE = '#eceae2'
const CONTAINER_RED = '#be3027'
const CONTAINER_ORANGE = '#de7137'
const FASCIA_RED = '#72312c'
const RAIL_YELLOW = '#deb934'
import { shopDeck, westPods } from '../../../config/marketPlan'

/**
 * Adds a corrugated shipping container module with vertical steel ribs and framed storefront glazing.
 */
function addCorrugatedBox(
  kit: Kit,
  x: number,
  yBottom: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  ribColor = '#2e241f',
  glassSides: ('east' | 'south' | 'west' | 'north')[] = [],
  night = false,
  signColor?: string,
  detailedRoof = false,
) {
  kit.steel.push([x, yBottom + h / 2, z, w, h, d, color])
  const step = 0.238
  for (let u = -w / 2 + 0.4; u <= w / 2 - 0.4; u += step) {
    kit.steel.push([x + u, yBottom + h / 2, z + d / 2 + 0.03, 0.073, h - 0.14, 0.034, ribColor])
    kit.steel.push([x + u, yBottom + h / 2, z - d / 2 - 0.03, 0.073, h - 0.14, 0.034, ribColor])
  }
  for (let v = -d / 2 + 0.4; v <= d / 2 - 0.4; v += step) {
    kit.steel.push([x + w / 2 + 0.03, yBottom + h / 2, z + v, 0.034, h - 0.14, 0.073, ribColor])
    kit.steel.push([x - w / 2 - 0.03, yBottom + h / 2, z + v, 0.034, h - 0.14, 0.073, ribColor])
  }
  if (detailedRoof) {
    const roofY = yBottom + h
    const trimCol = color === CONTAINER_WHITE ? '#8f949a' : '#353a40'
    const deckCol = color === CONTAINER_WHITE ? '#d3d5d1' : '#5e6368'
    const seamCol = color === CONTAINER_WHITE ? '#babdb8' : '#4a4f55'
    // Raised steel parapet coping framing all 4 top edges + realistic weathered standing-seam roof deck
    kit.steel.push([x, roofY + 0.08, z + d / 2 - 0.06, w + 0.12, 0.16, 0.14, trimCol])
    kit.steel.push([x, roofY + 0.08, z - d / 2 + 0.06, w + 0.12, 0.16, 0.14, trimCol])
    kit.steel.push([x + w / 2 - 0.06, roofY + 0.08, z, 0.14, 0.16, d + 0.12, trimCol])
    kit.steel.push([x - w / 2 + 0.06, roofY + 0.08, z, 0.14, 0.16, d + 0.12, trimCol])
    kit.steel.push([x, roofY + 0.025, z, w - 0.24, 0.05, d - 0.24, deckCol])
    // Standing-seam roof ribs running across the shorter span
    if (w <= d) {
      for (let v = -d / 2 + 0.45; v <= d / 2 - 0.45; v += 0.46) {
        kit.steel.push([x, roofY + 0.065, z + v, w - 0.34, 0.032, 0.085, seamCol])
      }
    } else {
      for (let u = -w / 2 + 0.45; u <= w / 2 - 0.45; u += 0.46) {
        kit.steel.push([x + u, roofY + 0.065, z, 0.085, 0.032, d - 0.34, seamCol])
      }
    }
    // 4 ISO container corner castings
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        kit.metal.push([x + sx * (w / 2 - 0.04), roofY + 0.1, z + sz * (d / 2 - 0.04), 0.22, 0.18, 0.22, '#5e646b'])
      }
    }
  }

  const glass = night ? '#ffd38a' : '#2a4052'
  const frame = '#22282f'
  for (const side of glassSides) {
    if (side === 'east' || side === 'west') {
      const sx = side === 'east' ? 1 : -1
      const span = d * 0.78
      const winH = h * 0.62
      const winY = yBottom + h * 0.45
      kit.boxes.push([x + sx * (w / 2 + 0.05), winY, z, 0.08, winH + 0.14, span + 0.14, frame])
      ;(night ? kit.lit : kit.glass).push([x + sx * (w / 2 + 0.08), winY, z, 0.04, winH, span, glass])
      // Crisp vertical window mullions & upper transom bar so every container reads as a real architectural facade
      const cols = Math.max(2, Math.round(span / 1.5))
      for (let c = 1; c < cols; c++) {
        const mz = z - span / 2 + (span * c) / cols
        kit.boxes.push([x + sx * (w / 2 + 0.11), winY, mz, 0.06, winH + 0.06, 0.075, frame])
      }
      kit.boxes.push([x + sx * (w / 2 + 0.11), winY + winH * 0.24, z, 0.06, 0.07, span + 0.06, frame])
      if (signColor)
        kit.boxes.push([x + sx * (w / 2 + 0.09), yBottom + h * 0.85, z, 0.08, h * 0.18, d * 0.88, signColor])
    } else {
      const sz = side === 'south' ? 1 : -1
      const span = w * 0.78
      const winH = h * 0.62
      const winY = yBottom + h * 0.45
      kit.boxes.push([x, winY, z + sz * (d / 2 + 0.05), span + 0.14, winH + 0.14, 0.08, frame])
      ;(night ? kit.lit : kit.glass).push([x, winY, z + sz * (d / 2 + 0.08), span, winH, 0.04, glass])
      const cols = Math.max(2, Math.round(span / 1.5))
      for (let c = 1; c < cols; c++) {
        const mx = x - span / 2 + (span * c) / cols
        kit.boxes.push([mx, winY, z + sz * (d / 2 + 0.11), 0.075, winH + 0.06, 0.06, frame])
      }
      kit.boxes.push([x, winY + winH * 0.24, z + sz * (d / 2 + 0.11), span + 0.06, 0.07, 0.06, frame])
      if (signColor)
        kit.boxes.push([x, yBottom + h * 0.85, z + sz * (d / 2 + 0.09), w * 0.88, h * 0.18, 0.08, signColor])
    }
  }
}

/**
 * Adds bright yellow safety guardrail + mesh posts around a 2F balcony edge.
 */
function addYellowTerraceRail(kit: Kit, x0: number, z0: number, x1: number, z1: number, yBase: number) {
  const h = 1.15
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const lenX = Math.abs(x1 - x0)
  const lenZ = Math.abs(z1 - z0)
  const run = Math.max(lenX, lenZ),
    count = Math.ceil(run / 0.14)
  for (let i = 0; i <= 8; i++) {
    const bar = i === 0 || i === 8 ? 0.054 : 0.013
    kit.steel.push([
      cx,
      yBase + 0.075 + ((h - 0.075) * i) / 8,
      cz,
      lenX || bar,
      bar,
      lenZ || bar,
      RAIL_YELLOW,
    ])
  }
  for (let i = 0; i <= count; i++) {
    const bar = i % 14 === 0 || i === count ? 0.057 : 0.014
    kit.steel.push([
      x0 + (lenX * i) / count,
      yBase + h / 2,
      z0 + (lenZ * i) / count,
      bar,
      h,
      bar,
      RAIL_YELLOW,
    ])
  }
}

/**
 * Builds the OPEN-AIR 1:1 BOX PLAZA (梦立方广场) shipping container street market &
 * Podocarpus Roundabout (罗汉松环路) matched to 梦立方广场-集装箱/, 罗汉松环路/, and sat03/ortho16:
 * - Discrete 1F container pods separated by a wide E-W open breezeway (z = -132.5..-124.5)
 *   and N-S inner market street (x = 220..228.5), open to the sky in the center!
 * - Elevated 2F sky-bridge walkways (red fascia + yellow mesh railings) linking the pods.
 */
function buildBoxPlazaAndRoundaboutKit(night: boolean) {
  const k = new Kit()
  // Use crisp architectural glass shader (not overexposed 128px ShopGlass cube-map that blows out to white/black!)

  // 1. Southeast 3-story vertical dark-brown container tower facing roundabout (expanded proud landmark)
  addCorrugatedBox(k, 236.8, 0.14, -116.5, 5.8, 11.4, 6.0, CONTAINER_DARK, '#352821', [], night, undefined, true)
  k.boxes.push([236.8, 10.2, -113.42, 4.0, 1.65, 0.12, '#cbb042'])
  k.boxes.push([236.8, 10.2, -113.38, 3.6, 1.35, 0.1, night ? '#ffe399' : '#2f4556'])
  k.boxes.push([239.75, 10.2, -116.5, 0.12, 1.65, 4.2, '#cbb042'])
  k.boxes.push([239.86, 10.2, -116.5, 0.1, 1.35, 3.8, night ? '#ffe399' : '#2f4556'])

  // 2. Ground-Floor Container Pods (true 10.4 m wide central E-W breezeway z = -133.15..-124.45 matching sitePlan & Real Photo!)
  // SE Pod (z = -124.45..-119.55): dark brown retail container (湘西姑娘泡菜 / 视康眼镜 / NO YEYE NO TEA 爷爷不泡茶)
  addCorrugatedBox(
    k,
    236.2,
    0.14,
    -122.0,
    7.8,
    3.8,
    4.9,
    CONTAINER_DARK,
    '#352821',
    ['east'],
    night,
    '#eceae2',
  )

  // NE Pod (z = -145.5..-133.15, pulled well clear of Red-Brick Arch Corridor at z = -151.6!)
  addCorrugatedBox(
    k,
    236.5,
    0.14,
    -135.2,
    7.6,
    3.8,
    4.1,
    CONTAINER_ORANGE,
    '#b85021',
    ['south'],
    night,
    '#e64d2e',
  )
  addCorrugatedBox(
    k,
    236.5,
    0.14,
    -139.4,
    7.6,
    3.8,
    4.1,
    CONTAINER_RED,
    '#8c1f19',
    ['east'],
    night,
    '#e83d2c',
  )
  addCorrugatedBox(
    k,
    236.5,
    0.14,
    -143.5,
    7.6,
    3.8,
    4.0,
    CONTAINER_DARK,
    '#352821',
    ['east', 'north'],
    night,
    '#e2dfd5',
  )

  // SW Pod (x = 209..219, z = -123..-114): facing x=204 walkway & Shuangzhi Ave (果叔 / 一只酸奶牛 / 巨美)
  addCorrugatedBox(
    k,
    214.0,
    shopDeck,
    -118.2,
    9.6,
    3.48,
    7.0,
    CONTAINER_DARK,
    '#352821',
    ['south', 'west', 'east'],
    night,
  )

  // NW Pod (x = 209..219, z = -145.5..-133.5): south face hosts "盒子超市", north edge cleanly stops at z = -145.5!
  addCorrugatedBox(
    k,
    214.0,
    shopDeck,
    -136.5,
    9.6,
    3.48,
    6.0,
    CONTAINER_CHARCOAL,
    '#25282c',
    ['west', 'east'],
    night,
  )
  addCorrugatedBox(
    k,
    214.0,
    shopDeck,
    -142.5,
    9.6,
    3.48,
    6.0,
    CONTAINER_DARK,
    '#352821',
    ['west', 'east'],
    night,
  )
  // Video B 00:25: 1F NW north service container annex enclosing the north doors & slab cleanly to z = -147.65!
  addCorrugatedBox(
    k,
    214.0,
    shopDeck,
    -146.55,
    9.6,
    3.48,
    2.2,
    CONTAINER_DARK,
    '#352821',
    [],
    night,
    undefined,
    true,
  )

  // 3. Complete Elevated 2F Continuous Gallery & Sky-Bridges (flush east edge x = 240.8 matching Real Photo — no dark deep cave!)
  // East 2F deck (x = 231.6..240.8, z = -145.5..-113.5, top y = 4.14 m)
  k.slab([236.2, -129.5, 9.2, 32.0], '#343a42', 4.04, 0.36)
  k.slab([236.2, -129.5, 9.0, 31.8], '#6e6860', 4.12, 0.1)
  for (const pz of [-120.0, -124.45, -133.15, -139.2, -145.0]) {
    k.boxes.push([240.58, 2.05, pz, 0.2, 3.85, 0.2, '#2d3238'])
  }
  // West 2F deck (x = 209.0..220.4, z = -145.5..-114.5, top y = 4.14 m) & South bridge
  k.slab([214.7, -130.0, 11.4, 31.0], '#5c534a', 4.12, 0.28)
  k.boxes.push([226.0, 3.98, -116.5, 6.6, 0.32, 13.6, FASCIA_RED, Math.PI / 2, 0])

  // Complete 2F Containers (NE 汀汀美业 + SE luckin coffee + NW studio + SW 2F corner studio, all inside z = -145.2!)
  addCorrugatedBox(k, 236.4, 4.14, -139.0, 7.2, 3.4, 12.2, CONTAINER_DARK, '#352821', ['east', 'west'], night, undefined, true)
  addCorrugatedBox(k, 234.4, 4.14, -122.0, 5.8, 3.35, 6.2, CONTAINER_WHITE, '#c7c4ba', ['south', 'east'], night, undefined, true)
  k.boxes.push([237.9, 6.3, -122.0, 5.4, 0.2, 1.4, '#2258a8', Math.PI / 2, 0.35])
  k.boxes.push([234.4, 6.3, -118.2, 4.8, 0.2, 1.4, '#2258a8', 0, 0.35])
  addCorrugatedBox(k, 214.4, 4.14, -138.8, 6.8, 3.35, 10.2, CONTAINER_DARK, '#352821', ['east', 'west'], night, undefined, true)
  // 2F SW corner container studio above "果叔 / 一只酸奶牛" completing the 2F skyline (Photo 2 & 3!)
  addCorrugatedBox(k, 213.6, 4.14, -118.8, 7.4, 3.15, 5.4, CONTAINER_CHARCOAL, '#25282c', ['east', 'south', 'west'], night, undefined, true)

  // Continuous bright yellow mesh terrace guardrails along ALL 2F perimeter & stairwell edges (z = -145.5..-113.3)
  addYellowTerraceRail(k, 240.75, -145.5, 240.75, -119.5, 4.14)
  addYellowTerraceRail(k, 219.2, -113.3, 232.8, -113.3, 4.14)
  addYellowTerraceRail(k, 209.0, -145.5, 240.75, -145.5, 4.14)
  addYellowTerraceRail(k, 209.0, -145.5, 209.0, -115.5, 4.14)
  addYellowTerraceRail(k, 231.6, -130.1, 231.6, -127.1, 4.14)
  for (const [a, b] of westPods) k.slab([214, (a + b) / 2, 9.6, b - a], '#79736a', shopDeck, shopDeck)
  for (const [z, color] of [
    [-144.4, '#352d29'],
    [-140.9, '#ac2928'],
    [-137.3, '#589136'],
    [-118, '#985736'],
  ] as const) {
    k.boxes.push([209, 3.27, z, 0.19, 0.56, 3.28, color])
    k.boxes.push([208.47, 3.62, z, 3.26, 0.073, 1.29, '#aea692', Math.PI / 2, -0.16])
    k.boxes.push([207.85, 3.42, z, 0.08, 0.22, 3.32, '#938c80'])
    for (const u of [-1.58, -0.54, 0.54, 1.58]) k.boxes.push([209, 1.79, z + u, 0.14, 2.34, 0.069, '#242628'])
    k.glass.push([209.06, 1.78, z, 0.065, 2.28, 3.16, '#294048'])
  }
  for (const x of [210.4, 214.1]) {
    k.boxes.push([x, 1.85, -147.73, 1.27, 2.46, 0.08, '#171b1d'])
    k.glass.push([x, 1.82, -147.79, 1.17, 2.33, 0.073, '#203336'])
    k.boxes.push([x + 0.44, 1.73, -147.85, 0.14, 0.04, 0.06, '#c4c5bb'])
  }
  for (let i = 0; i < 21; i++)
    k.boxes.push([209.01, 2.17, -147.41 + i * 0.078, 0.12, 1.32, 0.08, i % 2 ? '#afada5' : '#bbb9b1'])
  for (const z of [-144.4, -140.9, -137.3, -118]) {
    for (const dir of [-1, 1]) k.boxes.push([208.87, 1.64, z + dir * 0.65, 0.062, 0.47, 0.033, '#adb1b1'])
    k.boxes.push([208.88, 2.58, z, 0.06, 0.08, 3.26, '#25292a'])
  }
  for (let i = 0; i < 3; i++) {
    k.boxes.push([208.76, 1.04, -145.94 + i * 0.42, 0.51, 0.85, 0.395, '#c3c5bf'])
    k.boxes.push([208.49, 1.26, -145.94 + i * 0.42, 0.04, 0.086, 0.23, '#2b3337'])
  }

  // (Removed duplicate rail call — all 2F guardrails placed cleanly above!)

  // 4. East & North Granite Plaza Props (Video B 00:10–00:14: rounded-corner manicured lawn + organic dwarf-bamboo hedge)
  // Organic varied overlapping dwarf-bamboo tufts framing the rounded-corner east lawn (no rigid square soldier-balls!)
  const lawnCX = 244.8,
    lawnCZ = -160.2
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2
    const ca = Math.cos(a),
      sa = Math.sin(a)
    // Squircle perimeter matching the rounded-corner lawn geometry
    const kSq = Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4)
    const rad = Math.pow(kSq, -0.25)
    const rx = lawnCX + ca * rad * 4.85
    const rz = lawnCZ + sa * rad * 3.35
    const jitter = Math.sin(i * 11.7) * 0.14
    const szR = 0.72 + ((i * 7) % 5) * 0.08
    const szH = 0.44 + ((i * 5) % 4) * 0.07
    k.foliage.push([
      rx + jitter,
      0.52 + szH * 0.28,
      rz + Math.cos(i * 9.3) * 0.12,
      szR,
      szH,
      szR * 0.92,
      ['#3b5e2a', '#4b7134', '#355425', '#557b3b'][i % 4],
      a,
    ])
  }
  k.boxes.push([236.8, 10.2, -119.59, 4.0, 1.65, 0.144, '#dbb451'])
  k.boxes.push([236.8, 10.2, -119.67, 3.6, 1.35, 0.08, night ? '#ffebbd' : '#253948'])

  // Spherical stone bollards moved to smooth SphereGeometry in BoxPlazaCraft.tsx (replacing old foliage blobs)
  // Raised grey granite curb risers & bevelled coping along Box Plaza east & south road edges
  k.boxes.push([255.12, 0.175, -141.2, 0.24, 0.14, 55.4, '#8f9498'])
  k.boxes.push([255.12, 0.245, -141.2, 0.28, 0.03, 55.4, '#c4c7c4'])
  k.boxes.push([226.95, 0.175, -105.4, 39.4, 0.14, 0.24, '#8f9498'])
  k.boxes.push([226.95, 0.245, -105.4, 39.4, 0.03, 0.28, '#c4c7c4'])

  return k
}

export function BoxPlazaCompound({ night }: { night: boolean }) {
  const kit = useMemo(() => buildBoxPlazaAndRoundaboutKit(night), [night])

  return (
    <group>
      <SiteKit kit={kit} />
      <BoxPlazaCraft night={night} />
      <PodocarpusRoundabout night={night} />
      <MarketWalk />
      <CampusSign
        position={[208.88, 3.28, -144.4]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.31}
        color="#fff6da"
      >
        SF
      </CampusSign>
      {/* Contoured raised granite pedestrian plaza cleanly carved around roundabout arc (top y=0.23) */}
      <mesh geometry={boxPlazaGeo} receiveShadow>
        <CampusSurface id="precast_stone_paving" repeat={[1, 1]} color="#c7c5be" />
      </mesh>
      {/* Rounded-corner stone-curbed manicured lawn east of MarketWalk (Video B 00:10–00:14) */}
      <mesh geometry={eastLawnCurbGeo} receiveShadow>
        <meshStandardMaterial color="#b4b2a8" roughness={0.84} />
      </mesh>
      <mesh geometry={eastLawnTurfGeo} receiveShadow>
        <CampusSurface id="grass_ground" repeat={[0.5, 0.5]} color="#6f8b46" />
      </mesh>

      {/* Iconic vertical yellow "BOX PLAZA" letters cleanly beside the tower square windows (zero overlap!) */}
      <CampusSign
        position={[239.95, 6.2, -116.5]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.78}
        color="#f0c82c"
        maxWidth={0.9}
        lineHeight={1.02}
      >
        {'B\nO\nX\nP\nL\nA\nZ\nA'}
      </CampusSign>
      <CampusSign
        position={[237.8, 6.2, -113.38]}
        rotation={[0, 0, 0]}
        fontSize={0.78}
        color="#f0c82c"
        maxWidth={0.9}
        lineHeight={1.02}
      >
        {'B\nO\nX\nP\nL\nA\nZ\nA'}
      </CampusSign>

      {/* Giant yellow "BOX PLAZA" seated cleanly at 2F container roofline spanning the breezeway (Real Photo!) */}
      <CampusSign
        position={[239.1, 7.85, -128.8]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={1.64}
        color="#f2cc32"
      >
        BOX PLAZA
      </CampusSign>
    </group>
  )
}
