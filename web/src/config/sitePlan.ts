import { dormFourFootprint } from './northCurve'
import { dorm15, dorm16, dorm17, office } from './courtyard'
/** Local plan units. Horizontal scale is set by planScale.ts. +X east, +Z south, origin at the west gate.
 * Aligned against overlapping orthophotos 16–18.
 * Dimensions are approximate, especially the level change south of the gym. */
export type Point = [number, number]
export type Footprint = [x: number, z: number, width: number, depth: number, yaw?: number]
export const slope = { x: 383, entryX: 403, top: 120.2, bottom: 195, drop: 11.5 }
export const ring: Point = [260, -100]
export const labBlocks: Footprint[] = [
  [352, 55, 54, 15.5],
  [352, 90, 54, 15.5],
]
export const gym: Footprint = [434, 68, 54, 66]
export const block18: Footprint[] = [
  [341, 263, 44, 16],
  [389, 252, 47, 16, 0.44],
  [365.5, 263, 6.4, 14, 0.21],
]
export const gymDoor: Footprint = [gym[0], gym[1] - gym[3] / 2 - 1.85, 13, 3.7]
export { track } from './sportsPlan'
export const training: Footprint[] = [
  dorm16,
  dorm17,
  dorm15,
  office,
  // BOX PLAZA 梦立方广场 open container pods (leaves E-W breezeway z=-132..-124 & N-S inner alley x=220..228 open)
  [214, -118, 10, 8],
  [214, -141, 10, 14],
  [234, -119, 8, 10],
  [234.5, -139.5, 8, 15],
]
// The covered walk is open along its axis and between the brick piers.
export const marketWalk = { x: 224, z: -165.4, bays: 5, pitch: 3.26, halfWidth: 1.91 }
export const marketPiers: Footprint[] = [-1, 1].flatMap((s) =>
  Array.from(
    { length: marketWalk.bays + 1 },
    (_, i): Footprint => [
      marketWalk.x + s * marketWalk.halfWidth,
      marketWalk.z + i * marketWalk.pitch,
      0.78,
      0.78,
    ],
  ),
)
export const dining: Footprint[] = [
  [285, -154, 12, 56],
  [329, -152, 12, 52],
  [327, -180, 8, 4],
  [307, -176, 32, 12],
  [307, -132, 32, 12],
]
export const commercialPods: Footprint[] = [
  [371.2, -114.0, 8.6, 18.0],
  [378.5, -106.5, 16.0, 6.2],
  [371.2, -144.2, 8.6, 23.4],
]
// The long north rows use the mapped footprints (OSM 1289585594–605).
// The two lakefront wings are aligned separately to the photo and orthophoto.
export const dorms: Record<number, Footprint> = {
  14: [388, -200, 78, 12],
  7: [467, -200, 64, 16.75],
  11: [560, -200, 64, 16.75],
  3: [405, -176, 60, 16],
  2: [405, -145, 60, 16],
  1: [405, -113, 60, 16],
  6: [498, -165, 64, 16.75],
  5: [498, -130, 64, 16.75],
  4: [498, -96, 64, 15],
  10: [592, -165, 64, 16.75],
  9: [592, -130, 64, 16.75],
  8: [592, -96, 64, 16.75],
  12: [379, -74, 72, 14],
  13: [392, -40, 84, 14],
}
// Keep the original survey data for area comparisons. Render, map and
// collide against the same photo-fitted street facade at #4.
export const sceneDorms: Record<number, Footprint> = { ...dorms, 4: dormFourFootprint(dorms[4]) }
export const dormLink: Footprint = [348, -57, 10, 20]
// Low lake-facing entrance below the west gable of Block 13.
export const dormEntrance: Footprint = [346.5, -40, 7, 14]
export const classroomWings = (side: number): Footprint[] => [
  [109, side * 56, 20, 52],
  [165, side * 56, 20, 52],
  [137, side * 44, 36, 18],
]
// Right-hand diagonal from the west forecourt towards the traffic island.
export const exhibit = { x: 191, z: -31, dx: 60, dz: -58, halfWidth: 4.25 }
export const exhibitYaw = Math.atan2(-exhibit.dz, exhibit.dx)
export function exhibitPoint(u: number, v: number): Point {
  const a = exhibitYaw
  return [exhibit.x + u * Math.cos(a) + v * Math.sin(a), exhibit.z - u * Math.sin(a) + v * Math.cos(a)]
}
export const displayPanels = [-1, 1].flatMap((side) =>
  Array.from({ length: 7 }, (_, i) => ({
    side,
    center: exhibitPoint(15 + i * 7.42, side * (exhibit.halfWidth + 0.38)),
  })),
)
export const boards = displayPanels.map((p) => p.center)
export { lake } from './lakePlan'
// Divide rotated wings into narrow collision strips to leave the forecourt open.
export function bounds([x, z, w, d, yaw = 0]: Footprint) {
  const n = yaw ? Math.ceil(w / 3) : 1
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return Array.from({ length: n }, (_, i) => {
    const u = w * ((i + 0.5) / n - 0.5)
    const dx = ((w / n) * Math.abs(c) + d * Math.abs(s)) / 2 + 0.25
    const dz = ((w / n) * Math.abs(s) + d * Math.abs(c)) / 2 + 0.25
    return { minX: x + u * c - dx, maxX: x + u * c + dx, minZ: z - u * s - dz, maxZ: z - u * s + dz }
  })
}
