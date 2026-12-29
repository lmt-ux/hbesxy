import { southTerraceHeight, terraceApproach, southBankGrade } from './southTerrace'
import { lakeDatum, upperPlaza, dormConnector, gateSteps, gateTreads, gateFraction, linkSteps, lakeSteps, lakeStepFraction, onBoardwalk, northSteps, onNorthLanding, section, westTrail, eastTrail, islandSignedDistance, islandSurfaceOffset, bridgeTreadSpans, northTip, southTip } from './lakePlan'
import { cornerWalk } from './sundialCorner'
import { northPavilionFloor, pavilionDryGrade } from './northPavilionPlan'
import type { Footprint } from './sitePlan'
export const library = {
  west: 221,
  landing: 228.6,
  east: 277,
  end: 286,
  y: 4.92,
  base: 0.12,
  steps: 30,
  side: 46,
}
export const annexes: Footprint[] = [235, 277].flatMap((x) => [-37, 37].map((z): Footprint => [x, z, 16, 16]))
// Lower west flights and their intermediate landing, flanked by the
// raised gardens. Their outside edges return to the existing level walks.
export const forecourt = {
  start: 181,
  end: 185.5,
  count: 5,
  run: 0.315,
  rise: 0.14,
  half: 14.5,
  edge: 22.8,
  planter: 10,
  depth: 3.9,
}
export function plazaLevel(x: number, z: number) {
  const p = forecourt
  const len = p.count * p.run
  const climb =
    Math.abs(z) > p.half
      ? 2 * lerp01(p.start, p.end, x)
      : lerp01(p.start, p.start + len, x) + lerp01(p.end - len, p.end, x)
  return (
    library.base +
    p.count *
      p.rise *
      climb *
      (1 - lerp01(p.end, library.west, x)) *
      (1 - lerp01(p.half, p.edge, Math.abs(z)))
  )
}
export const terraceEdges: Footprint[] = [
  [248.5, -28, 55, 0.24],
  [235.65, 0, 0.7, 54],
  [235.19, 0, 0.69, 19],
  [207.5, -24.4, 26, 3.2],
  [205.5, 24.6, 21, 3.6],
  ...[-1, 1].flatMap((s): Footprint[] => [
    [231.55, s * 28.21, 9, 0.74],
    [227.12, s * 26.22, 0.25, 3.9],
    [227.88, s * 24.4, 1.61, 0.18],
    [
      (forecourt.start + forecourt.end) / 2,
      s * forecourt.planter,
      forecourt.end - forecourt.start,
      forecourt.depth,
    ],
    [184.2, s * 20.5, 2.6, 12],
  ]),
]
export const mainLibrary: Footprint[] = [
  [242, 0, 12, 54],
  [270, 0, 12, 54],
  [256, -21, 16, 12],
  [256, 21, 16, 12],
]
const f = library
export const lerp01 = (a: number, b: number, t: number) => Math.max(0, Math.min(1, (t - a) / (b - a)))
export function libraryFloor(x: number, z: number): number | undefined {
  const corner=cornerWalk(x,z)
  if(corner!==undefined) return corner
  if (x >= 227 && x <= 236 && Math.abs(z) <= 29 && (x >= f.landing || Math.abs(z) >= 24.4)) return f.y
  if (z > 28 && z <= 55 && x >= 226 && x <= 286.5) {
    const grade = shoreGrade(x, z)
    for (const cx of [235, 277]) {
      const u = Math.abs(x - cx)
      if (Math.abs(z - 38) < 2.5 && u <= 9.35)
        return grade + f.base + 0.14 * Math.min(3, Math.ceil((9.35 - u) / 0.45))
    }
    return grade + f.base
  }
  const v = Math.abs(z)
  if (x >= f.west && x <= f.landing && v <= 28) return f.base + (f.y - f.base) * lerp01(f.west, f.landing, x)
  if (x > 276 && x <= r.bridgeStart && v <= 28 && !(x===r.bridgeStart && v<=r.bridgeHalf)) return r.level + 0.15
  if (x > 284.8 && x <= r.bridgeStart && z >= -45 && z < -28) return r.level + 0.14
  if (z < -28 && z >= -74 && x >= 226 && x <= (z > -45 ? 284.8 : 286)) return f.base + shoreGrade(x, z)
  if (v <= 28 && x >= f.landing && x <= 276) return f.y
  if (x >= forecourt.start && x <= f.west && v <= 29) return plazaLevel(x, z)
  return undefined
}
export const shore = {
  level: lakeDatum.shore,
  water: lakeDatum.shore + lakeDatum.freeWater,
  west: 295.5,
  east: 333.5,
  crest: 343,
  bridgeStart: 298,
  bridgeEnd: 322,
  bridgeHalf: 3.2,
}
const r = shore
export const landingY = shore.level + lakeSteps.landingOffset
export const northShelf = landingY + northSteps.rise * northSteps.count
export const dormWalkY = landingY + linkSteps.count * linkSteps.rise
export const dormFrontBase = dormWalkY - 0.12
export const linkHeight = (step: number) => landingY + linkSteps.rise * step
export const arcadeY = lakeDatum.arcade
export const terraceLift = arcadeY - 0.14
export const stepHeight = (index: number) => landingY + index * lakeSteps.riser
export function plateau(x: number, z: number) {
  if (!terraceLift) return 0
  const p = upperPlaza
  // Unified raised eastern terrace (+1.96m -> arcadeY = 2.10m) spanning 拾光连廊,
  // the entire central East Plaza, 体育馆 (z<=101), and both 综合/基础医学实验楼 (z<=98).
  const north = lerp01(-24, p.north, z)
  const south = 1 - lerp01(p.south, 121.0, z)
  const east = 1 - lerp01(p.rampStart, p.rampEnd, x)
  const westLimit = 343 - 19 * lerp01(42, 52, z) // 343 at lakeside -> 324 at Labs west apron
  const west = z <= 42 ? 1 : lerp01(westLimit - 5, westLimit, x)
  let h = terraceLift * north * south * east * west
  // Gymnasium south corridor (z >= 100.5, x >= 420): 100% level crosswise across z = 105..113.5,
  // climbing steadily uphill westward from 0.72 m (east T-junction x = 474) -> 1.08 m (recessed
  // south entrance x = 442) -> 1.96 m (west SUV grass-paver bay & Lab junction x = 420),
  // matching the ~0.88 m grade drop, retaining wall & concrete ramp in video 3 (00:08–00:12).
  if (z > 98 && z < 121.0 && x > 418 && x < p.rampEnd) {
    const zBlend = lerp01(98, 102.5, z)
    const dropWest = lerp01(420, 442, x) * 0.88
    const dropEast = lerp01(442, 474, x) * 0.36
    const slopedH = Math.max(0, terraceLift - dropWest - dropEast) * south * east
    h = h + (slopedH - h) * zBlend
  }
  return h
}
function originalShore(x: number, z: number) {
  if (x <= 275 || x >= upperPlaza.rampEnd || z <= northSteps.approach || z >= 121.5) return 0
  if (z >= 46) return plateau(x, z)
  if (x >= r.crest) return plateau(x, z)
  const dormWeight = 1 - lerp01(-33, -27, z)
  const flankToe = lerp01(10.5, 16, Math.abs(z)) * (1 - lerp01(29, 36, Math.abs(z)))
  const start = r.east + (linkSteps.from - r.east) * dormWeight - 2.5 * flankToe * (1 - dormWeight)
  const top = r.crest + (linkSteps.to - r.crest) * dormWeight
  const linear = lerp01(start, top, x)
  const smooth = linear * linear * (3 - 2 * linear)
  const flank =
    lerp01(10, 12.5, Math.abs(z)) * lerp01(linkSteps.half, linkSteps.half + 1, Math.abs(z - linkSteps.center))
  const stepFrac = x > r.east && flank < 1 ? lakeStepFraction(x) : linear
  const stairProfile = Math.min(linear, stepFrac)
  const fraction = stairProfile + (smooth - stairProfile) * flank
  // East reading-room entry/apron follows the bridgehead; the main library
  // and the north road keep their existing campus datums.
  let startX = f.end
  let toe = r.west - (r.west - 286.5) * lerp01(5, 9, z)
  if (z >= -28.5 && z <= 28.5) {
    startX = 275.0
    toe = 276.0
  } else if (z >= -36.5 && z < -28.5) {
    startX = 284.0
    toe = 285.2
  } else if (z >= -43.5 && z < -36.5) {
    const u = lerp01(-43.5, -36.5, z)
    const s = u * u * (3 - 2 * u)
    startX = f.end + (284.0 - f.end) * s
    toe = r.west + (285.2 - r.west) * s
  }
  const smoothstep = (a: number, b: number, t: number) => {
    const u = lerp01(a, b, t)
    return u * u * (3 - 2 * u)
  }

  // Folded pavilion / west garden stand four steps apart, not a storey above the lake.
  if (z < -37.0 && x > 283.5 && x < linkSteps.to) {
    const { from, to, center, half, eastStart, eastEnd, eastSouth } = northSteps
    const westEdge = center - half // 300.5
    const northRamp = smoothstep(-83.8, -71.5, z) // 0 at north promenade -> 1 by pavilion north edge
    // Keep the folded pavilion and its entry platform unchanged. South of its
    // footprint the footpath descends over 19 plan metres instead of the
    // former short, conspicuously steep ramp beside the lake.
    const southDive = smoothstep(-61.0, -42.0, z)
    const trailGrade = lakeDatum.pavilionTurf * northRamp + (r.level - lakeDatum.pavilionTurf) * southDive

    // Smooth X transition from flat garden (0.00 m) to pavilion/westTrail (trailGrade):
    //  - Near NE Annex walkway (z ∈ [-53, -46]): wide 11 m gentle ramp (x = 284 -> 295.6) = effortless 5% walkway
    //  - Along pavilion & north grass bank (z < -55): crisp natural slope (x = 290.8 -> 293.6)
    // Keep the annex approach elevation at x=284 while widening the downhill
    // lawn's shoulder. Avoid a sharp turf brink next to the trail on the repaired reach.
    const neWalkMix = smoothstep(-60.5, -53.0, z) * (1 - smoothstep(-41.0, -37.0, z))
    const dropStart = 290.8 * (1 - neWalkMix) + 284.0 * neWalkMix
    const lowLawn = smoothstep(-56.0, -50.0, z) * (1 - smoothstep(-41.0, -37.0, z))
    const dropEnd = 293.6 * (1 - neWalkMix) + (295.6 - 1.7 * lowLawn) * neWalkMix
    const gardenDrop = smoothstep(dropStart, dropEnd, x) * trailGrade

    // A shallow shoulder continues the pavilion lawn into the gravel lip.
    const shoreW = z >= -75.0 ? section(z, 1) : westEdge
    const northProg = lerp01(from, to, z)
    const shoulderRoll = smoothstep(297.6, 299.1, x) * -0.07 * northProg * (1 - southDive)
    const beachMix = smoothstep(-60.5, -49.0, z) * (1 - smoothstep(-39.0, -37.0, z))
    const bankToe = 299.0 + (westTrail(z) + 0.84 - 299.0) * beachMix
    // Let the last 1.6m of the grass margin meet the water on a shallow
    // shelf; do not carry the uphill path shoulder all the way to the lip.
    const oldBankEdge = Math.max(299.8, shoreW - 0.10)
    const beachEdge = Math.max(bankToe + 0.85, shoreW - 1.65)
    const bankEdge = oldBankEdge + (beachEdge - oldBankEdge) * beachMix
    const bankDrop = smoothstep(bankToe, bankEdge, x) * northProg
    const westProfile = (gardenDrop + shoulderRoll) * (1 - bankDrop) + r.level * bankDrop

    // North and east tiers share a 45-degree corner.
    const eastProg = 1 - lerp01(eastStart, eastEnd, x)
    const lProg = Math.min(northProg, eastProg)
    // Let the upper walk descend gradually from the road and dorm apron.
    // Both arms meet at one height. The grass under the miter stays below the treads.
    const apronDrop = Math.min(lerp01(-90.8, from, z), 1 - lerp01(linkSteps.from, linkSteps.to, x))
    const upper = (northShelf - 0.14) * apronDrop
    const lStairY = upper + (r.level - upper) * lProg
    const shoreE = z >= -75.0 ? section(z, 2) : eastStart
    const southOriginal =
      fraction * plateau(x, z) + r.level * lerp01(startX, toe, x) * (1 - fraction)
    // The outer path descends in steps. Leave the inside bend and the timber
    // walkway on the low shore; neither should climb the side of the stairs.
    const pathDrop = lerp01(eastSouth, northSteps.pathEnd, z)
    const innerDrop = lerp01(eastSouth, -69.5, z) * (1 - lerp01(326.5, 329, x))
    const basinX = smoothstep(westEdge - 2.4, westEdge - 0.2, x)
    const foot = eastStart + Math.min(2.4, 1.45 * Math.max(0, z - eastSouth))
    const returnGrade = z > eastSouth && x < 329
      ? r.level + (upper - r.level) * lerp01(foot, eastEnd, x)
      : lStairY
    const northBasinY = returnGrade + (southOriginal - returnGrade) * Math.max(pathDrop, innerDrop)
    let h = westProfile * (1 - basinX) + northBasinY * basinX
    // Blend smoothly into original southern lake geometry across z ∈ [-41.0, -37.0]
    const joinSouth = smoothstep(-41.0, -37.0, z)
    h = h * (1 - joinSouth) + southOriginal * joinSouth
    // Ensure shoreline points are strictly below water everywhere
    if (z >= -75.0 && x >= shoreW - 0.08 && x <= shoreE + 0.08) {
      h = Math.min(h, r.level)
    }
    return h
  }

  const width = lerp01(startX, toe, x) * (1 - fraction)
  const descent = lerp01(-86.2, northSteps.to, z)
  return fraction * plateau(x, z) + r.level * width * descent * (1 - lerp01(37, 46, z))
}
// North edge of the arcade plaza. Both stair flights meet the same lower lane.
export const arcadeLane = { start: gateSteps.to, end: 444, toe: -24, crest: upperPlaza.north, y: 0.12, count: 12 }
export const arcadeStairs = [{ x: 348.4, half: 2.3 }, { x: 400, half: 2.84 }]
export function laneEdge(x: number) {
  const t = lerp01(340.35, 349, x) * (1 - lerp01(432, arcadeLane.end, x))
  return -28 - 2.55 * t * t * (3 - 2 * t)
}
export const arcadeTread = (i: number) => arcadeLane.y + (arcadeY - arcadeLane.y) * i / arcadeLane.count
export function laneLevel(x: number) {
  return arcadeLane.y + dormFrontBase * (1 - lerp01(gateSteps.to, gateSteps.roadEnd, x))
}
// The west entrances sit below the inner courtyard. Keep the parking row
// at z=-81 and the arcade stair at x=346.1 on their existing datums.
function dormBank(x: number, z: number) {
  const { from, to, roadEnd } = gateSteps
  const low = shore.level
  const apron = dormFrontBase * lerp01(-81, -67, z)
  const road = lerp01(dormConnector.start, laneEdge(x), z)
  const top = apron * (1 - lerp01(343, 350, x)) * (1 - road)
    + apron * (1 - lerp01(to, roadEnd, x)) * road
  if (x >= to) return top
  const toe = low + (northShelf - 0.14 - low) * (1 - lerp01(northSteps.eastSouth, northSteps.pathEnd, z))
  const u = lerp01(from, to, x)
  const lawn = u * u * (3 - 2 * u)
  const central = lerp01(linkSteps.half, linkSteps.half + 2, Math.abs(z - linkSteps.center))
  const flight = u + (lawn - u) * central
  const side = 1 - lerp01(2, 4.5, Math.abs(z - gateSteps.center))
  const ratio = flight + (gateFraction(x) - flight) * side
  // Match the linear return of the north apron before rounding the grass bank.
  return toe + (apron - toe) * (u + (ratio - u) * lerp01(-81, -76, z))
}
// A shallow pebble shelf gradually falls into a deeper bowl. Leave the island's
// earth plug, cross-shore walking surfaces and mapped water contour at their established levels.
const ease01 = (v: number) => { const u = Math.max(0, Math.min(1, v)); return u*u*(3-2*u) }
export const eastBankRise = (z: number) =>
  0.26 * ease01((z+48)/7) * ease01((23-z)/4) * ease01((Math.abs(z)-9.6)/3.5) *
  (0.88 + 0.12*Math.sin(z*0.31))
function lakeBedAndBrow(x: number, z: number, original: number) {
  if (x < 297 || x > 329 || z <= northTip || z >= southTip) return original
  const left = section(z,1), right = section(z,2)
  const distance = Math.min(x-left,right-x,(z-northTip)*0.8,(southTip-z)*0.8)
  if (distance > 0) {
    const islandClear = -islandSignedDistance(x, z)
    const shelf = ease01(Math.min(distance, islandClear)/4.1)
    return original - shelf*(1.38+0.17*Math.sin(z*0.092)+0.09*Math.cos((x+z)*0.22))
  }
  if (x < left && z > -69 && z < 29) {
    // Feather a low, discontinuously curved grass shelf behind the pebble line.
    // Fade to the unmodified path (including the accessible bridgehead).
    const offset = left - x, gap = left - westTrail(z) - 1.08
    const window = ease01((z+69)/6) * ease01((29-z)/6) * ease01((Math.abs(z)-4.8)/2)
    const room = ease01((gap-0.85)/0.85)
    if (offset > 0 && offset < gap && gap > 0.85 && window > 0) {
      const shape = ease01(offset/0.76) * ease01((gap-offset)/Math.max(0.5,gap-0.9))
      return Math.max(original, r.level + (0.21+0.055*Math.sin(z*0.34))*shape*window*room)
    }
  }
  const offset = x-right, rise = eastBankRise(z)
  if (offset <= 0 || !rise) return original
  const freeStrip = eastTrail(z)-right-1.28
  if (freeStrip < 0.88 || offset >= freeStrip) return original
  // Granite lip → grass shoulder → existing walk. The last gradient and height
  // both decay to zero before the trail curb. Bridgehead and north timber deck are excluded.
  const crown = ease01(offset/0.67) * (1-ease01((offset-0.74)/Math.max(0.16,freeStrip-0.74)))
  return original + crown*rise
}
export function shoreGrade(x: number, z: number) {
  const ground = bankGrade(x, z)
  let y:number
  if (x >= linkSteps.from && x < 350 && z > -81 && z < upperPlaza.north) {
    const bank = dormBank(x, z)
    y=bank + (ground - bank) * lerp01(-24, upperPlaza.north, z)
  } else y=lakeBedAndBrow(x, z, southBankGrade(x, z, terraceApproach(x, z, ground, shore.level), shore.level, terraceLift))
  // Local pavilion works only touch its dry east-bank footprint. Preserve every
  // point of the surveyed water boundary and all geometry away from this apron.
  if(z>=northTip && z<=southTip && x>=section(z,1)-.06 && x<=section(z,2)+.14) return y
  return pavilionDryGrade(x,z,y)
}
// The laboratory path descends to the willow bank.
function bankGrade(x: number, z: number) {
  const old = originalShore(x, z)
  if (x <= 207 || x >= 325 || z <= 27 || z >= 84) return old
  const along = (x - 297) * 0.55 + (z - 45) * 0.835
  const across = (x - 297) * 0.835 - (z - 45) * 0.55
  const right = lerp01(1.5, 7.25, across)
  const left = lerp01(4, 15, -across)
  const foot = 4 - 3 * right
  const t = lerp01(foot, 35.3, along)
  const rise = (t * (1.12 - 0.12 * t) + right * 0.47 * Math.sin(t * Math.PI)) * lerp01(37, 44, z)
  const shoulder = lerp01(50, 73, z) * left
  const crest = lerp01(316, 319, x) * lerp01(68, 71, z)
  const grade = r.level * (1 - Math.min(1, Math.max(rise, shoulder))) * (1 - crest)
  const lower = r.level * lerp01(207, 225, x) * (1 - lerp01(65, 84, z))
  const mix = lerp01(283, 293, x)
  const target = lower * (1 - mix) + grade * mix + (z >= 46 ? plateau(x, z) : 0)
  const blend =
    lerp01(27, 28 + 4 * lerp01(286, 289, x), z) * (1 - lerp01(313, 325, x)) * (1 - lerp01(74, 84, z))
  return old + (target - old) * blend
}
export function bridgeHeight(x: number) {
  const t = lerp01(r.bridgeStart, r.bridgeEnd, x)
  return r.level + 0.15 + 0.84 * (1 - (t * 2 - 1) ** 2)
}
// Actual upper face of the twelve central bridge treads; the sloping
// outer deck preserves the original bridge height and water clearances.
export function bridgeWalkHeight(x:number,z:number){
  let y=bridgeHeight(x)+(Math.abs(z)<=1.27?.02:0)
  if(Math.abs(z)<=1.26)for(const s of bridgeTreadSpans(r.bridgeStart,r.bridgeEnd)){
    if(x>=s.from-.02&&x<=s.to+.02)y=Math.max(y,bridgeHeight(s.highX)+.03)
  }
  return y
}
// Block 12 north apron, rounded kerb at the lane mouth and the two entrances.
// Horizontal dimensions are in plan units, rises are in metres.
export const bikeCourt = {
  west: 342.65, east: 402, north: -95.2, south: -81,
  radius: 3.15, bend: 369.5, door: 354.9, level: 0.255,
}
export const bikeFront = (x: number) => bikeCourt.north + Math.max(0, x - bikeCourt.bend) / 14
export const bikeLevel = (x: number) =>
  bikeCourt.level + (0.12 - bikeCourt.level) * lerp01(367, 375, x)
export const lakeDoor = {
  x: 340.82, z: -57, half: 2.95, run: 0.305, rise: 0.14, count: 3, sill: 342.44, sillWidth: 4.45,
}
export const doorLevel = (step: number) => dormWalkY + step * lakeDoor.rise

function dormApproachWalk(x: number, z: number) {
  const p = bikeCourt, door = lakeDoor
  if (z >= p.north && z < p.south && x >= linkSteps.to && x <= p.east) {
    if (x < p.west) return 0.12
    const d = Math.hypot(Math.max(0, p.west + p.radius - x), Math.max(0, p.north + p.radius - z))
    if (d > p.radius || z < bikeFront(x)) return 0.12
    if (Math.abs(x - p.door) <= 1.64 && z >= -82.75)
      return p.level + 0.14 * Math.min(3, 1 + Math.floor((z + 82.75) / 0.32))
    return bikeLevel(x)
  }
  if (x >= door.x && x < 343 && Math.abs(z - door.z) <= door.half) {
    const t = Math.min(door.count, 1 + Math.floor((x - door.x) / door.run))
    return doorLevel(x >= door.sill && Math.abs(z - door.z) <= door.sillWidth / 2 ? door.count + 1 : t)
  }
  if (x >= door.x && x < 343 && z >= -80.9 && z < -38.5)
    return shoreGrade(x, z) + 0.12 + door.count * door.rise
  return undefined
}

export function waterfrontWalk(x: number, z: number) {
  const v = Math.abs(z)
  if (x < 286 || x > 484 || z < northSteps.approach || z > 46) return undefined
  if(islandSignedDistance(x,z)>=.15)return r.water+islandSurfaceOffset(x,z)
  const pavilion=northPavilionFloor(x,z)
  if(pavilion!==undefined)return pavilion
  if (x >= linkSteps.to && z < -38) {
    const approach = dormApproachWalk(x, z)
    if (approach !== undefined) return approach
  }
  const { from, to, count, rise, center, half, eastStart, eastEnd, eastSouth } = northSteps
  if (x >= 288 && x <= eastEnd + 5.2 && z < from) return shoreGrade(x, z) + 0.13
  if (z < -86) return undefined
  if (Math.abs(z - gateSteps.center) <= gateSteps.half && x >= 327 && x <= gateSteps.to) {
    if (x <= gateSteps.from) return landingY
    return linkHeight(gateTreads.find(t => x <= t.end)?.step ?? gateSteps.perFlight * 2)
  }
  if (x >= arcadeLane.start && x <= arcadeLane.end && z >= laneEdge(x) && z <= arcadeLane.toe)
    return laneLevel(x)
  if (z > arcadeLane.toe && z <= arcadeLane.crest && arcadeStairs.some(s => Math.abs(x - s.x) <= s.half)) {
    const t = (z - arcadeLane.toe) / (arcadeLane.crest - arcadeLane.toe)
    return arcadeTread(Math.ceil(t * arcadeLane.count))
  }
  if (x >= dormConnector.left && x <= dormConnector.left + dormConnector.width &&
      z >= dormConnector.start && z <= dormConnector.end)
    return shoreGrade(x, z) + 0.12
  if (x >= linkSteps.to && x <= 343 && z >= -81 && z <= dormConnector.start)
    return shoreGrade(x, z) + 0.12
  if (x >= linkSteps.from && x <= linkSteps.to && Math.abs(z - linkSteps.center) <= linkSteps.half)
    return linkHeight(Math.ceil(lerp01(linkSteps.from, linkSteps.to, x) * linkSteps.count))
  if (onNorthLanding(x, z)) return landingY
  // L-shaped mitered waterfront steps: North arm (x ∈ [center-half, eastEnd], z ∈ [from, to])
  // and East return arm (x ∈ [eastStart, eastEnd], z ∈ [from, eastSouth])
  const inNorthArm = x >= center - half && x <= eastEnd && z >= from && z < to
  const inEastArm = x > eastStart && x <= eastEnd && z >= from && z <= eastSouth
  if (inNorthArm || inEastArm) {
    const progN = lerp01(from, to, z)
    const progE = 1 - lerp01(eastStart, eastEnd, x)
    const prog = Math.min(inNorthArm ? progN : 1, inEastArm ? progE : 1)
    const split = x < center - half + northSteps.aisle ? 2 : 1
    const idx = Math.min(count * split - 1, Math.floor(prog * count * split))
    return northShelf - rise * idx / split
  }
  const terrace = southTerraceHeight(x, z)
  if (terrace !== undefined) return r.level + terrace
  if (onBoardwalk(x, z)) return r.level + 0.26
  if (x > r.east && x <= r.crest && v <= lakeSteps.half)
    return stepHeight(Math.round(lakeStepFraction(x) * lakeSteps.count))
  if (z >= -37 && z <= -23 && x >= westTrail(z) + 0.78 && x <= 300.8)
    return r.level + 0.114 + 0.146 * Math.min(1, x - westTrail(z) - 0.78)
  if (v <= r.bridgeHalf && x >= r.bridgeStart && x <= r.bridgeEnd) return bridgeWalkHeight(x,z)
  if (x >= r.bridgeEnd && x <= r.east && v <= lakeSteps.half) return r.level + 0.15
  if (x >= 286 && x < 343 && v <= 4.5) return shoreGrade(x, z) + 0.15
  if (x >= 343 && x <= 484 && v <= 19.5) return plateau(x, z) + 0.14
  return undefined
}
