import { addSouthShops, ShopLawn } from './ShopLawn'
import { bayLevel } from '../apartmentBay'
import { addRubbleWall } from './rubble'
import type { XYZ } from '../../../config/planScale'
import { TrackApartmentRoad } from './TrackApartmentRoad'
import { avenueBikes, avenueHydrant, avenueLamps, corridorEdges, courtBank, courtBedY, northWallZ, westLawnY } from '../../../config/northCurve'
import { CorridorConcrete } from './ChongdeCorridor'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { dormBranch,dormBranchY,dormEastWalkY,dormJunctionPoints } from '../../../config/eastDormPlan'
import type { Point } from '../../../config/sitePlan'
import { strip,surface } from '../../../service/landscapeGeometry'
import { DormCourtLandscape } from './DormCourtLandscape'
import { ApartmentRetainingFace } from './ApartmentRetainingFace'
import {
  levels,
  footway,
  outdoor,
  residenceGrade as height,
  residenceStairs,
  stairRatio,
  terraceZ,
} from '../../../config/residenceGrade'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { CampusSign } from '../../../engine/components/CampusSign'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

const parking = new Parking(),
  k = parking.pieces,
  streets = new Streetscape(k)
export const residenceKit = k
const silver = '#a9adae',
  cap = '#b2afa5',
  pavement = '#bdbdb5',
  rails = '#858a88',
  concreteDeck = '#b7b9b4',
  darkSteel = '#343a40'
const deck = levels.upper + footway
const trees: Plant[] = [],
  cars: Vehicle[] = []

// Open-air stairs with clean sloped stringer underbody (no tall tunnel bunker walls).
for (const stair of residenceStairs) {
  const { x, z, run, steps, landing, width, from, to } = stair,
    east = stair.axis === 'east'
  const at = (u: number, v: number, h: number): XYZ => (east ? [x + u, h, z + v] : [x + v, h, z - u])
  const level = (u: number) => from + (to - from) * stairRatio(stair, u)
  for (const [begin, len, count] of [
    [0, run, steps],
    [run, landing, 1],
    [run + landing, run, steps],
  ]) {
    if (!len) continue
    for (let i = 0; i < count; i++) {
      const pitch = len / count,
        u = begin + i * pitch,
        top = level(u + pitch)
      const [px, , pz] = at(u + pitch / 2, 0, 0),
        [tx, , tz] = at(u + 0.021, 0, 0)
      k.pave(
        [px, pz, east ? pitch : width, east ? width : pitch],
        east ? (i % 2 ? '#b8bab6' : '#aeafab') : count === 1 ? '#b2b4b0' : '#c6c4be',
        top,
        east ? top : Math.max(0.32, count === 1 ? 0.42 : 0.34),
      )
      // Solid concrete riser apron below each step on the corner stair so it reads cleanly open underneath
      if (!east) {
        const dropH = Math.max(0.24, top - 0.12)
        k.boxes.push([px, top - dropH / 2 - 0.06, pz, width, Math.min(0.46, dropH), pitch + 0.06, '#7c7d78'])
      }
      k.slab(
        [tx, tz, east ? 0.042 : width, east ? width : 0.04],
        east ? '#6c7072' : '#81817e',
        top + 0.005,
        0.032,
      )
    }
    if (east) continue
    // Flush sloped concrete side stringers supporting the handrails
    for (const dir of [-1, 1]) {
      const v = dir * (width / 2 - 0.08)
      const vString = dir * (width / 2 + 0.09)
      const yA = level(begin),
        yB = level(begin + len)
      streets.stem(
        at(begin, vString, yA - 0.14),
        at(begin + len, vString, yB - 0.14),
        0.16,
        0.16,
        '#8d8d87',
        4,
      )
      for (const h of [0.22, 0.92, 1.07])
        streets.stem(at(begin, v, yA + h), at(begin + len, v, yB + h), 0.034, 0.034, silver)
      const bars = Math.ceil(len / 0.16)
      for (let j = 0; j <= bars; j++) {
        const u = begin + (j * len) / bars
        const r = j % 6 === 0 ? 0.028 : 0.014
        streets.stem(at(u, v, level(u) - 0.015), at(u, v, level(u) + 1.07), r, r, rails, 5)
      }
    }
  }
  if (east) continue
  // Slim stepped concrete curb along the east side + lush climbing ivy vines strictly outside the handrail (reference image)
  const length = run * 2 + landing
  const [eastPx] = at(length / 2, width / 2 + 0.28, 0)
  for (let i = 0; i < 12; i++) {
    const u = ((i + 0.5) / 12) * length
    const curbTop = Math.max(0.32, level(u) + 0.22)
    k.boxes.push([eastPx, curbTop / 2, z - u, 0.28, curbTop, length / 12 + 0.04, '#686359'])
  }
  for (let j = 0; j < 44; j++) {
    const u = 0.35 + (j / 44) * (length - 0.5)
    const yBase = level(u)
    const tint = ['#3a582e', '#4b6c34', '#2f4924', '#56753b'][j % 4]
    k.foliage.push([
      eastPx + 0.26 + (j % 2) * 0.09,
      yBase + 0.36 + (j % 4) * 0.14,
      z - u,
      0.19,
      0.18,
      0.24,
      tint,
    ])
    if (j % 2 === 0)
      k.foliage.push([eastPx + 0.34, yBase + 0.18 + (j % 3) * 0.12, z - u - 0.08, 0.16, 0.2, 0.19, '#38542a'])
  }
  // Support columns under the upper landing so the open stair rests realistically
  for (const sx of [-1, 1]) {
    const [cx, , cz] = at(length - 0.25, sx * (width / 2 - 0.15), 0)
    k.boxes.push([cx, deck / 2, cz, 0.28, deck, 0.28, '#7a7b76'])
  }
}

// Top-deck wrap-around stainless-steel safety railing at the corner stair opening (reference image)
for (const [a, b] of [
  [
    [436.26, -109.25],
    [434.15, -109.25],
  ],
  [
    [436.26, -109.25],
    [436.26, -112.15],
  ],
] as [number[], number[]][]) {
  for (const h of [0.22, 0.92, 1.07])
    streets.stem([a[0], deck + h, a[1]], [b[0], deck + h, b[1]], 0.032, 0.032, silver)
  const segLen = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.ceil(segLen / 0.18)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const px = a[0] + (b[0] - a[0]) * t
    const pz = a[1] + (b[1] - a[1]) * t
    streets.stem(
      [px, deck, pz],
      [px, deck + 1.07, pz],
      i % 5 === 0 ? 0.026 : 0.013,
      i % 5 === 0 ? 0.026 : 0.013,
      rails,
      5,
    )
  }
}

// Recessed stair landing beside 福鼎肉片. Keep the forecourt open all
// the way across to the bottom flight, including the line of sight above it.
k.pave([435.005, -101.795, 2.51, 6.19], '#a4a6a2', footway, 0.14)
k.boxes.push([433.9, deck / 2, -104.42, .3, deck, .56, '#c7c7bf'])
k.boxes.push([435.12, 1.3, -104.77, 2.14, 2.6, .28, '#858889'])
k.slab([435.13, -103.94, 2.16, 1.54], '#868886', footway+levels.upper/2, .26)
for (const h of [2.58, 3.36, 3.48])
  streets.stem([434.05,h,-103.23], [436.19,h,-103.23], .03,.03,silver)
for (let i=0; i<=14; i++) {
  const x=434.05+i*2.14/14
  streets.stem([x,2.38,-103.23], [x,3.48,-103.23], .017,.017,rails)
}
parking.scooter(434.63, footway, -102.1, Math.PI*.47, 2)
// Stair foot apron & upper approach landing (stops flush at z=-121 to avoid overlapping the brushed-concrete parking deck)
k.pave([438, -94.65, 3.62, 8], pavement, 0.12, 0.13)
k.pave([438, -115.12, 3.62, 11.74], pavement, deck, 0.14)

addSouthShops(parking, streets)

// Irregular rubble-stone retaining wall (毛石挡土墙) with drainage pipe & weeping crest vines (reference image / 144605)
function rubbleWall(
  x: number,
  z: number,
  length: number,
  top: number,
  alongZ = false,
  drainPipe = false,
  exposed = false,
) {
  const w = alongZ ? 0.38 : length,
    d = alongZ ? length : 0.38
  k.slab([x, z, w, d], '#3d3932', top, top + 0.12)
  k.slab([x, z, w + 0.14, d + 0.14], cap, top + 0.075, 0.115)
  const tones = ['#5c5246', '#6d6255', '#4c473d', '#58534c', '#746c60', '#484239']
  const rows = Math.max(2, Math.round(top / 0.36)),
    n = Math.ceil(length / 0.62)
  if (!exposed)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const jitter = ((i * 37 + j * 19) % 11) * 0.015 - 0.075
        const u = ((j + 0.5 + (i % 2) * 0.28) / n - 0.5) * length
        const a = (length / n) * (0.86 + ((i + j) % 3) * 0.06)
        const h = (top / rows) * (0.84 + ((i * 5 + j) % 3) * 0.07)
        const tone = tones[(j * 7 + i * 5 + i * j) % tones.length]
        k.boxes.push([
          alongZ ? x + (i % 2 ? 0.02 : -0.02) : x + u,
          ((i + 0.5) * top) / rows + jitter * 0.35,
          alongZ ? z + u : z + (i % 2 ? 0.02 : -0.02),
          alongZ ? 0.44 : a,
          h,
          alongZ ? a : 0.44,
          tone,
        ])
      }
  if (drainPipe) {
    // Black drainage pipe running along the lower base of the retaining wall
    const pxA = alongZ ? x + 0.28 : x - length / 2 + 0.3
    const pzA = alongZ ? z - length / 2 + 0.3 : z + 0.28
    const pxB = alongZ ? x + 0.28 : x + length / 2 - 0.3
    const pzB = alongZ ? z + length / 2 - 0.3 : z + 0.28
    streets.stem([pxA, 0.55, pzA], [pxB, 0.55, pzB], 0.085, 0.085, '#26292c', 8)
  }
}
// Light rubble retaining walls wrapping the corner stair terrace and the avenue edge
addRubbleWall(k, { x1: 439.84, z1: -91.25, x2: 439.84, z2: -98.55, base: 0, top: 4.59, face: 1 }, 11)
addRubbleWall(k, { x1: 444.62, z1: -91.25, x2: 439.62, z2: -91.25, base: 0, top: 4.59, face: 1 }, 17)
addRubbleWall(k, { x1: 444.4, z1: -126, x2: 444.4, z2: -91.25, base: 0, top: 4.59, face: 1 }, 23)
// Park at the paved bay level between the wall face and the through lane.
for (let i = 0; i < 8; i++) {
  const z = -93.8 - i * 2.9
  parking.scooter(445.42, bayLevel(z) + 0.013, z, -1.19 + 0.08 * Math.sin(i), i + 37)
}
// Terrace lawn planting along the new corner walls
trees.push([441.4, 4.53, -94.6, 5.4, 3.4, 3])
trees.push([442.9, 4.53, -97.4, 4.8, 3.1, 8])
for (let i = 0; i < 5; i++)
  k.foliage.push([
    440.55 + i * 0.8,
    4.72,
    -92.15,
    0.68,
    0.4,
    0.5,
    i % 2 ? '#456132' : '#365228',
  ])
for (let i = 0; i < 6; i++)
  k.foliage.push([440.5, 4.7, -92.8 - i * 1.0, 0.44, 0.4, 0.62, i % 2 ? '#3d5a2e' : '#4b6c34'])
rubbleWall(405, -185.32, 60, levels.middle + footway)
// Natural irregular fieldstone retaining walls flanking Dorm 3 terrace & outdoor staircase (Video A 00:01–00:03)
addRubbleWall(
  k,
  { x1: 374.93, z1: -185.0, x2: 374.93, z2: -163.95, base: 0.12, top: levels.middle + footway, thick: 0.52, face: 0 },
  41,
)
// South fieldstone planter retaining walls wrapping the outdoor stair landing
addRubbleWall(
  k,
  { x1: 374.93, z1: -158.02, x2: 374.93, z2: -153.0, base: 0.12, top: outdoor.to, thick: 0.52, face: 0 },
  47,
)
addRubbleWall(
  k,
  { x1: 369.62, z1: -158.02, x2: 374.93, z2: -158.02, base: 0.12, top: outdoor.to, thick: 0.52, face: 0 },
  53,
)
addRubbleWall(
  k,
  { x1: 369.62, z1: -158.02, x2: 369.62, z2: -155.72, base: 0.12, top: outdoor.to, thick: 0.52, face: 0 },
  59,
)
k.slab([372.36, -156.92, 5.1, 2.02], '#52593a', outdoor.to - 0.06, outdoor.to - 0.06)
// Sleek 3-compartment waste sorting station with charcoal canopy at foot of south stone wall (Video A 00:02–00:03)
{
  const bx = 368.88,
    bz = -156.62,
    by = 0.18
  k.slab([bx, bz, 0.72, 1.88], '#8e9296', by + 0.05, 0.1)
  for (const dz of [-0.82, 0.82]) {
    k.steel.push([bx + 0.24, by + 0.92, bz + dz, 0.055, 1.76, 0.055, '#2b3036'])
  }
  k.steel.push([bx + 0.28, by + 1.15, bz, 0.04, 1.12, 1.66, '#d4d6d2'])
  k.steel.push([bx + 0.04, by + 1.82, bz, 0.86, 0.08, 1.98, '#2d3238', 0, 0, -0.14])
  const binColors = ['#2d6cb5', '#3e8448', '#5c636a']
  for (let b = 0; b < 3; b++) {
    const iz = bz - 0.54 + b * 0.54
    k.steel.push([bx - 0.02, by + 0.52, iz, 0.44, 0.88, 0.46, '#cfd3d6'])
    k.boxes.push([bx - 0.25, by + 0.62, iz, 0.03, 0.34, 0.38, binColors[b]])
    k.boxes.push([bx - 0.25, by + 0.82, iz, 0.04, 0.12, 0.34, '#22262b'])
  }
}
// Organic varied foliage spilling softly over the south fieldstone planter (no rigid boxy hedge grid)
const stairShrubs: [number, number, number, number, string][] = [
  [370.1, -157.55, 0.56, 0.46, '#3f5b2e'],
  [370.85, -157.2, 0.68, 0.54, '#4c6b35'],
  [371.65, -157.62, 0.52, 0.42, '#354f26'],
  [372.55, -157.45, 0.72, 0.58, '#53723a'],
  [373.45, -157.58, 0.6, 0.48, '#3f5b2e'],
  [374.25, -157.25, 0.64, 0.52, '#496732'],
  [370.35, -156.45, 0.62, 0.52, '#4b6833'],
  [371.35, -156.3, 0.76, 0.62, '#3c582b'],
  [373.15, -156.35, 0.7, 0.58, '#4f6e38'],
  [374.1, -156.4, 0.58, 0.48, '#375228'],
]
for (const [sx, sz, sr, sh, col] of stairShrubs) {
  k.foliage.push([sx, outdoor.to + sh * 0.42, sz, sr, sh, sr * 0.94, col])
}
streets.tree(372.3, outdoor.to, -156.85, 4.95)

// Sleek stepped natural fieldstone cheek wall rising with the stairs on the north side + sloped granite coping
const northStepsCount = 4
for (let s = 0; s < northStepsCount; s++) {
  const xA = 369.56 + (s * 5.38) / northStepsCount
  const xB = 369.56 + ((s + 1) * 5.38) / northStepsCount
  const segTop = 0.78 + ((outdoor.to - 0.78) * (s + 1)) / northStepsCount
  addRubbleWall(
    k,
    { x1: xA, z1: -164.04, x2: xB, z2: -164.04, base: 0.12, top: segTop, thick: 0.44, face: 0, cap: false },
    71 + s * 7,
  )
}
// Continuous smooth sloped light-granite coping beam capping the north cheek wall
streets.stem([369.48, 0.76, -164.04], [375.04, outdoor.to + 0.06, -164.04], 0.25, 0.25, '#c2c0b8', 6)
// Soft weeping greenery tucking behind the north cheek wall toward Dorm 3 lawn
for (let i = 0; i < 6; i++) {
  const sx = 370.1 + i * 0.82
  const sy = 0.65 + (i / 5) * (outdoor.to - 0.8)
  k.foliage.push([sx, sy, -164.62, 0.62, 0.48, 0.56, i % 2 ? '#3e5c2c' : '#4d6f35'])
}
k.pave([364.784, -161, 9.56, 5.62], '#c6c9cc', footway + 0.06, 0.14)
parking.deliveryTrike(378.2, outdoor.to, -162.92, true)
for (const offset of [-1.14, 1.14, 2.41]) parking.bollard(376.2, outdoor.to, -161 + offset)
for (const [x, z, y, side] of [
  [364.4, -164.15, 0.12, 1],
  [367.75, -164.15, 0.12, 1],
  [378, -157.89, outdoor.to, -1],
]) {
  for (const sign of [-1, 1]) {
    k.slab([x + sign * 1.42, z, 0.168, 0.174], '#333941', y + 2.4, 2.4)
    k.slab([x + sign * 1.42, z, 0.19, 0.2], '#976d4b', y + 0.73, 0.73)
    k.slab([x + sign * 1.28, z + side * 0.082, 0.068, 0.039], '#ba965f', y + 2.19, 1.42)
  }
  k.slab([x, z, 3, 0.16], '#343b46', y + 2.43, 1.86)
  k.slab([x, z + 0.09 * side, 2.43, 0.038], '#eeefec', y + 2.22, 1.46)
  for (let j = 0; j < 3; j++) {
    const u = x - 0.78 + j * 0.78
    k.slab([u, z + 0.12 * side, 0.72, 0.024], '#3e5773', y + 1.91, 0.105)
    k.slab([u, z + 0.12 * side, 0.72, 0.024], j === 1 ? '#88979a' : '#a5b1c0', y + 1.17, 0.31)
    for (let t = 0; t < 5; t++)
      k.slab([u, z + 0.12 * side, 0.68, 0.023], '#7a8286', y + 1.76 - t * 0.105, 0.019)
  }
}
k.slab([449, -191.72, 2.57, 0.143], '#225577', 1.987, 0.585)
for (const x of [448.13, 449.87]) k.slab([x, -191.72, 0.065, 0.067], silver, 1.56, 1.6)
for (let j = 0; j <= 40; j++) {
  const x = 375 + 1.5 * j
  k.boxes.push([x, levels.middle + 0.63, -185.24, 0.067, 1.094, 0.067, rails])
}
for (const h of [0.47, 1.11]) k.boxes.push([405, levels.middle + h, -185.24, 60, 0.062, 0.067, silver])

// Sample every change of longitudinal grade cleanly from z=-186.6 flush into Chongde North Road down to z=-81.2.
const longStreet = (x: number, width: number) => {
  const end = x === 449 ? -90.8 : corridorEdges(x).dorm + .015
  const zs = [-186.6, ...terraceZ.filter((z) => z > -186.6 && z < end), end]
  // x545 retains its exact straight geometry in the smooth concrete mesh below.
  if(x!==545) for (let i = 1; i < zs.length; i++)
    k.path(
      [
        [x, zs[i - 1]],
        [x, zs[i]],
      ],
      width,
      '#737e83',
      zs[i - 1] < -185.6 ? 0.111 : footway,
    )
  for (const dir of [-1, 1]) {
    const px = x + dir * (width / 2 + 0.047)
    for (let j = 1; j < zs.length; j++) {
      const a = zs[j - 1],
        b = zs[j]
      if ([-186.6, -161, -148, -130, -114, -86.8, -83.6, -81.2].some((z) => Math.abs((a + b) / 2 - z) < 3) ||
        (x===545 && dir===1 && b>=-165)) continue
      k.path(
        [
          [px, a],
          [px, b],
        ],
        0.14,
        '#7b7d77',
        0.2,
      )
    }
  }
}
longStreet(449, 5.7)
longStreet(545, 5.7)
// Replace only this existing straight driveway's material, not its extent,
// level, width or pedestrian walkway. Keep the same mineral-concrete finish
// as the joined Chongde road instead of SiteKit's coloured granite tiles.
const branch=dormBranch
const straightOutline:Point[]=[[branch.west,-186.6],[branch.east,-186.6],
 ...dormJunctionPoints(branch.west,branch.east).reverse()]
const eastStraightConcrete=surface([[straightOutline]],(x,z)=>dormBranchY(x,z,k.height(x,z),.004),.46)
const sidewalkOutline:Point[]=[
 [branch.east,-165],[branch.walkEast,-165],[branch.walkEast,branch.apronFrom],
 [branch.apronEast,branch.apronFrom],...dormJunctionPoints(branch.east,branch.apronEast).reverse()
]
const eastContinuousWalk=surface([[sidewalkOutline]],(x,z)=>dormEastWalkY(x,z,k.height(x,z)),.39)
export const eastDormSeamMeshes={road:eastStraightConcrete,walk:eastContinuousWalk}
const eastScooterConcrete=surface(
 [[-174,-153],[-143,-120],[-108,-93.7]].map(([from,to])=>strip([[539.325,from],[539.325,to]],[[541.875,from],[541.875,to]])),
 (x,z)=>k.height(x,z)+.105,.52)
// Sidewalk strips along courtyard driveways (reference image / 144802)
for (const x of [449]) {
  const sx = x + 3.7
  const zs = [-165, -155, -148, -139, -130, -118, -114, -104, -95, x === 545 ? -90.7 : -90.8]
  for (let i = 1; i < zs.length; i++)
    k.path(
      [
        [sx, zs[i - 1]],
        [sx, zs[i]],
      ],
      1.65,
      '#a9aca8',
      footway + 0.02,
    )
}
k.path(
  [
    [344, -189],
    [449, -189],
    [459, -188],
    [639, -188],
  ],
  4.8,
  '#707378',
  0.111,
)
// Sloped entry connecting x=449 high driveway down into the flat z=-114 east courtyard lane (1.18 m)
k.path(
  [
    [449, -114],
    [453, -114],
    [465, -114],
  ],
  5.0,
  '#c0c2bd',
  footway,
)
// Clean continuous concrete courtyard lane at z=-114 (dead flat across 465..625 at 1.18 m)
k.path(
  [
    [465, -114],
    [625, -114],
  ],
  5,
  '#737e83',
  footway,
)
// 4/5 and 8/9 courtyards are paved almost building-to-building (reference image / 211321).
for (const [x, z, w, d] of [
  [498, -113.15, 63.2, 17.6],
  [592, -113.15, 63.2, 17.6],
] as const) {
  k.path(
    [
      [x - w / 2, z],
      [x + w / 2, z],
    ],
    d,
    '#737e83',
    footway, // path() already samples the crossfall from each dorm to the lane.
  )
}
// Herringbone parking apron on the north side of each courtyard, beside the car row.
for (const x of [498, 592]) {
  k.path([[x - 19, -118.55], [x + 27, -118.55]], 4.6, '#6a5348', footway + 0.012)
}
// Sloped courtyard lane at z=-148 (single-width segments, zero scalloped disk seams)
k.path(
  [
    [449, -148],
    [453, -148],
    [465, -148],
    [625, -148],
    [635, -148],
    [639, -148],
  ],
  5.0,
  '#737e83',
  0.115,
)
streets.hydrant(574, height(574, -88.2) + footway, -88.2)
// A single swan-neck arm over the carriageway, seated on the lawn.
for (const {x,z} of avenueLamps) {
  const y=westLawnY(x,z), white='#eeeae1'
  streets.stem([x,y-.055,z],[x,y+3.92,z],.069,.045,white,9)
  const arc=(i:number):XYZ=>{
    const t=i*Math.PI/20
    return [x,y+3.92+1.67*Math.sin(t),z+1.31*(1-Math.cos(t))]
  }
  for(let i=0;i<10;i++) streets.stem(arc(i),arc(i+1),.046,.046,white,8)
  k.boxes.push([x,y+5.57,z+1.43,.24,.092,.51,'#bcbdbb'])
  k.boxes.push([x,y+5.515,z+1.43,.19,.027,.41,'#f2f0dc'])
}
const pipePoint=(x:number):XYZ=>{
  const z=northWallZ(x)-.41
  return [x,courtBedY(x,z)+.56,z]
}
for(let x=467.2;x<courtBank.start;x+=.6) {
  streets.stem(pipePoint(x),pipePoint(Math.min(x+.6,courtBank.start)),.023,.023,'#403d35',6)
}
for(const b of avenueBikes)parking.scooter(b.x,b.y,b.z,b.yaw,b.seed,b.color)
streets.hydrant(avenueHydrant.x, westLawnY(avenueHydrant.x,avenueHydrant.z), avenueHydrant.z)
// The photo-reconstructed grass drying area lives in DormCourtLandscape.
k.path(
  [
    [375, -161],
    [449, -161],
  ],
  5,
  pavement,
  0.123,
)

// 1栋–2栋 Elevated brushed-concrete parking deck (reference image / 144441 / 144443 / 144507)
k.slab([410.56, -128.98, 71.12, 15.54], concreteDeck, deck, 0.39)
// Subtle concrete expansion joint lines
for (let j = 0; j < 14; j++) k.slab([378 + j * 5.0, -128.98, 0.025, 15.48], '#9b9e98', deck + 0.006, 0.014)
for (const zj of [-133.5, -129.0, -124.5]) k.slab([410.56, zj, 70.9, 0.025], '#9b9e98', deck + 0.006, 0.014)
// West stainless guardrail
for (let i = 0; i <= 98; i++)
  k.boxes.push([375.05, deck + 0.526, -136.74 + i * 0.158, 0.035, 1.055, 0.038, rails])
k.boxes.push([375.05, deck + 1.055, -128.98, 0.061, 0.065, 15.54, silver])

// Central yellow-striped car parking strip (north of z=-127.5 walkway so aisle stays unobstructed)
for (let j = 0; j <= 16; j++) {
  const x = 392 + j * 2.45
  k.slab([x, -132.5, 0.065, 4.4], '#d8b648', deck + 0.012, 0.018)
  if (j > 0 && j % 3 !== 0)
    cars.push({
      x: x - 1.22,
      y: deck,
      z: -132.55,
      yaw: j % 2 ? Math.PI : 0,
      color: ['#ecebe6', '#a82e28', '#3c4650', '#c8c7c1'][j % 4],
    })
}
for (const zLine of [-130.3, -134.7]) k.slab([411.6, zLine, 39.2, 0.065], '#e7e6df', deck + 0.013, 0.018)
k.slab([412.53, -123.6, 41.14, 0.055], '#e7e6df', deck + 0.013, 0.018)
// Scooters along 1栋 north flank, 2栋 south flank, and west guardrail (gap kept clear at z=-127.5)
for (let i = 0; i < 42; i++) {
  if (i % 10 === 3) continue
  parking.scooter(389.9 + i * 1.06, deck, -122.45, Math.PI, i)
}
for (let i = 0; i < 38; i++) {
  if (i % 9 === 4) continue
  parking.scooter(391.2 + i * 1.12, deck, -135.85, 0, i + 5)
}
for (let i = 0; i < 11; i++) {
  const sz = -135.6 + i * 1.38
  if (Math.abs(sz - -127.5) < 2.2) continue
  parking.scooter(376.45, deck, sz, Math.PI / 2, i + 11)
}

// Blue "P 停车场 ←" sign on yellow-black striped pole at (443.5, deck, -122.2) (reference image)
const pSignX = 443.5,
  pSignZ = -122.2
for (let s = 0; s < 10; s++)
  k.boxes.push([pSignX, deck + 0.14 + s * 0.24, pSignZ, 0.08, 0.24, 0.08, s % 2 ? '#d8b42c' : '#24272a'])
k.boxes.push([pSignX, deck + 2.8, pSignZ, 1.38, 0.92, 0.08, '#174e91'])
k.boxes.push([pSignX, deck + 2.8, pSignZ + 0.045, 1.28, 0.82, 0.02, '#1d5da8'])

// "东北烤冷面" stainless snack trailer at SW corner of 5栋 (reference image)
const klX = 462.5,
  klZ = -120.2,
  klY = height(klX, klZ)
k.slab([klX, klZ, 3.6, 1.9], '#cfd3d6', klY + 1.05, 0.95)
k.boxes.push([klX, klY + 1.75, klZ, 3.56, 0.95, 1.85, '#b6bcc0'])
k.boxes.push([klX, klY + 1.65, klZ + 0.95, 2.8, 0.72, 0.08, '#23282e'])
k.boxes.push([klX, klY + 2.28, klZ + 0.2, 3.75, 0.14, 2.25, '#254234'])
k.boxes.push([klX, klY + 1.15, klZ + 1.02, 3.1, 0.08, 0.34, '#d8d9d4'])
k.boxes.push([klX - 0.8, klY + 0.9, klZ + 0.96, 1.1, 0.65, 0.05, '#224c8c'])
for (const wx of [-0.95, 0.95])
  parking.wheels.push([klX + wx, klY + 0.28, klZ + 0.96, 0.28, 0.16, 0.28, '#242628', Math.PI / 2])

// White rounded retro food caravan trailer + dark grey slatted garbage sorting station at SW corner of 9栋 (reference image / 144802)
const cvX = 556.5,
  cvZ = -120.2,
  cvY = height(cvX, cvZ)
k.boxes.push([cvX, cvY + 1.15, cvZ, 2.15, 1.85, 3.85, '#e8e6de'])
k.slab([cvX, cvZ, 2.08, 3.75], '#dfddd4', cvY + 2.18, 0.28)
k.boxes.push([cvX, cvY + 1.48, cvZ + 1.96, 1.18, 0.65, 0.1, '#2f3a40']) // rear window
k.boxes.push([cvX - 1.08, cvY + 1.42, cvZ, 0.08, 0.88, 1.65, '#dad7ce']) // serving hatch
k.boxes.push([cvX - 1.24, cvY + 0.98, cvZ, 0.32, 0.06, 1.72, '#cac7bd']) // serving shelf
k.boxes.push([cvX, cvY + 0.72, cvZ + 2.14, 0.62, 0.56, 0.34, '#d8dad5']) // AC condenser on tow bar
k.boxes.push([cvX - 0.12, cvY + 2.48, cvZ, 0.22, 0.34, 1.45, '#e3be36']) // yellow roof sign
for (const wz of [-0.45, 0.45])
  for (const s of [-1, 1])
    parking.wheels.push([cvX + s * 1.1, cvY + 0.29, cvZ + wz, 0.29, 0.16, 0.29, '#25272a', 0])

// Dark grey slatted garbage sorting station (生活垃圾分类投放点)
const gbX = 556.5,
  gbZ = -125.6,
  gbY = height(gbX, gbZ)
k.boxes.push([gbX, gbY + 1.02, gbZ, 1.25, 2.04, 4.4, '#363a3e'])
k.slab([gbX, gbZ, 1.42, 4.6], '#292d31', gbY + 2.12, 0.14)
for (const [idx, color] of ['#2b7b46', '#2a5d92', '#b0342f', '#42474c'].entries())
  k.boxes.push([gbX - 0.64, gbY + 0.68, gbZ - 1.45 + idx * 0.96, 0.08, 1.15, 0.82, color])

// Grey electrical transformer kiosks on stepped plinths beside 5栋 & 9栋 (reference image / 144758)
for (const tx of [460, 554]) {
  const tz = -135,
    ty = height(tx, tz)
  k.slab([tx, tz, 3.6, 3.8], '#585c60', ty + 0.55, 0.55)
  k.boxes.push([tx, ty + 1.72, tz, 3.1, 2.25, 3.25, '#c2c5c8'])
  k.slab([tx, tz, 3.4, 3.55], '#3b4a5e', ty + 2.92, 0.2)
  k.boxes.push([tx - 1.56, ty + 1.65, tz - 0.65, 0.06, 1.65, 0.95, '#9ea3a8'])
  k.boxes.push([tx - 1.56, ty + 1.65, tz + 0.65, 0.06, 1.65, 0.95, '#9ea3a8'])
  k.boxes.push([tx - 1.6, ty + 1.85, tz + 0.65, 0.03, 0.34, 0.26, '#1e5ba6'])
}

// The photographed monopole now lives on TrackApartmentRoad at the wall corner.

// Courtyard stainless-steel clothes-drying racks (晾衣架) (reference image / 144751 / 144758)
function dryingRackArea(cx: number, cz: number, count: number, horiz = true) {
  const cy = height(cx, cz)
  k.slab(
    [cx, cz, horiz ? count * 2.1 + 1.2 : 5.2, horiz ? 4.4 : count * 2.1 + 1.2],
    '#9d9d94',
    cy + 0.05,
    0.08,
  )
  for (let i = 0; i < count; i++) {
    const px = horiz ? cx - ((count - 1) * 2.1) / 2 + i * 2.1 : cx
    const pz = horiz ? cz : cz - ((count - 1) * 2.1) / 2 + i * 2.1
    const y = height(px, pz)
    for (const s of [-1.45, 1.45]) {
      const lx = horiz ? px : px + s,
        lz = horiz ? pz + s : pz
      streets.stem([lx, y, lz], [lx, y + 1.55, lz], 0.032, 0.03, silver, 6)
    }
    const a: XYZ = horiz ? [px, y + 1.52, pz - 1.45] : [px - 1.45, y + 1.52, pz]
    const b: XYZ = horiz ? [px, y + 1.52, pz + 1.45] : [px + 1.45, y + 1.52, pz]
    streets.stem(a, b, 0.028, 0.028, '#cfd3d6', 6)
    // Occasional portable X-frame drying bar
    if (i % 2 === 1) {
      const ox = px + (horiz ? 0.65 : 0.9),
        oz = pz + (horiz ? 0.95 : 0.65)
      const oy = height(ox, oz)
      streets.stem([ox - 0.5, oy, oz - 0.4], [ox, oy + 1.25, oz], 0.018, 0.018, '#b9bec2', 5)
      streets.stem([ox + 0.5, oy, oz - 0.4], [ox, oy + 1.25, oz], 0.018, 0.018, '#b9bec2', 5)
      streets.stem([ox - 0.5, oy, oz + 0.4], [ox, oy + 1.25, oz], 0.018, 0.018, '#b9bec2', 5)
      streets.stem([ox + 0.5, oy, oz + 0.4], [ox, oy + 1.25, oz], 0.018, 0.018, '#b9bec2', 5)
      streets.stem([ox - 0.85, oy + 1.25, oz], [ox + 0.85, oy + 1.25, oz], 0.02, 0.02, '#d1d5d8', 5)
    }
  }
}
dryingRackArea(536.5, -135, 5, false)
// The former paving slab and four rack proxies are replaced by DormCourtLandscape.

const courtyardTrees = [474, 488, 512, 526, 568, 582, 606, 618]
// Courtyard benches, Y-head dark LED lamps, white CCTV poles, scooter rows & red delivery trike along z=-114
for (const laneX of [498, 592]) {
  const ly = height(laneX - 26, -109.5) + footway
  // Wooden benches along 5栋 / 9栋 sidewalk edge
  for (const bx of [laneX - 21, laneX + 19]) {
    const seatY = height(bx, -119.2) + footway + (bx > laneX ? 0.012 : 0)
    k.boxes.push([bx, seatY + 0.44, -119.2, 1.65, 0.08, 0.45, '#8c5d3c'])
    k.boxes.push([bx, seatY + 0.68, -119.4, 1.65, 0.36, 0.06, '#8c5d3c'])
    for (const dx of [-0.68, 0.68]) k.boxes.push([bx + dx, seatY + 0.22, -119.2, 0.08, 0.44, 0.42, darkSteel])
  }
  // Dense scooter row packed against 4栋 / 8栋 (reference image / 211321).
  for (let i = 0; i < 28; i++) {
    const sx = laneX - 28 + i * 1.85
    if (courtyardTrees.some(x => Math.abs(x - sx) < 0.9)) continue
    parking.scooter(sx, height(sx, -106.35) + footway, -106.35, 0.08 * Math.sin(i * 1.7), i + laneX)
  }
  // Parked cars along the opposite courtyard edge.
  for (let i = 0; i < 5; i++) {
    const cx = laneX + [-15, -6.5, -0.5, 5.5, 11][i]
    cars.push({
      x: cx,
      y: height(cx, -118.35) + footway + 0.012,
      z: -118.35,
      yaw: Math.PI / 2 + (i % 2 ? 0.04 : -0.03),
      color: ['#3d6f86', '#d8d6d0', '#2c3338', '#8a9094', '#c5c2ba'][i],
    })
  }
  // White CCTV pole
  streets.stem([laneX - 26, ly, -109.5], [laneX - 26, ly + 4.4, -109.5], 0.065, 0.048, '#e8e8e2', 8)
  k.boxes.push([laneX - 26, ly + 4.5, -109.5, 0.45, 0.18, 0.25, '#dfe2e4'])
}
// Red delivery trike on the 8/9栋 courtyard lane (reference image / 144802)
parking.deliveryTrike(576, height(576, -115.6) + footway, -115.6, true, '#b3322c')

// White-painted-trunk broadleaf trees & Y-head dark LED lamps along x=449 & x=545 avenues
for (const x of [449, 545]) {
  for (const side of [-1, 1])
    for (let j = 0; j < 13; j++) {
      const z = -178 + j * 7.34,
        px = x + side * (side === 1 ? 5.65 : x === 545 ? 7.9 : 4.55),
        y = height(px, z)
      if (x === 449 && side === -1 && z > -126.5 && z < -89) continue
      if (x === 545 && z > -111) continue
      if ([-161, -148, -130, -114, -84.5].some((a) => Math.abs(a - z) < 3.4)) continue
      trees.push([px, y, z, 5.28 + 0.56 * Math.sin(j), 3.92, x + j])
      if (j % 3 === 0) {
        // Y-head dark-grey LED lamp (reference image)
        const lx = px + side * 0.92
        streets.stem([lx, y, z], [lx, y + 3.4, z], 0.058, 0.042, '#2d3237', 8)
        streets.stem([lx, y + 3.4, z], [lx - 0.36, y + 3.95, z], 0.036, 0.028, '#2d3237', 6)
        streets.stem([lx, y + 3.4, z], [lx + 0.36, y + 3.95, z], 0.036, 0.028, '#2d3237', 6)
        k.boxes.push([lx, y + 3.98, z, 0.92, 0.06, 0.26, '#373c42'])
      }
    }
}
// Courtyard white-trunk broadleaf trees framing the 4/5栋 and 8/9栋 green strips (reference image / 144747)
for (const cx of courtyardTrees) {
  for (const cz of [-119.5, -106.5]) {
    const y = height(cx, cz)
    trees.push([cx, y, cz, 4.9 + 0.4 * Math.sin(cx), 3.4, cx * 0.1])
  }
}
for (const z of [-158, -150, -142, -134, -126, -118, -110]) {
  const x = 441.21
  streets.tree(x, height(x, z), z, 4.65, true)
}

const details = streets.geometry()
export function ResidenceTerraces({ night }: { night: boolean }) {
  return (
    <group name="chongde-terraces">
      <TrackApartmentRoad />
      <mesh name="Dorm court straight concrete" geometry={eastStraightConcrete} receiveShadow><CorridorConcrete /></mesh>
      <mesh name="Dorm continuous kiosk and sidewalk" geometry={eastContinuousWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#aaa9a1" repeat={[.70,.70]} double />
      </mesh>
      <mesh geometry={eastScooterConcrete} receiveShadow><CorridorConcrete /></mesh>
      <DormCourtLandscape />
      <ApartmentRetainingFace />
      <StreetParking layout={parking} />
      <CampusSign position={[364.4, 2.18, -164.01]} fontSize={0.118} color="#23344b">
        湖北恩施学院 继续教育学院
      </CampusSign>
      <ShopLawn />
      {/* Blue P parking sign on 1–2栋 upper deck */}
      <CampusSign position={[pSignX, deck + 2.86, pSignZ + 0.08]} fontSize={0.28} color="#ffffff">
        {'P 停车场\n←'}
      </CampusSign>
      {/* Snack trailer & tower signage */}
      <CampusSign position={[klX, klY + 2.52, klZ + 0.8]} fontSize={0.34} color="#24292e">
        东北烤冷面
      </CampusSign>
      <CampusSign
        position={[gbX - 0.72, gbY + 1.88, gbZ]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.19}
        color="#ecebe4"
      >
        生活垃圾分类投放点
      </CampusSign>
      <TreeStand plants={trees} limewash />
      <ParkedCars cars={cars} isNight={night} />
      <mesh geometry={details} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <CampusSign position={[449, 1.7, -191.62]} fontSize={0.32} color="#f7f7ee">
        崇德北路
      </CampusSign>
    </group>
  )
}
