import type { Footprint } from './sitePlan'

// All heights here are relative to the track except for the south bank.
export const wings = [
  { side: -1, zA: -43, zB: -12.75, rear: -27.5, oldRear: -41.37, outer: -39.12, midAisle: -27.5, stage: -13.95 },
  { side: 1, zA: 4.75, zB: 31, rear: 18.5, oldRear: 29.37, outer: 27.12, midAisle: 18.5, stage: 5.95 },
] as const
export const arcadePosts = [-42.45, -37.85, -33.22, -29.22, -23.05, -18.92, -14.75]
export const southPosts = [6.75, 11.49, 16.23, 20.97, 25.71, 30.45]
export const aisleHalf = 1.1
export const crossWalk = { back: 511.65, front: 513.1, y: 2.48 }
export const frontWalk = { back: 514.5, front: 515.4, y: 1.85 }
// Rear gallery entry and open yellow staircase: photos 145002/046/048 and
// 145210 place the full exposed black-railed well at the colour seam.
// There is no second, vertically overlapping upper stair on this centre line.
export const rearDoor = { x: 504.8, lintel: crossWalk.back - 8*.78, half: aisleHalf }
export const upperStandStair = {count:16,half:aisleHalf} as const
export const southStair = { z: 33.2, width: 2.7, start: 482.2, end: 492.2, count: 14 }
export const dais = { x: 560, z: -64.5, y: 1.22, halfDepth: 1.8, run: 0.31, width: 2.16, count: 7 }
export const daisSteps = Array.from({ length: dais.count }, (_, i) => ({
  z: dais.z + dais.halfDepth + (i + 0.5) * dais.run,
  y: dais.y * (1 - i / dais.count),
}))
export const shelterZ = [54, 62.5, 76, 84.5, 98.5, 107]
export const tiers = Array.from({ length: 10 }, (_, i) => {
  const front = i < 2 ? frontWalk.back - i * 0.7 : crossWalk.back - (i - 2) * 0.78
  const depth = i < 2 ? 0.7 : 0.78
  const y = i < 2 ? frontWalk.y + (i + 1) * 0.315 : crossWalk.y + (i - 1) * 0.4
  return { front, back: front - depth, depth, y, x: front - depth / 2 }
})

// Concrete coping follows the entire open seating slope above the rear well.
export function rearWellCopingTop(x:number){
  const t=Math.max(0,Math.min(1,(x-rearDoor.lintel)/(crossWalk.back-rearDoor.lintel)))
  return tiers[9].y+(crossWalk.y-tiers[9].y)*t+.145
}
type Tread = { left: number; right: number; z: number; width: number; y: number }
export const standSteps: Tread[] = []
function flight(z: number, from: number, to: number, low: number, high: number, n: number, width = aisleHalf * 2) {
  const run = (to - from) / n
  for (let i = 0; i < n; i++) {
    const x = from + (i + 0.5) * run
    standSteps.push({ left: x - Math.abs(run) / 2, right: x + Math.abs(run) / 2, z, width,
      y: low + (high - low) * (i + 1) / n })
  }
}
export const standWalls: Footprint[] = []
function wall(x0: number, x1: number, z0: number, z1: number) {
  standWalls.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0])
}
standWalls.push([dais.x, dais.z - 1.55, 5.6, 0.18], [560, -68.2, 3.8, 1.8], [524, 44, 3.8, 1.8])
for (const side of [-1, 1]) {
  standWalls.push([dais.x + side * 2.75, dais.z, 0.18, 3.2],
    [dais.x + side * 1.95, dais.z + 1.55, 1.75, 0.18])
}
for (const dx of [-1.4, 0, 1.4]) standWalls.push([dais.x + dx, dais.z, 0.12, 0.12])
for (const az of [-9, 3.4]) standWalls.push([504.24, az, 0.6, 0.98])
// Stage: closed west and side walls, with two lateral entries at the cross walk.
wall(504.72, 505.51, -12.75, 4.75)
wall(505.51, 511.65, -12.75, -10.32)
wall(505.51, 511.65, 2.32, 4.75)
wall(515.29, 516.04, -12.75, 4.75)
for (const z of [-12.4, -8.2, -4, 0.2, 4]) standWalls.push([502.15, z, 0.62, 0.62])
for (const z of [...arcadePosts, ...southPosts]) standWalls.push([502.1, z, 0.66, 0.62])
standWalls.push([504.31, -24.58, 0.95, 1.17], [504.39, -21.68, 0.78, 1.12])
for (const { side, zA, zB, rear, oldRear, midAisle, outer, stage } of wings) {
  const end = side < 0 ? zA : zB
  // Keep the old exterior gallery wall; the actual rear entry now uses
  // the existing lateral gallery (x=503.15) to reach the central well.
  standWalls.push([502.12, oldRear, 0.32, 2.95])
  wall(504.78, 505.4, zA, rear - rearDoor.half)
  wall(504.78, 505.4, rear + rearDoor.half, zB)
  const upperGaps = [outer, rear, stage].sort((a, b) => a - b)
  let cursor = zA
  for (const gap of upperGaps) {
    const half = gap === rear ? rearDoor.half : aisleHalf
    if (gap - half > cursor) wall(505.4, crossWalk.back, cursor, gap - half)
    cursor = gap + half
  }
  if (cursor < zB) wall(505.4, crossWalk.back, cursor, zB)
  standWalls.push([510.2, end - side * 0.2, 12.4, 0.48], [510.88, end + side * 0.52, 2.5, 0.9])
  standWalls.push([516.3, midAisle - side * 2.15, 0.56, 1.1])

  flight(rear, rearDoor.x, crossWalk.back, 0.05, crossWalk.y, 16, 2 * rearDoor.half)
  for (const z of [outer, stage])
    flight(z, crossWalk.back, tiers[9].back, crossWalk.y, tiers[9].y, upperStandStair.count)

  cursor = zA
  for (const z of [outer, midAisle, stage].sort((a, b) => a - b)) {
    if (z - aisleHalf > cursor) {
      wall(crossWalk.front, frontWalk.back, cursor, z - aisleHalf)
      wall(515.53, 515.8, cursor, z - aisleHalf)
    }
    cursor = z + aisleHalf
    if (z !== stage) flight(z, frontWalk.back, crossWalk.front, frontWalk.y, crossWalk.y, 4)
    flight(z, 518.4, frontWalk.front, 0, z === stage ? crossWalk.y : frontWalk.y, z === stage ? 14 : 12)
    for (const sign of [-1, 1])
      standWalls.push([516.9, z + sign * (aisleHalf + 0.12), 3, 0.22])
  }
  if (cursor < zB) {
    wall(crossWalk.front, frontWalk.back, cursor, zB)
    wall(515.53, 515.8, cursor, zB)
  }
  standWalls.push([514.35, stage - side * 1.14, 2.9, 0.14])
  const pierZ = -4 + side * 7.6
  standWalls.push([514.35, pierZ, 2.9, 2.3])
  // The lateral landing is higher than the front aisle.
  standWalls.push([514.27, stage + side * aisleHalf, 2.42, 0.08])
  standWalls.push([515.05, end - side * 0.13, 1.28, 0.2])
}

export function standHeight(x: number, z: number) {
  if (Math.abs(x - dais.x) <= 3) {
    const dz = z - dais.z
    if (Math.abs(dz) <= dais.halfDepth) return dais.y
    if (dz > dais.halfDepth && Math.abs(x - dais.x) <= dais.width / 2)
      return daisSteps[Math.floor((dz - dais.halfDepth) / dais.run)]?.y
  }
  if (x < 501.7 || x > 518.4 || z < -43 || z > 31) return
  if (x < rearDoor.x) return x >= 502 ? 0.05 : 0
  for (const t of standSteps)
    if (x >= t.left - 1e-7 && x <= t.right + 1e-7 && Math.abs(z - t.z) <= t.width / 2) return t.y
  if (x > frontWalk.front) return 0
  if (z >= -12.75 && z <= 4.75) return crossWalk.y
  for (const wing of wings) {
    if (Math.abs(z - wing.stage) <= aisleHalf) return crossWalk.y
  }
  if (x >= frontWalk.back) return frontWalk.y
  if (x >= crossWalk.back && x <= crossWalk.front) return crossWalk.y
  return tiers.find(row => x >= row.back && x <= row.front)?.y ?? 0.05
}
