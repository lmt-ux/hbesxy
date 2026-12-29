import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { BoxPlazaStairDetail } from './BoxPlazaStairDetail'
import { BoxPlazaGroundPaving } from './BoxPlazaGroundPaving'
import { BoxPlazaInteriorCeiling } from './BoxPlazaInteriorCeiling'
import {
  aisleY, lightwell, stair, terrace,
} from '../../../config/marketPlan'

export const boxPlazaStructureKit = new Kit()
const k=boxPlazaStructureKit, iron='#443932'
const y = terrace.y
const { west, east, north, south } = terrace
const a = stair.z - stair.width / 2, b = stair.z + stair.width / 2

// Split the floor around the flight and the open courtyard. Staggered
// joints run lengthwise along the balcony and turn at the south corner.
const timber = ['#976e55', '#966950', '#88634f', '#a0775e', '#916951', '#956e59']
function floor(x0: number, x1: number, z0: number, z1: number, across = false) {
  const w = x1 - x0, d = z1 - z0
  k.slab([(x0 + x1) / 2, (z0 + z1) / 2, w, d], '#382f2b', y - 0.047, 0.19)
  const rows = Math.ceil((across ? d : w) / 0.154)
  const pitch = (across ? d : w) / rows, length = across ? w : d
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) * pitch
    let start = 0
    for (let j = 0; start < length; j++) {
      const end = Math.min(length, start + (j ? 3.65 : 1.4 + (i * 1.37) % 2.23))
      const l = end - start - 0.008, m = (start + end) / 2
      if (l > 0) k.slab([x0 + (across ? m : t), z0 + (across ? t : m),
        across ? l : pitch - 0.007, across ? pitch - 0.007 : l], timber[(i * 17 + j * 7 + i % 5) % timber.length], y, 0.05)
      start = end
    }
  }
}
floor(west, stair.top, north, south)
floor(stair.top, stair.foot, north, a)
floor(stair.top, stair.foot, b, south)
floor(stair.foot, lightwell.west, north, south)
floor(lightwell.west, lightwell.east, north, lightwell.north)
floor(lightwell.west, lightwell.east, lightwell.south, south, true)
floor(lightwell.east, east, north, south)
for (const z of [a, b]) {
  k.steel.push([(stair.top + stair.foot) / 2, y - 0.16, z, stair.foot - stair.top, 0.32, 0.09, iron])
  for (const x of [stair.top - 0.12, stair.foot + 0.12]) {
    k.steel.push([x, 2.04, z, 0.16, 3.64, 0.16, iron])
    k.pave([x, z, 0.4, 0.4], '#a9a294', aisleY + 0.18, 0.2)
  }
}
export function BoxPlazaStructure({night=false}:{night?:boolean}) {
  return <>
    <SiteKit kit={k}/>
    <BoxPlazaGroundPaving/>
    <BoxPlazaInteriorCeiling night={night}/>
    <BoxPlazaStairDetail/>
  </>
}
