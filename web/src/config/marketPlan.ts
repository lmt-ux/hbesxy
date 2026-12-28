import type { Footprint } from './sitePlan'
// From the north portal facing south, +X reads as left. Turning east
// towards the canteen puts the charging canopy north of the path.
export const charger = { x: 238.8, z: -181.25, span: 22.4, depth: 7.2, bays: 7, ground: 0.145 }
export const eastWalk = { z: -172.35, width: 4.75, from: 204, to: 256 }
export const chargingRow: Footprint = [charger.x, charger.z, charger.span, charger.depth]
export const streetBeds: Footprint[] = [
  [230.6, -175.87, 6.8, 1.49],
  [239.84, -175.87, 7.8, 1.49],
  [249.32, -175.87, 6.8, 1.49],
  [219.83, -167.87, 13.1, 3.12],
  [238.62, -167.87, 17.48, 3.12],
]
export const outdoorRows: Footprint[] = [
  [211.24, -159.67, 1.93, 8.52],
  [219.7, -159.67, 1.93, 8.52],
]
export const trikeSpaces: Footprint[] = [-161.89, -159.8, -157.71].map((z) => [215.66, z, 2.61, 1.23])

export const shopLane = 0.14,
  shopDeck = 0.62
export const westPods = [
  [-147.6, -133.6],
  [-121.7, -114.7],
] as const
export const hedgeRuns = [
  [-155.3, -150.2],
  [-147.6, -133.6],
  [-121.7, -114.7],
]
export const marketBeds: Footprint[] = hedgeRuns.map(([a, b]) => [206.82, (a + b) / 2, 1.76, b - a])
export const shopRamps = [
  [-150.2, -147.6],
  [-133.6, -131.4],
  [-123.9, -121.7],
  [-114.7, -112.5],
]
export function frontageHeight(x: number, z: number) {
  if (x >= 199 && x <= 209.2 && z >= -169 && z <= -109) {
    if (x >= 205.94) {
      const t = Math.min(1, (x - 205.94) / 1.76)
      if (shopRamps.some(([a, b]) => z >= a && z <= b)) return shopLane + (shopDeck - shopLane) * t
      if (westPods.some(([a, b]) => z >= a && z <= b)) return shopDeck
    }
    if (x <= 201.26 && z >= -152.5 && z <= -126.2) {
      if (x <= 199.98 && z >= -138.1 && z <= -133.3) return 0.265 + (z + 138.1) * 0.065
      if (x <= 200.2 && Math.abs(z + 132.45) <= 0.85) return 0.577
      if (x <= 200.32 && Math.abs(z + 132.45) <= 1.14) return 0.421
      if (x <= 200.08 && (Math.abs(z + 143) < 3.1 || Math.abs(z + 129.1) < 1.8))
        return x <= 199.82 ? 0.577 : 0.421
      return 0.265
    }
    return shopLane
  }
}
