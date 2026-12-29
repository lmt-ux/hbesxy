import { AvenueApproach } from './AvenueApproach'
import { PostalFront } from './PostalFront'
import { PostStreet } from './PostStreet'
import { NorthApproach } from './NorthApproach'
import { laneZ } from '../../../config/courtyard'
import { NorthFrontage } from './NorthFrontage'
import { Dorm151617Compound } from './Dorm151617Compound'
import { BoxPlazaCompound } from './BoxPlazaCompound'
import { CanteenCompound } from './CanteenCompound'
import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'

export function NorthCourt({ night, enableLighting = false }: { night: boolean; enableLighting?: boolean }) {
  const kit = useMemo(() => {
    const k = new Kit()
    // 15/16/17 dorms & office in Dorm151617Compound; Box Plaza in BoxPlazaCompound; Canteen in CanteenCompound.

    // This former generic asphalt strip is now the photograph-fitted
    // concrete ZhishanParkingLane, ending at the rear road rather than
    // continuing underneath the plowed field.

    // Old stray tree row [107,91]..[173,91] removed (now modeled cleanly in ZhishanSouth.tsx)

    // The office backs onto a narrow pedestrian cut-through from the courtyard.
    k.slab([199.42, laneZ, 0.79, 3.5], '#b6b6af', 0.123, 0.12)
    // At the north exit the canteen forecourt faces the container shops.
    for (let z = -165; z < -113; z += 3) {
      if (Math.abs(z + 133) > 4 && z > -161) k.slab([260, z, 0.13, 1.56], '#eee3ab', 0.127, 0.035)
    }
    for (let x = 256.4; x < 264; x += 0.8) k.slab([x, -133, 0.42, 4.4], '#faf5e5', 0.15, 0.06)
    k.slab([267.5, -143, 7, 51], '#c7c3b9', 0.104)
    for (let x = 280; x < 340; x += 4) k.slab([x, -100, 2, 0.135], '#e7dbac', 0.129, 0.055)
    for (const x of [246, 270, 345, 360]) {
      const z = x === 246 ? -136 : x === 270 ? -142 : -137
      for (const dz of [-0.93, 0.93]) k.boxes.push([x, 0.32, z + dz, 0.53, 0.57, 0.15, '#5d6060'])
      for (let i = -2; i <= 2; i++) k.boxes.push([x + i * 0.13, 0.61, z, 0.107, 0.085, 2.6, '#996442'])
    }

    return k
  }, [])
  return (
    <>
      <SiteKit kit={kit} />
      <AvenueApproach night={night} lighting={enableLighting} />
      <NorthApproach />
      <Dorm151617Compound night={night} />
      <BoxPlazaCompound night={night} />
      <CanteenCompound night={night} enableLighting={enableLighting} />
      <PostalFront night={night} />
      <PostStreet night={night} enableLighting={enableLighting} />
      <NorthFrontage />
    </>
  )
}
