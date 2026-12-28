import { approachStart, southTerraceHeight, terracePathX, terraceStart } from './southTerrace'
import type { Point } from './sitePlan'

// North faces the canteen. Cross sections are shared by the rendered outline,
// the walking boundary, the paths and the map. Values are local plan units.
const sections = [
  [-75, 310.5, 310.5],
  [-73.2, 302.0, 319.8],
  [-68, 300.4, 321.4],
  [-65, 300.1, 322.65],
  [-55, 303, 321.7],
  [-47, 302.6, 317.9],
  [-37, 299.3, 322.1],
  [-25, 299.7, 321],
  [-16, 303.5, 317.8],
  [-8, 301.2, 319.4],
  [0, 299.9, 320.8],
  [10, 301, 323.5],
  [18, 303.5, 322.7],
  [26, 300.1, 321.2],
  [31, 301.6, 318.6],
  [36.5, 309.5, 309.5],
]
export const northTip = -75,
  southTip = 36.5
// Parameterise the longitudinal coordinate by angle. This gives the two banks
// a shared horizontal tangent at both ends, even at very close range.
const theta = (z: number) =>
  Math.acos(1 - 2 * Math.max(0, Math.min(1, (z - northTip) / (southTip - northTip))))
const knots = sections.map((row) => theta(row[0]))
export function section(z: number, side: 1 | 2) {
  const u = theta(z)
  const j = sections.findIndex((row) => row[0] >= z)
  if (j <= 0) return j === 0 ? 312 : 309.5
  const slope = (i: number) => {
    if (!i || i === sections.length - 1) return (side === 1 ? -1 : 1) * (i ? -22 : 23)
    const l = (sections[i][side] - sections[i - 1][side]) / (knots[i] - knots[i - 1])
    const r = (sections[i + 1][side] - sections[i][side]) / (knots[i + 1] - knots[i])
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
  }
  const len = knots[j] - knots[j - 1],
    t = (u - knots[j - 1]) / len
  return (
    sections[j - 1][side] * (1 - t) ** 2 * (1 + 2 * t) +
    sections[j][side] * t * t * (3 - 2 * t) +
    len * t * (1 - t) * ((1 - t) * slope(j - 1) - t * slope(j))
  )
}
export const lake: Point[] = Array.from({ length: 840 }, (_, i) => {
  const z = northTip + (southTip - northTip) * (0.5 - 0.5 * Math.cos((i * Math.PI) / 420))
  return [section(z, i <= 420 ? 2 : 1), z]
})
export const islet = { x: 306.8, z: -29, rx: 2.85, rz: 6.15 }
export const island: Point[] = Array.from({ length: 48 }, (_, i) => {
  const a = (i * Math.PI) / 24
  return [islet.x + Math.cos(a) * islet.rx + 0.6 * Math.sin(a), islet.z + Math.sin(a) * islet.rz]
})
export const westTrail = (z: number) => 296.9 + 0.54 * Math.cos(z * 0.14)
export function eastTrail(z: number, offset = 0) {
  if (z >= terraceStart) return terracePathX(z, offset)
  const x = 325.85 + 1.65 * Math.exp(-((z / 15) ** 2)) + 0.73 * Math.sin((z + 2) * 0.129) + 0.46 * Math.cos(z * 0.213)
  if (z < -66) {
    const t = Math.max(0, (z - northSteps.eastSouth) / (-66 - northSteps.eastSouth))
    return northLanding.outer - 1.1 + offset + (x - northLanding.outer + 1.1) * t * (2 - t)
  }
  if (z <= approachStart) return x + offset
  const t = (z - approachStart) / (terraceStart - approachStart)
  return x + offset + (terracePathX(z, offset) - x - offset) * t * t * (3 - 2 * t)
}
// Shallow S-bend wooden boardwalk on the north-east canteen arm only (the south-east bank
// has an open grassy slope leading into the curved circular-basin amphitheater terrace).
export const decks = [{ from: -66, to: -50, reach: 8.4 }]
export function deckX(d: (typeof decks)[number], z: number) {
  const t = (z - d.from) / (d.to - d.from)
  return eastTrail(z) - d.reach * Math.sin(t * Math.PI) ** 2 * (1 + 0.18 * Math.sin(t * Math.PI * 2))
}
export const deckHalf = 1.04
// Eight broad seating tiers face the water. Two ordinary walking risers per tier
// at the west end, with a second flight down the path beside the pavilion.
export const northSteps = {
  approach: -95.2,
  flat: -85.5,
  from: -81.6,
  to: -76.0,
  count: 8,
  rise: 0.30,
  aisle: 2.2,
  pathEnd: -65.6,
  center: 311.8,
  half: 11.3,
  eastStart: 323.1,
  eastEnd: 328.7,
  eastSouth: -71.2,
}
export const northLanding = { edge: -73.6, end: -71.2, inner: 319.6, outer: northSteps.eastStart, west: 300.5, turn: 298.0 }
export function onNorthLanding(x: number, z: number) {
  const { edge, end, inner, outer, west } = northLanding
  return x <= outer && z >= northSteps.to && (z <= edge ? x >= west : z <= end && x >= inner)
}
export function onDeck(x: number, z: number) {
  return onNorthLanding(x, z) || southTerraceHeight(x, z) !== undefined || onBoardwalk(x, z)
}
export function onBoardwalk(x: number, z: number) {
  return decks.some((d) => z >= d.from && z <= d.to && Math.abs(x - deckX(d, z)) <= deckHalf)
}
// 36 steps arranged in 4 flights separated by 3 wide granite rest landings (steps 9, 18, 27),
// climbing 6.12 m from lakeside landingY (-4.02 m) up to arcadeY (+2.10 m, matching the 12-step NW stair).
export const lakeSteps = { count: 36, half: 10, riser: 0.17, landingOffset: 0.14 }
export const lakeStepTreads: { start: number; end: number; step: number }[] = (() => {
  const east = 333.5
  const crest = 343.0
  const landingSet = new Set([9, 18, 27])
  const landingRun = 0.85
  const normalRun = (crest - east - landingSet.size * landingRun) / (lakeSteps.count - landingSet.size)
  const list: { start: number; end: number; step: number }[] = []
  let x = east
  for (let s = 1; s <= lakeSteps.count; s++) {
    const run = landingSet.has(s) ? landingRun : normalRun
    list.push({ start: x, end: x + run, step: s })
    x += run
  }
  return list
})()
export function lakeStepFraction(x: number) {
  const hit = lakeStepTreads.find((row) => x <= row.end)
  return (hit ? hit.step : lakeSteps.count) / lakeSteps.count
}
export const upperPlaza = { rampStart: 484, rampEnd: 493, north: -19.5, south: 113.5 }
export const terraces = [] as const

// Estimated from the lakeside photos. Both entrances rise to one low forecourt.
export const linkSteps = { from: 331.5, to: 337.75, center: -49.4, half: 2.125, count: 10, rise: 0.16 }

// Block 13 access. The longitudinal path meets the bottom apron before the first riser.
export const gateSteps = {
  center: -26, half: 1.75, from: linkSteps.from, to: linkSteps.to,
  landing: 1.45, perFlight: linkSteps.count / 2, roadEnd: 346.1,
}
export const dormConnector = {
  left: gateSteps.to, width: 2.6, start: -33, end: gateSteps.center - 2,
}
const gateRun = (gateSteps.to - gateSteps.from - gateSteps.landing) / 2
export const gateTreads = Array.from({ length: 2 * gateSteps.perFlight + 1 }, (_, i) => {
  const { from, landing, perFlight } = gateSteps
  const step = Math.min(i + 1, perFlight) + Math.max(0, i - perFlight)
  const width = gateRun / perFlight
  const start = from + Math.min(i, perFlight) * width +
    (i > perFlight ? landing + (i - perFlight - 1) * width : 0)
  return { start, end: start + (i === perFlight ? landing : width), step }
})
export function gateFraction(x: number) {
  const a = Math.min(1, Math.max(0, (x - gateSteps.from) / gateRun))
  const b = Math.min(1, Math.max(0, 1 - (gateSteps.to - x) / gateRun))
  return (a + b) / 2
}
