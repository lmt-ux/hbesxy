import { pavilionWalkCut } from '../../../config/northPavilionPlan'
import { southJunction, southTurn } from '../../../config/southTerrace'
import { SouthBank } from './SouthBank'
import { LakeBridgeCraft } from './LakeBridgeCraft'
import {
  linkSteps,
  gateSteps,
  gateTreads,
  decks,
  westTrail,
  eastTrail,
  island,
  northSteps,
  northLanding,
  onDeck,
  section,
} from '../../../config/lakePlan'
import { Waterfront } from './Waterfront'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { gardenPaths, gardenObjects } from '../../centralAxis/components/LibraryGarden'
import { clearance, strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import { LakeWater } from './LakeWater'
import { WaterReeds, type ReedCluster } from '../../../engine/schoolKit'
import { TreeStand, Plant } from '../../../engine/components/TreeStand'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lake } from '../../../config/sitePlan'
import { shore, shoreGrade, northShelf, linkHeight, bridgeHeight, landingY as northLandingY } from '../../../config/axisLevels'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
export const lakesideKit = new Kit()
const k = lakesideKit
const bankTrees: Plant[] = []
export const westBankObjects: [number, number][] = []
function verge(z: number, offset: number, margin: number) {
  for (let i = 0; i <= 60; i++) {
    const v = z + Math.ceil(i / 2) * 0.25 * (i % 2 ? -1 : 1)
    const pt: [number, number] = [westTrail(v) - offset, v]
    if (clearance(pt, gardenPaths) < margin) continue
    if ([...gardenObjects, ...westBankObjects].some(([x, y]) => Math.hypot(x - pt[0], y - v) < 1.65)) continue
    westBankObjects.push(pt)
    return pt
  }
  throw new Error('No planting position on the west bank at ' + z)
}
const ring = (points: typeof lake) => points.map(([x, z]) => new THREE.Vector2(x, -z))
export const contour = new THREE.Shape(ring(lake))
contour.holes.push(new THREE.Path(ring(island)))
for (const s of [-1, 1]) {
  for (const z of [-72, -58, -43, -31, -16, 13, 22, 32]) {
    if (s < 0 && (z > 0 || z === -72 || z === -58)) continue
    const u = s < 0 ? 293.35 : z < -25 ? 332.6 : eastTrail(z) + 2.45
    const [tx, tz] = s < 0 ? verge(z, 3.55, 1.1) : [u, z]
    const y = shoreGrade(tx, tz)
    bankTrees.push([tx, y, tz, s < 0 && z === -43 ? 4.65 : 6.20 + 1.09 * Math.cos(u + z), s < 0 && z === -43 ? 3.65 : 4.95 + 0.75 * Math.sin(z * .54), z])
    // The lights stand on the verge, away from the trunks and walking line.
    const [a, b] = s < 0 ? verge(z + 2.4, 1.73, 0.6) : [eastTrail(z + 2.4) + 1.55, z + 2.4],
      h = shoreGrade(a, b)
    if(s>0 && z===-72)continue // north pavilion garden supplies the correctly placed lamps
    k.boxes.push(
      [a, h + 1.56, b, 0.078, 3.12, 0.078, '#33393a'],
      [a, h + 3.22, b, 0.27, 0.39, 0.27, '#f8e9c9'],
    )
    k.slab([a, b, 0.44, 0.44], '#34393e', h + 3.47, 0.085)
    if ((s < 0 || z > 0) && clearance([tx - 0.44, tz + 1.7], gardenPaths) > 0.91)
      k.foliage.push([
        tx - 0.44,
        shoreGrade(tx - 0.44, tz + 1.7) + 0.39,
        tz + 1.7,
        1.08,
        0.67,
        1.07,
        '#627b3b',
      ])
  }
}
bankTrees.push([299.16, shoreGrade(299.16,22.65), 22.65, 6.84, 4.56, 230])
const shoreTrees: Plant[] = [
  [299, -45],
  [294.15, -11],
  [322, -42],
  [326.8, 37.5],
].map(([x, z]) => [x, shoreGrade(x, z), z, x === 299 && z === -45 ? 3.55 : 6.2, x === 299 && z === -45 ? 2.65 : 5.7, z])
const { bridgeStart: a, bridgeEnd: b, bridgeHalf: half } = shore

function buildZhiyinBridge() {
  const segs = 48
  const midX = (a + b) / 2
  const spanHalf = (b - a) / 2

  // 1. Continuous smooth arch deck & soffit
  const deckShape = new THREE.Shape()
  for (let i = 0; i <= segs; i++) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x)
    if (i === 0) deckShape.moveTo(x, y)
    else deckShape.lineTo(x, y)
  }
  for (let i = segs; i >= 0; i--) {
    const x = a + ((b - a) * i) / segs
    const u = (x - midX) / spanHalf
    const soffitY = bridgeHeight(x) - (0.36 + 0.56 * u * u)
    deckShape.lineTo(x, soffitY)
  }
  deckShape.closePath()
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: half * 2,
    bevelEnabled: false,
  }).translate(0, 0, -half)

  // 2. Smooth monolithic arched side parapets (zero stepped pillar stubs)
  const wallShape = new THREE.Shape()
  for (let i = 0; i <= segs; i++) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x) + 0.88
    if (i === 0) wallShape.moveTo(x, y)
    else wallShape.lineTo(x, y)
  }
  for (let i = segs; i >= 0; i--) {
    const x = a + ((b - a) * i) / segs
    const u = (x - midX) / spanHalf
    const skirtY = bridgeHeight(x) - (0.28 + 0.34 * u * u)
    wallShape.lineTo(x, skirtY)
  }
  wallShape.closePath()
  const sideThick = 0.34
  const wallLeft = new THREE.ExtrudeGeometry(wallShape, { depth: sideThick, bevelEnabled: false }).translate(
    0,
    0,
    -half - sideThick * 0.15,
  )

  const wallRight = new THREE.ExtrudeGeometry(wallShape, { depth: sideThick, bevelEnabled: false }).translate(
    0,
    0,
    half - sideThick * 0.85,
  )

  // 3. Crisp continuous pale granite coping rails on top of both parapets
  const capShape = new THREE.Shape()
  for (let i = 0; i <= segs; i++) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x) + 0.96
    if (i === 0) capShape.moveTo(x, y)
    else capShape.lineTo(x, y)
  }
  for (let i = segs; i >= 0; i--) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x) + 0.87
    capShape.lineTo(x, y)
  }
  capShape.closePath()
  const capW = 0.42
  const capLeft = new THREE.ExtrudeGeometry(capShape, { depth: capW, bevelEnabled: false }).translate(
    0,
    0,
    -half - capW * 0.25,
  )

  const capRight = new THREE.ExtrudeGeometry(capShape, { depth: capW, bevelEnabled: false }).translate(
    0,
    0,
    half - capW * 0.75,
  )

  // 4. Subtle slightly-crowned central stone paver ribbon across the deck
  const walkShape = new THREE.Shape()
  for (let i = 0; i <= segs; i++) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x) + 0.02
    if (i === 0) walkShape.moveTo(x, y)
    else walkShape.lineTo(x, y)
  }
  for (let i = segs; i >= 0; i--) {
    const x = a + ((b - a) * i) / segs
    const y = bridgeHeight(x) - 0.01
    walkShape.lineTo(x, y)
  }
  walkShape.closePath()
  const walkGeo = new THREE.ExtrudeGeometry(walkShape, { depth: 2.54, bevelEnabled: false }).translate(
    0,
    0,
    -1.27,
  )

  return {
    deckGeo,
    wallGeo: mergeGeometries([wallLeft, wallRight]),
    capGeo: mergeGeometries([capLeft, capRight]),
    walkGeo,
  }
}

const bridgeMesh = buildZhiyinBridge()
const walkUv = bridgeMesh.walkGeo.attributes.uv,
  walkPos = bridgeMesh.walkGeo.attributes.position
for (let i = 0; i < walkPos.count; i++) walkUv.setXY(i, walkPos.getX(i), -walkPos.getZ(i))

// Sculpted central granite steps climbing each approach to the arched crown, flanked by
// smooth sloped ramps & recessed circular deck lights (Photo 26 — no metal pipe rails on top).
const bridgeSteps = 6
for (const side of [-1, 1]) {
  for (let i = 0; i < bridgeSteps; i++) {
    const t0 = 0.04 + (i / bridgeSteps) * 0.34
    const t1 = 0.04 + ((i + 1) / bridgeSteps) * 0.34
    const x0 = side < 0 ? a + (b - a) * t0 : b - (b - a) * t0
    const x1 = side < 0 ? a + (b - a) * t1 : b - (b - a) * t1
    const mx = (x0 + x1) / 2
    const run = Math.abs(x1 - x0)
    const topY = bridgeHeight(x1) + 0.03
    k.pave([mx, 0, run + 0.04, 2.52], i % 2 ? '#cbc9c0' : '#bfbdb4', topY, 0.22)
    // Recessed circular warm deck light housing along both step edges (illuminated in LakeBridgeCraft)
    for (const sign of [-1, 1]) {
      k.disk(mx, 1.18 * sign, 0.082, topY + 0.012, '#62676d')
    }
  }
}
for (const sign of [-1, 1]) {
  for (let x = a + 8.6; x <= b - 8.6; x += 2.2) {
    k.disk(x, 1.18 * sign, 0.082, bridgeHeight(x) + 0.036, '#62676d')
  }
}
// Flush bridgehead. The bench sits outside the through route.
k.pave([a - 0.55, -4.0, 2.2, 1.5], '#ceccc3', shore.level + 0.22, 0.26)
k.boxes.push(
  [a - 0.55, shore.level + 0.62, -3.95, 1.72, 0.06, 0.52, '#222629'],
  [a - 0.55, shore.level + 0.92, -4.19, 1.72, 0.52, 0.06, '#1f2326'],
  [a - 1.32, shore.level + 0.56, -3.95, 0.06, 0.66, 0.52, '#1d2022'],
  [a + 0.22, shore.level + 0.56, -3.95, 0.06, 0.66, 0.52, '#1d2022'],
)
// Water-edge handrail and platform on the western bank, clear of the bridge axis.

k.pave([300.72, -30, 0.16, 14], '#868175', shore.level + 0.26, 0.55)
k.path(
  [
    [286, 0],
    [a, 0],
  ],
  9,
  '#d7d1c5',
  0.15,
)
// Landing extends to the toe of the flight. Benches face inwards along the edges.

const landingY = bridgeHeight(b)
k.pave([(b + shore.east) / 2, 0, shore.east - b, 20], '#d1cfc5', landingY, 0.35)
for (const x of [b + 0.35, shore.east - 2.1]) k.slab([x, 0, 0.14, 20], '#989790', landingY + 0.006, 0.025)
for (const s of [-1, 1]) {
  bankTrees.push([323.4, shoreGrade(323.4, s * 12.2), s * 12.2, 6.5, 4.3, s * 12.2])
}
// Expose the full trail width to the junction builder, including the two stone borders.
const paths: { geometry: THREE.BufferGeometry; kind: 'curb' | 'gravel' | 'pave' }[] = []
const westEdge = (offset: number) =>
  Array.from({ length: 169 }, (_, i): [number, number] => [westTrail(i / 4) + offset, i / 4])
const southEntry = clip(
  'difference',
  [
    [
      [286.34, 35.52],
      [297, 35.52],
      [297, 40.48],
      [286.34, 40.48],
    ],
  ],
  strip(westEdge(-0.78), westEdge(1.06)),
)
paths.push({ geometry: surface(southEntry, (x, z) => shoreGrade(x, z) + 0.114, 0.48), kind: 'pave' })
const lookoutEdge = Array.from({ length: 57 }, (_, i): [number, number] => [
  westTrail(-37 + i / 4) + 0.78,
  -37 + i / 4,
])
const lookout = strip(
  lookoutEdge,
  lookoutEdge.map(([, z]) => [300.8, z]),
)
paths.push({
  geometry: surface(
    [lookout],
    (x, z) => shore.level + 0.114 + 0.146 * Math.min(1, Math.max(0, x - westTrail(z) - 0.78)),
    0.48,
  ),
  kind: 'pave',
})
const eastLink = strip(
  [
    [324, -50.725],
    [329.15, -50.725],
  ],
  [
    [324, -48.075],
    [329.15, -48.075],
  ],
)
for (const trail of [westTrail, eastTrail]) {
  const gap = trail === westTrail ? 4.5 : 10
  const northStart = trail === westTrail ? -90.8 : decks[0].to
  for (const [from, to] of [
    [northStart, -gap],
    [gap, trail === eastTrail ? southJunction.bend : southJunction.center - southJunction.half],
  ]) {
    const edge = (off: number) => {
      const count = Math.round((to - from) * 4)
      const points = Array.from({ length: count + 1 }, (_, i): [number, number] => {
        const z = from + (to - from) * i / count
        return [trail === eastTrail ? eastTrail(z, off) : trail(z) + off, z]
      })
      if (trail === eastTrail && from > 0) {
        for (let i = 1; i <= 48; i++) points.push(southTurn(i / 48, off))
      }
      return points
    }
    if (trail === eastTrail && from < 0) {
      const link = clip('difference', eastLink, strip(edge(-1.06), edge(0.78)))
      paths.push({ geometry: surface(link, (x, z) => shoreGrade(x, z) + 0.114, 0.5), kind: 'pave' })
    }
    for (const [start, end] of [
      [-1.06, -0.78],
      [-0.78, 0.78],
      [0.78, 1.06],
    ]) {
      const band = strip(edge(start), edge(end))
      const plan =
        trail === westTrail && start === -1.06
          ? clip('difference', band, gardenPaths, southEntry)
          : trail === eastTrail && start === 0.78
            ? clip('difference', band, eastLink)
            : trail === westTrail && start === 0.78
              ? clip('difference', band, lookout)
              : [band]
      const geometry = surface(plan, (x, z) => shoreGrade(x, z) + 0.114, 0.72)
      if (trail === westTrail && from < 0) {
        const pos = geometry.attributes.position
        const rgb = new Float32Array(pos.count * 3)
        for (let j = 0; j < pos.count; j++) {
          const z = pos.getZ(j)
          // Match the reference: quiet grey asphalt and a soft low granite edge.
          const w = THREE.MathUtils.smoothstep(z, -63.5, -58) * (1 - THREE.MathUtils.smoothstep(z, -37, -32))
          const t = start === -0.78 ? 0.065 : 0.18
          rgb[j*3] = 1 - w * t * 1.12
          rgb[j*3+1] = 1 - w * t
          rgb[j*3+2] = 1 - w * t * 0.88
        }
        geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3))
      }
      paths.push({ geometry, kind: start === -0.78 ? 'gravel' : 'curb' })
    }
  }
}
for (const [x, z, w, d] of [
  [330.25, (-51.525 + gateSteps.center - gateSteps.half) / 2, 2.5,
    gateSteps.center - gateSteps.half + 51.525],
  [(southJunction.left + southJunction.right) / 2, southJunction.center,
    southJunction.right - southJunction.left, 2 * southJunction.half],
]) {
  const shape = strip(
    [
      [x - w / 2, z - d / 2],
      [x + w / 2, z - d / 2],
    ],
    [
      [x - w / 2, z + d / 2],
      [x + w / 2, z + d / 2],
    ],
  )
  paths.push({ geometry: surface([shape], (x, z) => shoreGrade(x, z) + 0.114, 0.75), kind: 'pave' })
}
// Authentic Ruqin Lake North Shore (Video 3 00:02–00:16.5 & 03_satellite_library_ruqin_lake_roundabout.jpg):
// - Clean Shuangzhi Ave south sidewalk (z = -95.2..-90.8) with granite tree pits & hydrant
// - Smooth upper lakeside promenade extending seamlessly around the North & East corner toward the dark walnut pavilion
// - 45°-mitered L-shaped granite waterfront steps wrapping 90° around the North & East edges of the north water basin
//   with high-contrast dark shadow risers, ZERO boxy protruding cheek walls, and overhanging waterside viewing ledge.
const { from, to, center, count, half: width, rise, approach, flat, eastStart, eastEnd, eastSouth } = northSteps
const { west, edge, inner, outer, end } = northLanding
const granite = '#bcbdb7'
const sidewalkSouth = -90.8
// 1) Full-width Shuangzhi Ave south sidewalk (z = -95.2 .. -90.8)
{
  const sw = strip(
    [
      [286, approach],
      [338, approach],
    ],
    [
      [286, sidewalkSouth],
      [338, sidewalkSouth],
    ],
  )
  paths.push({ geometry: surface([sw], (x, z) => shoreGrade(x, z) + 0.13, 0.7), kind: 'pave' })
}
// 2) The apron slopes down from the sidewalk and returns alongside the east tiers.
//    and connecting flush onto westTrail (west) and the dark walnut pavilion terrace (east)
for (const [a, b] of [
  [sidewalkSouth, flat],
  [flat, from],
]) {
  const apron = strip(
    [
      [center - width - 2.4, a],
      [eastEnd + 5.2, a],
    ],
    [
      [center - width - 2.4, b],
      [eastEnd + 5.2, b],
    ],
  )
  paths.push({ geometry: surface(clip('difference',apron,pavilionWalkCut), (x, z) => shoreGrade(x, z) + 0.13, 0.65), kind: 'pave' })
}
// East upper promenade terrace flanking the east arm of the L-steps (leading up to walnut pavilion & eastTrail)
{
  const eastTerrace = strip(
    [
      [eastEnd, from],
      [eastEnd + 5.2, from],
    ],
    [
      [eastEnd, eastSouth],
      [eastEnd + 5.2, eastSouth],
    ],
  )
  // The lawn beside the original stone return is visible in the satellite
  // and the pavilion pan: leave the existing L-treads and narrow grass/stone
  // strip intact, but remove this old broad duplicate tiled rectangle.
  const grass: [number,number][][]=[[[329.0,-79.35],[333.91,-79.35],[333.91,-71.2],[329.0,-71.2]]]
  paths.push({ geometry: surface(clip('difference',eastTerrace,pavilionWalkCut,grass), (x, z) => shoreGrade(x, z) + 0.13, 0.65), kind: 'pave' })
}

// 3) 45°-Mitered L-Shaped Waterfront Granite Steps (North arm + 90° East return arm, ZERO boxy cheek walls!)
const run = (to - from) / count
const eastRun = (eastEnd - eastStart) / count
const shelf = northShelf
const westEdgeX = center - width
for (let i = 0; i < count; i++) {
  const top = shelf - rise * i
  const z0 = from + i * run
  const z1 = from + (i + 1) * run
  const zMid = (z0 + z1) / 2
  const eastOuterX = eastStart + (count - i) * eastRun
  const eastInnerX = eastStart + (count - 1 - i) * eastRun
  const eastMidX = (eastInnerX + eastOuterX) / 2

  // North arm tread (extends right into the 45° miter corner at eastOuterX)
  const aisleEnd = westEdgeX + northSteps.aisle
  const northSpanX = eastOuterX - aisleEnd
  const northMidX = (aisleEnd + eastOuterX) / 2
  for (const sub of [0, 1]) {
    k.pave([westEdgeX + northSteps.aisle / 2, z0 + (sub + 0.5) * run / 2, northSteps.aisle, run / 2],
      '#bcbdb7', top - sub * rise / 2, rise + 0.1)
  }
  k.pave([northMidX, zMid, northSpanX, run], '#c7c8c4', top, rise + 0.22)
  // Stop the facing at the inside corner, clear of the returning tread.
  k.boxes.push([northMidX - eastRun / 2, top - rise * 0.54, z1 + 0.002, northSpanX - eastRun, rise * 0.88, 0.036, '#969998'])
  k.slab([northMidX - eastRun / 2, z1 - 0.008, northSpanX - eastRun, 0.045], '#e2e4de', top + 0.004, 0.024)

  // East return arm meets the end of the corresponding north tier.
  const eastSpanZ = eastSouth - z1
  if (eastSpanZ > 0.05) {
    const eastMidZ = (z1 + eastSouth) / 2
    k.pave([eastMidX, eastMidZ, eastRun, eastSpanZ], '#c8c9c5', top, rise + 0.22)
    k.boxes.push([eastInnerX - 0.002, top - rise * 0.54, eastMidZ, 0.036, rise * 0.88, eastSpanZ, '#969998'])
    k.slab([eastInnerX + 0.008, eastMidZ, 0.045, eastSpanZ], '#e2e4de', top + 0.004, 0.024)
  }
}

// 4) L-shaped overhanging granite waterside viewing ledge wrapping the North & East edges of the north basin
k.pave([(west + outer) / 2, (to + edge) / 2, outer - west, edge - to], '#c7c8c4', northLandingY, 0.34)
k.pave([(inner + outer) / 2, (edge + end) / 2, outer - inner, end - edge], granite, northLandingY, 0.34)
// Overhanging waterside coping & crisp dark shadow fascia directly above water (Video 3 00:14.5–00:16.0)
k.slab([(west + inner) / 2, edge + 0.04, inner - west + 0.1, 0.2], '#d4d5cf', northLandingY + 0.012, 0.07)
k.boxes.push([(west + inner) / 2, northLandingY - 0.14, edge - 0.03, inner - west, 0.24, 0.12, '#3a3e42'])
k.slab([inner - 0.04, (edge + end) / 2, 0.2, end - edge + 0.1], '#d4d5cf', northLandingY + 0.012, 0.07)
k.boxes.push([inner + 0.03, northLandingY - 0.14, (edge + end) / 2, 0.12, 0.24, end - edge, '#3a3e42'])
// Sleek low bevelled granite edge trim along west side of the north steps (tucks cleanly into west grass slope, no sheer wall!)
for (let i = 0; i < count; i++) {
  const top = shelf - rise * i
  const zMid = from + (i + 0.5) * run
  k.boxes.push([westEdgeX - 0.12, top - 0.35, zMid, 0.26, 0.72, run + 0.03, '#8b8e90'])
}
// Classical black lakeside lamp post on the west waterfront landing edge (Real Photo 3 left)
const lampX = 299.4
k.cylinders.push([lampX, northLandingY + 1.38, -73.4, 0.082, 2.76, 0.082, '#282a28'])
k.cylinders.push([lampX, northLandingY + 2.95, -73.4, 0.32, 0.38, 0.32, '#f4de9a'])
for (const h of [2.75, 3.15]) k.cylinders.push([lampX, northLandingY + h, -73.4, 0.41, 0.062, 0.41, '#2a2a28'])
for (const z of [-83.1, -80.6, -78.1]) {
  westBankObjects.push([294, z])
  const y = shoreGrade(294, z)
  k.boxes.push([294, y + 1.95, z, 0.16, 1.6, 2.42, '#383f46'])
  k.boxes.push([294.09, y + 1.95, z, 0.045, 1.42, 2.24, '#606668'])
  for (const dz of [-1, 1]) k.boxes.push([294, y + 0.3, z + dz, 0.17, 1.96, 0.17, '#69564a'])
}
bankTrees.push([299.3, shoreGrade(299.3, -71.55), -71.55, 4.28, 3.4, 2.5])
k.cylinders.push([299.3, shoreGrade(299.3, -71.55) + 0.51, -71.55, 0.23, 1.26, 0.23, '#ede9dc'])
westBankObjects.push([293.2, -77.8])
k.stones.push([293.2, shoreGrade(293.2, -77.8) + 0.32, -77.8, 2.45, 1.18, 1.24, '#706759', 0.36, 0.13])

// Side stairs from the dorm link down to the north lake walk.
const linkRun = (linkSteps.to - linkSteps.from) / linkSteps.count
for (let i = 0; i < linkSteps.count; i++) {
  const x = linkSteps.from + (i + 0.5) * linkRun
  const top = linkHeight(i + 1)
  k.pave([x, linkSteps.center, linkRun, linkSteps.half * 2], '#bebfb9', top, 0.34)
  k.slab([x - linkRun / 2 + 0.025, linkSteps.center, 0.05, linkSteps.half * 2], '#dadad3', top + 0.003, 0.025)
}

// NorthPavilionStructure now builds the continuous dry-side sloped path.
const foot = eastTrail(gateSteps.center, 0.72)
k.pave([(foot + gateSteps.from) / 2, gateSteps.center, gateSteps.from - foot, gateSteps.half * 2],
  '#707376', northLandingY, 0.28)
for (const [i, tread] of gateTreads.entries()) {
  const { start, end, step } = tread
  k.pave([(start + end) / 2, gateSteps.center, end - start, gateSteps.half * 2],
    i === gateSteps.perFlight ? '#707376' : '#737679', linkHeight(step), 0.38)
  // Light flamed granite inserts leave a dark margin on the stone base.
  for (const side of [-1, 1])
    k.slab([(start + end) / 2, gateSteps.center + side * 0.85, end - start - 0.012, 1.69],
      '#bcbdb8', linkHeight(step) + 0.004, 0.026)
  if (i !== gateSteps.perFlight) {
    k.slab([start + 0.024, gateSteps.center, 0.046, gateSteps.half * 2],
      '#d1d2cf', linkHeight(step) + 0.007, 0.026)
  }
}

// South Shuangzhi Ave curb plane trees in neat square granite tree pits + red fire hydrant (Real Photo 2 foreground!)
for (const x of [291, 300, 319, 328]) {
  const ty = shoreGrade(x, -92.6) + 0.13
  k.slab([x, -92.6, 2.15, 2.15], '#bcbdb8', ty + 0.08, 0.16)
  k.slab([x, -92.6, 1.75, 1.75], '#4d5c35', ty + 0.09, 0.08)
  k.tree(x, -92.6, 1.83, true)
}
// Red fire hydrant along the south curb (Real Photo 2 far left)
{
  const hy = shoreGrade(322.2, -94.2) + 0.13
  k.cylinders.push([322.2, hy + 0.38, -94.2, 0.12, 0.76, 0.12, '#a8342a'])
  k.cylinders.push([322.2, hy + 0.78, -94.2, 0.15, 0.1, 0.15, '#bf3b30'])
}
// Old boxy 4-stick timber pavilion at [336.4, -90.25] replaced by refined twin-pier walnut pavilion in LakeBridgeCraft.tsx
// 如琴湖岸边的芦苇 / 鸢尾叶丛：沿东西两岸随机簇生，避让知音桥和亲水栈道
const reedClusters: ReedCluster[] = []
for (const side of [1, 2] as const) {
  for (let i = 0; i < 338; i++) {
    const z = -71 + i * 0.312
    const density = Math.sin(z * 0.46 + side * 5) + 0.58 * Math.cos(z * 0.88)
    if(side===2 && z>=-66 && z<=-58)continue // open pebble margin at the northern curve
    if (z > -51 && z < -9 && !(side === 1 && z < -44 && density > 1.32)) continue
    if (density < 0.42 || Math.abs(z) < 6 || (side === 1 && z >= -38 && z <= -22)) continue
    const x = section(z, side) + (side === 1 ? 1 : -1) * (0.32 + 0.26 * density)
    if (onDeck(x, z) || onDeck(x + 0.7, z) || onDeck(x - 0.7, z)) continue
    reedClusters.push({ x, z, y: shore.water - 0.075, scale: 0.54 + 0.32 * density, seed: z * 3.7 })
  }
}
export function Lakeside() {
  return (
    <>
      <SiteKit kit={k} />
      <LakeBridgeCraft />
      <WaterReeds clusters={reedClusters} />
      <SouthBank />
      <mesh geometry={bridgeMesh.deckGeo} castShadow receiveShadow>
        <CampusSurface id="concrete_pavement" color="#b2afa3" repeat={[0.55, 0.55]} />
      </mesh>
      <mesh geometry={bridgeMesh.walkGeo} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#d8d7cd" repeat={[0.55, 0.55]} />
      </mesh>
      <mesh geometry={bridgeMesh.wallGeo} castShadow receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#bbb9ad" repeat={[0.31, 0.31]} />
      </mesh>
      <mesh geometry={bridgeMesh.capGeo} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#dbd8cd" repeat={[0.5, 0.5]} />
      </mesh>
      {paths.map(({ geometry, kind }, i) => (
        <mesh key={i} geometry={geometry} receiveShadow>
          <CampusSurface
            double
            id={kind === 'gravel' ? 'asphalt_02' : 'precast_stone_paving'}
            color={kind === 'gravel' ? '#747f84' : kind === 'curb' ? '#b7b6ac' : '#d4d1c6'}
            repeat={[0.46, 0.46]}
          />
        </mesh>
      ))}
      <Waterfront />
      <LakeWater shape={contour} />
      {Array.from({length: 6}, (_, i) => {
        const z = -36.9 + i * 2.31
        return <group key={z} position={[300.68, shore.level + 0.26, z]}>
          <mesh position={[0, 0.18, 0]} castShadow><cylinderGeometry args={[0.074, 0.082, 0.36, 9]} /><meshStandardMaterial color="#735640" /></mesh>
          <mesh position={[0, 0.31, 1.13]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.063, 0.075, 2.28, 10]} /><meshStandardMaterial color="#87694e" /></mesh>
        </group>
      })}
      <mesh position={[300.68, shore.level + 0.44, -23.04]} castShadow><cylinderGeometry args={[0.074, 0.082, 0.36, 9]} /><meshStandardMaterial color="#735640" /></mesh>
      <TreeStand plants={shoreTrees} species="Lakeside" />
      <TreeStand plants={bankTrees} limewash />
    </>
  )
}
