import { approachStart, southTerraceHeight, terracePathX, terraceStart } from './southTerrace'
import type { Point } from './sitePlan'

// North faces the canteen. Cross sections are shared by the rendered outline,
// the walking boundary, the paths and the map. Values are local plan units.
const sections = [
  [-75, 310.5, 310.5],
  // Leave a gravel strip outside the 2.12-unit east path at the north
  // landing turn; the old outline pinched it to 38 cm at z=-71.2.
  [-73.2, 302.0, 319.58],
  [-68, 300.4, 321.18],
  [-65, 300.1, 322.65],
  [-55, 303, 321.7],
  [-47, 302.6, 317.9],
  [-37, 299.3, 322.1],
  // Looking north in clip 3, the right forebank noses into the water, then
  // rolls back in front of the island. Keep the bridge anchors and walks fixed.
  [-25, 299.7, 321.55],
  [-16, 304.45, 316.45],
  [-8, 302.25, 318.7],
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
  if (j <= 0) return sections[j === 0 ? 0 : sections.length - 1][side]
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
// Reference clips show a gently tapered planted sandbar, rather than an
// ellipse. One polar shore definition feeds mesh, map and water-depth falloff.
// Values are plan-unit radii, measured east then clockwise towards south.
// Wider southern shoulder, shallower eastern indentation and a narrow north toe.
export const islet = { x: 306.8, z: -29, rx: 3.45, rz: 6.05 }
const islandRadii = [
  3.22, 3.78, 4.27, 5.58, 6.05, 4.62, 4.13, 3.75,
  3.02, 2.92, 3.12, 4.10, 5.5, 4.28, 3.36, 2.85,
] as const
const turn = Math.PI * 2
const wrapAngle = (a: number) => ((a % turn + turn) % turn) / turn
function islandRadiusAndSlope(angle: number) {
  const n = islandRadii.length, k = wrapAngle(angle) * n
  const i = Math.floor(k), t = k - i
  const r0 = islandRadii[i], r1 = islandRadii[(i+1)%n]
  const m0 = (r1-islandRadii[(i-1+n)%n])*0.43
  const m1 = (islandRadii[(i+2)%n]-r0)*0.43
  const t2=t*t,t3=t2*t
  const radius = (2*t3-3*t2+1)*r0+(t3-2*t2+t)*m0+(-2*t3+3*t2)*r1+(t3-t2)*m1
  const derivative = ((6*t2-6*t)*r0+(3*t2-4*t+1)*m0+(-6*t2+6*t)*r1+(3*t2-2*t)*m1)*n/turn
  return [radius,derivative] as const
}
export function islandRadialRadius(angle: number): number {
  return islandRadiusAndSlope(angle)[0]
}
export function islandSignedDistance(x: number, z: number): number {
  const dx=x-islet.x, dz=z-islet.z, radial=Math.hypot(dx,dz)
  if (radial < 0.0001) return islandRadii[15]
  const [r,dr] = islandRadiusAndSlope(Math.atan2(dz,dx))
  // Signed perpendicular approximation. Precisely zero at the shared edge,
  // with sufficient distance fidelity for the gravel shelf and damp margin.
  return (r-radial)*r/Math.hypot(r,dr)
}
const islandSmooth = (a: number, b: number, t: number) => {
  const u = Math.max(0, Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
export function islandSurfaceOffset(x: number, z: number): number {
  const dist = islandSignedDistance(x,z)
  if(dist<0) return 0.008 + Math.max(-0.34,dist*0.32)
  const dx=x-islet.x,dz=z-islet.z
  // The irregular shoreline shelf eases out into a shallow raised planting
  // shoulder. Independent broad mounds break the old symmetrical dome.
  const mound = 0.11*Math.exp(-((dx+0.85)**2/2.2+(dz+0.5)**2/7.0))
    +0.075*Math.exp(-((dx-0.95)**2/1.6+(dz-2.45)**2/3.2))
    +0.023*Math.sin(dx*1.51+dz*0.47)*Math.cos(dz*1.36)
  return 0.008+0.16*islandSmooth(0,0.8,dist)+
    (0.20+mound)*islandSmooth(0.43,2.15,dist)
}
export const island: Point[] = Array.from({ length: 144 }, (_, i) => {
  const a = (i*turn)/144,r=islandRadialRadius(a)
  return [islet.x+Math.cos(a)*r,islet.z+Math.sin(a)*r]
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
export const decks = [{ from: -66, to: -53, reach: 5.95 }]
export function deckX(d: (typeof decks)[number], z: number) {
  const t = (z - d.from) / (d.to - d.from)
  return eastTrail(z) - d.reach * Math.sin(t * Math.PI) ** 2 * (1 + 0.18 * Math.sin(t * Math.PI * 2))
}
export const deckHalf = 1.04
// Correct the cross-sections for the tangent of the S-bend: the usable
// width is measured perpendicular to the actual walking line.
export function deckHalfAt(d:(typeof decks)[number], z:number) {
  const a=Math.max(d.from,z-.05), b=Math.min(d.to,z+.05)
  if(b-a<.001)return deckHalf
  return deckHalf*Math.hypot(1,(deckX(d,b)-deckX(d,a))/(b-a))
}
// Both the rendered rail and its continuous narrow collision use these exact
// row positions. Ends remain open at the real landing connections.
export function boardwalkRailPoint(d:(typeof decks)[number],i:number,side:-1|1):Point{
  const z=d.from+(d.to-d.from)*i/160
  return [deckX(d,z)+side*.92*deckHalfAt(d,z),z]
}
// The sculpted six central treads on either bridge approach. Horizontals
// are unchanged; the walk sampler uses the same top faces as the renderer.
export function bridgeTreadSpans(a:number,b:number){
  const parts:{from:number;to:number;highX:number;index:number}[]=[]
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const t0=.04+i*.34/6,t1=.04+(i+1)*.34/6
    const x0=side<0?a+(b-a)*t0:b-(b-a)*t0
    const x1=side<0?a+(b-a)*t1:b-(b-a)*t1
    parts.push({from:Math.min(x0,x1),to:Math.max(x0,x1),highX:x1,index:i})
  }
  return parts
}
// Four broad seating tiers face the water. Two ordinary walking risers per tier
// at the west end, with a second flight down the path beside the pavilion.
export const northSteps = {
  approach: -95.2,
  flat: -85.5,
  from: -81.6,
  to: -76.0,
  count: 4,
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
  return decks.some((d) => z >= d.from && z <= d.to && Math.abs(x - deckX(d, z)) <= deckHalfAt(d,z))
}
// Endpoints, not a guessed stair count, establish the section. Horizontals use
// plan units; heights are metres relative to the north promenade pavement.
// Four short flights fit the surveyed terrace footprint without excavating the basin.
export const lakeDatum = { shore: -1.32, freeWater: 0.046, arcade: 2.10, pavilionTurf: -0.78 }
const landingOffset = 0.14
// Roughly 24 continuous nosings are visible on the unobstructed side flights in clip 4.
const count = 24
export const lakeSteps = { count, half: 10, landingOffset,
  riser: (lakeDatum.arcade - lakeDatum.shore - landingOffset) / count }
export const lakeStepTreads: { start: number; end: number; step: number }[] = (() => {
  const east = 333.5
  const crest = 343.0
  const landingSet = new Set([6, 12, 18])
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
export const linkSteps = { from: 331.5, to: 337.75, center: -49.4, half: 2.125, count: 8, rise: 0.15 }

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
