import { northWall, southWall, officeSteps, lawn } from './courtyard'
import {
  parcelStairZ,
  lowerCourt,
  terraceSteps,
  courtSteps,
  courtToLawn,
  stairSections,
  stepProfile,
} from './courtProfile'
export { courtSteps, terraceSteps } from './courtProfile'
import { northFlights, northSteps } from './northRoute'
import { ring } from './sitePlan'
// Horizontal plan units, heights in metres. The sundial landing is the datum. Rise and tread count are
// provisional until an on-site measurement replaces the photographic estimate.
export const stairs = {
  start: 88,
  end: 96,
  flights: [88.6, 92.76],
  count: 6,
  riser: 0.16,
  tread: 0.43,
  lanes: [
    [0, 11.6],
    [-21.5, 7],
    [21.5, 7],
  ] as const,
}
export const westLevel = -stairs.flights.length * stairs.count * stairs.riser
export const hill = { start: 32, end: 136, lowerCourtEnd: 136.8, upperCourtStart: 139.6 }
const progress = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)))
const blend = (a: number, b: number, t: number) => a + (b - a) * t
export function avenueHeight(x: number) {
  const u = progress(x, hill.start, hill.end)
  return westLevel * (1 - u * u * (3 - 2 * u))
}
const c = courtSteps,
  t = terraceSteps
export const courtToAvenue = stairSections(c.top - c.foot, avenueHeight(c.x) + 0.245, 1.9, c.count)
export function courtHeight(x: number, z = -134) {
  const base = blend(westLevel, lowerCourt, progress(x, 72, 91))
  const rear = base * (1 - progress(x, 106, 136))
  if (z < -179) return blend(rear, westLevel * (1 - progress(x, 150, 201)), progress(-z, 179, 186))
  if (z <= -171) return rear
  let east = base * (1 - progress(x, 139.95, 140.25))
  if (x >= 134 && z <= southWall && z >= northWall) {
    const bench = stepProfile(courtToLawn, x - t.footX) - 0.12
    east = blend(east, bench, progress(Math.min(southWall - z, z - northWall), 0, 2))
  }
  // The narrow drive stays in the lower court. Only the flights reach the upper path.
  const landing = stepProfile(northFlights, x - northSteps.foot) - 0.12
  east = blend(east, landing, progress(x, 121, 125) * progress(-z, 156, 159.5))
  // Keep the soil below the stone courses, clear of the north stair and its landing.
  const bank = progress(-z, 156, 158) * (1 - progress(-z, 164, 165))
  east -= 0.39 * bank * progress(x, 125, 126) * (1 - progress(x, 133, 134))
  return blend(east, rear, progress(-z, 169.8, 171))
}
export function stairHeight(x: number, stepped = false) {
  let h = westLevel
  for (const from of stairs.flights) {
    const t = progress(x, from, from + stairs.tread * stairs.count) * stairs.count
    h += stairs.riser * (stepped ? Math.ceil(t) : t)
  }
  return h
}
export function parkingGrade(x: number) {
  return blend(westLevel, -0.84, progress(x, 18, 87))
}
export function upperDriveGrade(x: number) {
  return blend(-0.52, -0.84, progress(x, 32, 86))
}
export function swStepsProfile(x: number) {
  return blend(-0.72, 0.12, progress(x, 92.4, 95.2))
}
export function hillRampLift(x: number, z: number) {
  const iz = progress(z, 105.2, 105.8) * (1 - progress(z, 112.2, 112.8))
  if (iz <= 0) return 0
  const up = progress(x, 78, 84)
  const down = 1 - progress(x, 88, 94)
  return 1.35 * iz * Math.min(up, down)
}
export function westGrade(x: number, z: number) {
  if (x >= 84 && x <= 97 && z < c.top && z > -139) {
    const side = progress(Math.min(x - 84, 97 - x), 0, 2.5)
    const grade = progress(-z, 109, 139)
    return blend(avenueHeight(x), courtHeight(x, z), blend(progress(-z, 109, -c.foot), grade, side))
  }
  if (z < c.top) {
    if (z >= c.foot && Math.abs(x - c.x) <= c.width / 2 + 0.5)
      return stepProfile(courtToAvenue, z - c.foot) - 0.12 - 0.125 * progress(z, c.foot, c.top)
    return blend(avenueHeight(x), courtHeight(x, z), progress(-z, -c.top, -c.foot))
  }
  if (z <= -91.5) return avenueHeight(x)
  if (z > 25) {
    const northBase = stairHeight(x)
    const parkH = parkingGrade(x)
    const upperH = upperDriveGrade(x)
    const driveH = blend(parkH, upperH, progress(z, 87.3, 87.9))
    const terraceH = blend(driveH, 0, progress(x, 92.4, 95.4))
    const fadeW = progress(x, 12, 18)
    const southEdge = blend(westLevel, terraceH, x < 18 ? fadeW : 1)
    let h = blend(northBase, southEdge, progress(z, 25.0, 25.6))
    // Keep embankment/hill purely south of the driving school and plowed field
    if (z > 108.5 && x < 206) {
      const eastFade = 1 - progress(x, 185, 206)
      const embank =
        4.2 * progress(z, 114, 123) * (1 - progress(z, 152, 178)) * fadeW * (1 - progress(x, 95, 103))
      const seHill = 12 * progress(z, 108.5, 138) * progress(x, 95, 103) * eastFade
      h += embank + seHill
    }
    return h
  }
  const side = progress(Math.abs(z), 25, 32)
  const plaza = blend(stairHeight(x), westLevel * (1 - progress(x, 94, 98)), side)
  const ground = blend(plaza, avenueHeight(x), progress(-z, 82, 91.5))
  // Crossfall on the approach is independent of the west plaza stair flights.
  const street =
    progress(x, 82, 87.5) * (1 - progress(x, 98, 103)) * progress(-z, 25, 31) * (1 - progress(-z, 86, 91.5))
  return blend(ground, avenueHeight(91) + 0.012 * (x - 91), street)
}
export const avenueStart = 20.25,
  avenueEnd = ring[0] - 13
export function walkLift(x: number, north: boolean) {
  const distance = Math.min(
    x - avenueStart,
    Math.abs(x - 91) - 3.5,
    north ? Math.abs(x - 204) - 3.5 : Infinity,
    avenueEnd - x,
  )
  return 0.13 + 0.115 * Math.max(0, Math.min(1, distance / 2))
}
export function westWalk(x: number, z: number) {
  if (x >= stairs.start && x <= stairs.end && Math.abs(z) <= 25) return stairHeight(x) + 0.12
  if (z <= -91.5 && z >= -109 && x >= avenueStart && x <= avenueEnd) {
    const north = z < -105.25
    const opening = Math.abs(x - 91) < 3.5 || (north && Math.abs(x - 204) < 3.5)
    if (north && Math.abs(x - 204) < 3.5) return avenueHeight(x) + walkLift(x, true)
    return avenueHeight(x) + (!opening && (north || z > -94.75) ? walkLift(x, north) : 0.115)
  }
  // Zhijing north entrance forecourt smoothly grades from the blue track curb down to courtyard datum,
  // and the two wing corner portals step up over 3 granite treads.
  if (x >= 125 && x <= 149 && z > -91.5 && z < -83.8) {
    const u = progress(-z, 83.8, 91.5)
    const smooth = u * u * (3 - 2 * u)
    return blend(0.148, avenueHeight(x) + walkLift(x, false) - 0.005, smooth)
  }
  if (Math.abs(z + 67.65) <= 2.15) {
    const u = Math.abs(x - 137) - 17.96
    if (u >= -0.61 && u <= 4.6) {
      if (u >= 0.49) return 0.49
      return 0.145 + 0.112 * (u < -0.25 ? 1 : u < 0.11 ? 2 : 3)
    }
  }
  if (x >= 118.4 && x <= 155.6 && z >= -83.8 && z <= -53.0) {
    return 0.148
  }
  if (Math.abs(x - courtSteps.x) <= courtSteps.width / 2 && z <= courtSteps.top && z >= courtSteps.foot) {
    return stepProfile(courtToAvenue, z - c.foot)
  }
  if (
    (Math.abs(z - terraceSteps.z) <= terraceSteps.width / 2 || Math.abs(z - parcelStairZ) <= 2.5) &&
    x >= terraceSteps.footX &&
    x <= terraceSteps.topX
  ) {
    return stepProfile(courtToLawn, x - t.footX)
  }
  if (Math.abs(z - officeSteps[1]) <= officeSteps[3] / 2 && x >= 182.9 && x < 186) {
    return 0.12 + 0.16 * progress(x, 182.9, 183.3) + 0.14 * progress(x, 183.3, 183.65)
  }
  if (Math.abs(x - lawn[0]) <= lawn[2] / 2 && Math.abs(z - lawn[1]) <= lawn[3] / 2) return 0.165
  if (x >= terraceSteps.topX && x <= 200 && z >= northWall && z <= southWall) {
    return 0.12
  }
  if (z > 25.25) {
    if (x >= 92.4 && x <= 95.2 && z >= 86.0 && z <= 92.2) return swStepsProfile(x)
    if (x >= 95.2 && x <= 205 && z >= 25.3 && z <= 108.5) return 0.12
    if (x >= 18 && x <= 92.4 && z >= 25.4 && z <= 87.4) return parkingGrade(x) + 0.12
    if (x >= 24 && x <= 92.4 && z >= 87.8 && z <= 114.2) return upperDriveGrade(x) + 0.12 + hillRampLift(x, z)
  }
  return westGrade(x, z) + 0.12
}
