import { Kit } from '../../../engine/components/SiteKit'
import { terrainService } from '../../../service/terrainService'
import { onHighway } from '../EasternBoundary'

function seededRandom(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** Broadleaf groves scattered over the outer campus and the framing hillsides. */
export function buildGroves() {
  const ultra = typeof location !== 'undefined' && new URLSearchParams(location.search).get('preset') === 'ultra'
  const k = new Kit()
  const outerCount = ultra ? 3900 : 750
  const ridgeCount = ultra ? 4200 : 850
  for (let i = 0; i < outerCount; i++) {
    const x = seededRandom(i * 3) * 1000 - 190,
      z = seededRandom(i * 3 + 1) * 840 - 390
    const outer = x < -65 || z < -235 || x > 660 || z > 314
    const inSouthValley =
      z >= 112 && z <= 284 && x >= 316 && x <= 416 && (Math.abs(x - 383) <= 13 || z >= 192)
    const inDrivingOrSubstation = z >= 24 && z <= 148 && x >= 15 && x <= 104
    const inPlowedField = z >= 85 && z <= 111 && x >= 94 && x <= 194
    const hillside =
      z > 109 && (x < 464 || z > 134) && z < 314 && x > 105 && x < 530 && !inSouthValley && !inPlowedField
    const sportsGround = x >= 448 && x <= 650 && z >= -88 && z <= 128
    if ((outer || hillside) && !inDrivingOrSubstation && !onHighway(x, z) && !sportsGround)
      k.tree(x, z, 3 + seededRandom(i * 3 + 2) * 4)
  }
  // Denser woodland cloaking the ridges that frame the lake and east campus.
  for (let i = 0; i < ridgeCount; i++) {
    const s = i + 9100
    const x = seededRandom(s * 3) * 860 - 120,
      z = seededRandom(s * 3 + 1) * 700 - 280
    const inSouthValley =
      z >= 112 && z <= 284 && x >= 316 && x <= 416 && (Math.abs(x - 383) <= 13 || z >= 192)
    const inDrivingOrSubstation = z >= 24 && z <= 148 && x >= 15 && x <= 104
    const inPlowedField = z >= 85 && z <= 111 && x >= 94 && x <= 194
    const ridge = z > 112 && z < 316 && x > 104 && x < 580 && !inSouthValley && !inPlowedField
    const far = z < -232 || x > 664 || z > 316
    const eastRidge = x > 616 && x < 660 && z > -150 && z < 140
    const apartmentFrontage = x >= 441 && x <= 648 && z >= -155 && z <= -76
    const eastHallApron = x >= 582 && x <= 645 && z >= -78 && z <= -56
    const sportsGround = x >= 415 && x <= 650 && z >= -88 && z <= 128
    if (
      !(ridge || far || eastRidge) ||
      inDrivingOrSubstation ||
      onHighway(x, z) ||
      apartmentFrontage ||
      eastHallApron ||
      sportsGround
    )
      continue
    const r = seededRandom(s * 3 + 2)
    k.tree(x, z, 2.6 + r * 3.2, r > 0.55)
  }
  return k
}

export type ConiferItem = [number, number, number, number, number, number]

/** Poly Haven conifer forest clumps climbing the ridges that frame the valley. */
export function buildConifers() {
  const pines: ConiferItem[] = [],
    firs: ConiferItem[] = []
  const add = (seed: number, x: number, z: number) => {
    const y = terrainService.getHeight(x, z)
    if (y < 7) return
    const r = seededRandom(seed * 5 + 3)
    const item: ConiferItem = [x, y - 0.25, z, 13 + r * 7, 4.4 + r * 2.4, seededRandom(seed * 7 + 1) * 6.28]
    ;(r > 0.42 ? pines : firs).push(item)
  }
  // East ridge behind the avenue & sports fields (visible from gate, lawn and east aerials).
  for (let i = 0; i < 1400 && pines.length + firs.length < 110; i++) {
    const x = 672 + seededRandom(i * 3 + 11) * 140,
      z = -280 + seededRandom(i * 3 + 12) * 580
    add(i, x, z)
  }
  // Northern ridge closing the lake vista.
  for (let i = 0; i < 1400 && pines.length + firs.length < 230; i++) {
    const s = i + 400
    add(s, -40 + seededRandom(s * 3 + 11) * 700, -355 - seededRandom(s * 3 + 12) * 140)
  }
  // Southern ridge behind the residence terraces.
  for (let i = 0; i < 1400 && pines.length + firs.length < 360; i++) {
    const s = i + 1700
    add(s, 40 + seededRandom(s * 3 + 11) * 580, 312 + seededRandom(s * 3 + 12) * 140)
  }
  return { pines, firs }
}
