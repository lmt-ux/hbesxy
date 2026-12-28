import { FlowerBeds, type Posy } from '../schoolKit/FlowerBeds'
import { SummerGroundCover, type GroundPatch } from '../schoolKit/GroundCover'
import { Plantings, type Placement } from '../schoolKit/Plantings'
import { treeRow } from '../../scenes/westGate/gatePlan'
import { surfaces } from '../../scenes/westGate/roadPlan'
import { clearance } from '../../service/landscapeGeometry'

const flowering: Posy[] = []
const lawn: GroundPatch[] = [],
  beds: GroundPatch[] = [],
  shrubs: Placement[] = []
for (let ix = 0; ix < 7; ix++)
  for (let iz = 0; iz < 4; iz++) {
    const x = 23 + ix * 10,
      z = -13.05 + iz * 8.7
    const inside = (a: number, b: number) => clearance([a, b], surfaces.grass) < 0
    lawn.push({ x, z, w: 10, d: 8.7, y: 0.095, tufts: 1250, scale: 0.079, seed: 13 + ix * 39 + iz, inside })
  }
for (const side of [-1, 1]) {
  for (const x of treeRow) {
    const z = side * 20.5
    for (let j = -8; j <= 8; j++)
      for (const s of [-1, 1]) {
        const f = x + j * 0.23
        if (f < 84.8)
          flowering.push([
            f,
            0.185,
            z + s * (1.35 + 0.13 * Math.cos(j * 2.4)),
            0.47 + 0.08 * Math.sin(j * 3.4 + x),
            j * 3.4 + x,
          ])
      }
    beds.push({
      x,
      z,
      w: 1.44,
      d: 2.4,
      y: 0.19,
      tufts: 112,
      flowers: 5,
      flowerKind: 'celandine_01',
      scale: 0.24,
      seed: x + side,
      inside: (a, b) => Math.hypot(a - x, b - z) > 0.44,
    })
    for (const s of [-1, 1])
      for (let j = -1; j <= 1; j++)
        shrubs.push([
          x + 0.52 * j,
          0.18,
          z + s * (1.24 + 0.16 * Math.sin(j * x)),
          1.16 + 0.2 * Math.sin(x + j),
          x * side + s + j * 2.4,
        ])
  }
}
export function LawnGrass({ enableLighting }: { enableLighting: boolean }) {
  return (
    <>
      <FlowerBeds items={flowering} />
      <SummerGroundCover patches={beds} />
      {enableLighting && <SummerGroundCover patches={lawn} />}
      <Plantings name="shrub_02" items={shrubs} />
    </>
  )
}
