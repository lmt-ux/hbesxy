import type { Footprint } from './sitePlan'
// 16_ortho at 954px display width: rows centred at ~37 and 156 px.
// Registration to 17_ortho gives about 2.2 px/m locally. Roof edges
// overhang the walls. Treat 44 plan units between axes as an estimate.
export const dorm15: Footprint = [169.5, -119, 59, 14]
export const dorm17: Footprint = [171, -163, 56, 14]
export const dorm16: Footprint = [102.5, -134, 16, 42]
export const southWall = dorm15[1] - dorm15[3] / 2
export const northWall = dorm17[1] + dorm17[3] / 2
export const courtCenter = (northWall + southWall) / 2
export const courtDepth = southWall - northWall
export const laneWidth = 3.5
export const laneZ = northWall + laneWidth / 2
export const officeNorth = northWall + laneWidth
export const officeSouth = southWall - 0.2
export const office: Footprint = [192.5, (officeNorth + officeSouth) / 2, 13, officeSouth - officeNorth]
export const officeSteps: Footprint = [184.5, office[1], 3.2, office[3] + 0.4]
export const lawn: Footprint = [164, courtCenter, 25, 8.6]
// Trees cluster in two pairs, with the low seats against the ends of the
// planting cutouts. Keep the long circulation strips free on both sides.
export const islands = [-1, 1].flatMap((side) =>
  [156.5, 167.4].map((x) => ({ x, z: courtCenter + side * 8.1, side })),
)
export const seats: Footprint[] = islands.flatMap(({ x, z, side }) =>
  [-1, 1].map((s): Footprint => [x + s * 1.94, z + side * (s > 0 ? 0.68 : -0.68), 2.04, 0.43]),
)
export const benchZones: Footprint[] = islands.map(({ x, z }) => [x, z, 5.96, 2.06])
export const rearRoadZ = northWall - dorm17[3] - 6
