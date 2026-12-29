import type { Footprint, Point } from './sitePlan'
import type { Vehicle } from '../engine/components/ParkedCar'

// The 26 mm phone views give relative scale. X/Z use the same 1.2 m grid as the canteen.
export const rearLane = { west: 260, east: 344, z: -189, width: 5.8 }
export const plazaLane = { x: 350, width: 4.2, south: -104, north: -177 }
export const postSteps = { x: 293.625, width: 9.95, start: -183.66, tread: 0.28, rise: 0.122, count: 3 }
export const kiosk: Footprint = [325, -183.72, 8.8, 3.24]
export const escalator = { x: 337.25, width: 3.16, foot: -172.7, run: 7.75, rise: 4.52, count: 26 }
export const apron = 0.14
export const eastDoor = { start: -162.8, bay: 1.38, width: 2.15, x: 336.25 }
const escEnd = escalator.foot + escalator.run
const portalPosts = [335.56, 338.95].flatMap(x =>
  [0.25, 2.25].map((dz): Footprint => [x, escEnd + dz, 0.52, 0.56]))
export const treeRows = [-177, -167, -156, -146, -136, -122, -112]
export const plazaTrees: Point[] = treeRows.flatMap((z) => [346.75, 353.25].map((x): Point => [x, z]))
export const lot = { first: 278, pitch: 2.29, count: 26, rows: [-194.85, -205.65] }
const paint = ['#f4f2ee', '#293240', '#d6d9d9', '#faf9f2', '#763b3a', '#445260', '#21262b']
export const parked: Vehicle[] = []
for (const [j, z] of lot.rows.entries()) {
  for (let i = 0; i < lot.count; i++) {
    if ([0, 5, 6, 8, 18, 25].includes(i) || (i * 5 + j) % 13 === 2) continue
    parked.push({
      x: lot.first + i * lot.pitch,
      y: 0.119,
      z,
      yaw: j ? 0 : Math.PI,
      color: paint[(i * 3 + j) % paint.length],
    })
  }
}
for (const [i, z] of [-155, -150, -144.8, -139.5].entries())
  parked.push({ x: 257.05, y: 0.09, z, yaw: 0, color: paint[i] })
for (const [i, x] of [356, 362, 368].entries())
  parked.push({ x, y: 0.111, z: -187.56, yaw: -Math.PI / 2, color: paint[1 + i] })

export const balls: Point[] = [
  ...[-181.21, -183.37, -185.43, -176, -174, -172.9, -171.8, -170.7, -169.6, -168.5].map(
    (z): Point => [264.25, z],
  ),
  ...[334, 335.6, 337.2, 338.8, 340.4, 342, 343.6, 345.2].map((x): Point => [x, -185.92]),
  [346.6, -185.55],
  [347.8, -184.65],
  [348.35, -183.35],
  [351.65, -183.35],
  [352.2, -184.65],
  [353.4, -185.55],
]
export const scooterRows: Footprint[] = [
  [267.1, -155.4, 1.72, 11.7],
  [267.1, -141.4, 1.72, 8.7],
  [324.7, -191.14, 7.7, 1.62],
  [336.37, -175.94, 1.68, 4.9],
  [346.73, -159.32, 1.66, 3.28],
  [346.73, -128.77, 1.66, 5.1],
  ...[-151, -141, -117].flatMap((z) => [346.73, 353.27].map((x): Footprint => [x, z, 1.66, 5.1])),
]
export const delivery: Point[] = [
  [299.86, -184.24],
  [286.74, -184.44],
]
export const postObstacles: Footprint[] = [
  [339.82, -170.34, 2.38, 1.13],
  [336.96, -179.2, 3.07, 0.12],
  kiosk,
  ...portalPosts,
  ...[-1.5, 0, 1.5].map((dx): Footprint =>
    [escalator.x + dx, escalator.foot + escalator.run / 2, 0.235, escalator.run]),
  [271.64, -174.23, 14.07, 9.62],
  [274.14, -181.48, 9.07, 4.94],
  [269.44, -192.95, 7.28, 1.94],
  [267.3, -180.21, 5.1, 2.4],
  [268.4, -182.28, 2.6, 1.76],
  [253.7, -181.85, 4.45, 8.56],
  [307, -208.52, 68, 0.24],
  [367, -182.45, 9.24, 1.12],
  [370.7, -177.8, 1.55, 8.5],
  [338, -233, 31, 11],
  [322, -227.84, 12.7, 9.2],
  ...[324, 337, 351].map((x): Footprint => [x, -253, 11.65, 16]),
  // The five picnic-table sets have individual seat/table solids in PostalFront.
  ...Array.from({ length: 5 }, (_, i): Footprint => [275.22, -159 + i * 5.29, 1.68, 2.6]),
  [325, -185.86, 7.84, 0.92],
  ...scooterRows.filter(([x,z])=>x!==336.37||z!==-175.94),
  // The old whole row blocked the escalator approach. Reuse the four actual
  // stops and each vehicle's measured geometry footprint (metres / 1.2).
  ...[0,1,2,4].map((i):Footprint=>{
    const seed=i+2,yaw=Math.PI/2+Math.sin(seed*13.7)*.105
    const z=-175.94+(i-2.5)*.86+.43
    const rain=seed%4===2, open=!rain&&seed%3===0
    const lo=open?-.7895:-.956387,hi=.825858,offset=(lo+hi)/2/1.2
    return [336.37+offset*Math.sin(yaw),z+offset*Math.cos(yaw),(rain?.803566:.723742)/1.2,(hi-lo)/1.2,yaw]
  }),
  ...delivery.map(([x, z]): Footprint => [x, z, 2.36, 1.1]),
  ...plazaTrees.map(([x, z]): Footprint => [x, z, 1.65, 1.65]),
  ...balls.map(([x, z]): Footprint => [x, z, 0.38, 0.38]),
  ...parked.map(({ x, z, yaw }): Footprint => [x, z, 1.58, 3.8, yaw]),
]
export function postWalk(x: number, z: number, eye = 0) {
  const e = escalator
  // Both runs have their own handrails. A pedestrian can pass underneath
  // the far landing without being lifted onto the second floor.
  if (Math.abs(x - e.x) <= e.width / 2 && z >= e.foot && z < escEnd) {
    const i = Math.min(e.count, 1 + Math.floor((z - e.foot) * e.count / e.run))
    return apron + e.rise * i / e.count
  }
  if (eye > apron + e.rise && Math.abs(x - e.x) <= 1.925 && z >= escEnd && z <= escEnd + 2.575)
    return apron + e.rise
  if (Math.abs(z - (eastDoor.start + 3.5 * eastDoor.bay)) <= 3.5 * eastDoor.bay + 0.2 &&
      Math.abs(x - eastDoor.x) <= eastDoor.width / 2)
    return x <= eastDoor.x + eastDoor.width / 2 - 0.48 ? apron + 0.25 : apron + 0.12
  const p = postSteps
  if (x >= 279 && x <= 335 && z >= -186.1 && z <= -182) {
    if (Math.abs(x - p.x) <= p.width / 2 && z >= p.start)
      return apron + p.rise * Math.min(p.count, 1 + Math.floor((z - p.start) / p.tread))
    return apron
  }
  if (x >= 331 && x < 335 && z >= -182 && z <= -178) return 0.171
  if (x >= 335 && x < 359 && z >= -186 && z <= -104) {
    // North rear plaza around postal/delivery zone (z < -168.82) remains at apron = 0.14
    if (z < -168.82) return apron
    const dx = x - plazaLane.x
    const half = plazaLane.width / 2
    // Asphalt carriageway of plazaLane sits cleanly at 0.115 m (below both flanking granite curbs!)
    if (Math.abs(dx) <= half - 0.15) return 0.115
    // West granite sidewalk (x = 335..347.9) unifies cleanly with Canteen Plaza at 0.24 m (smooth ramp across 0.35 curb edge)
    if (dx < 0) {
      // Smooth north blend from apron (0.14) into 0.24 across z ∈ [-168.82, -166.5]
      const zBlend = Math.max(0, Math.min(1, (z + 168.82) / 2.32))
      const targetY = apron + (0.24 - apron) * zBlend
      if (dx > -half - 0.2) {
        const t = (-dx - (half - 0.15)) / 0.35
        return 0.115 + (targetY - 0.115) * Math.max(0, Math.min(1, t))
      }
      // Keep SE sweeping corner curve (reference image) on road level outside the quarter-circle arc
      if (x > 341.6 && z > -110.9 && Math.hypot(x - 341.6, z + 110.9) > 6.2) {
        const dOut = Math.hypot(x - 341.6, z + 110.9) - 6.2
        return dOut >= 0.35 ? 0.115 : 0.24 - (0.24 - 0.115) * (dOut / 0.35)
      }
      return targetY
    }
    // East granite sidewalk (x = 352.1..359) sits cleanly at 0.18 m (6.5 cm curb above asphalt, matching postPhotos 19 & 21)
    if (dx < half + 0.2) {
      const t = (dx - (half - 0.15)) / 0.35
      return 0.115 + (0.18 - 0.115) * Math.max(0, Math.min(1, t))
    }
    return 0.18
  }
  if (x >= 275 && x <= 339 && z >= -208.5 && z <= -192) return 0.119
}
