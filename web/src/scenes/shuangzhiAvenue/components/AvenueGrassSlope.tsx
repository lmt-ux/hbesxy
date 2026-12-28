import { Kit, SiteKit } from '../../../engine/components/SiteKit'

// The planted triangle uses the terrain itself. Keep the garden walks below
// the avenue sidewalk and on the campus side of the new fence.
const garden = new Kit()
garden.path(
  [
    [-4.8, -51],
    [-19, -65],
    [-24, -82],
    [-11, -97],
    [-1, -99],
  ],
  1.25,
  '#d1cbb9',
  0.08,
)
garden.path(
  [
    [-29, -58],
    [-19, -65],
    [-6, -70],
  ],
  1.2,
  '#d1cbb9',
  0.09,
)
garden.path(
  [
    [-26, -91],
    [-24, -82],
    [-12, -75],
  ],
  1.15,
  '#d1cbb9',
  0.095,
)
garden.row([-28, -49], [-30, -84], 6, 1.9)

export function AvenueGrassSlope() {
  return <SiteKit kit={garden} />
}
