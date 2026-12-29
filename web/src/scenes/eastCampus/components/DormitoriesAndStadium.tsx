import { dormFourRise } from '../../../config/northCurve'
import { dormFrontBase } from '../../../config/axisLevels'
import { dormConnector } from '../../../config/lakePlan'
import { residenceGrade, stadiumApproach } from '../../../config/residenceGrade'
import { ResidenceTerraces } from './ResidenceTerraces'
import { addNorthDorm, dormFootprint, NorthDormSigns } from './NorthDormBuilder'
import { ArcadeApproach } from './ArcadeApproach'
import { StadiumPlazaApproach } from './StadiumPlazaApproach'
import { DormLakeApproach } from './DormLakeApproach'
import { LakesideDorms } from './LakesideDorms'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { dormEntrance, dormLink } from '../../../config/sitePlan'

const northOtherIds = [3, 4, 5, 6, 7, 8, 9, 10, 11, 14] as const

function residences(night: boolean) {
  const k = new Kit()
  const cream = '#e5d2b1',
    glass = night ? '#ffcf90' : '#3b5569'
  for (const id of northOtherIds) {
    addNorthDorm(k, id, night)
  }
  const { left, width, start, end } = dormConnector
  const joinX = left + width / 2
  k.path([[joinX, start], [joinX, end]], width, '#dbd8ca', 0.12)
  // Low link between the two high gable ends. Glass doors look across the lake.
  const base = dormFrontBase - 0.18
  k.walls.push([348, (8 + base) / 2, -57, 10, 8 - base, 20, cream])
  // The rear court stays at its original elevation. Extend the front foundations
  // down to the new grade and close the space behind the education entrance.
  k.walls.push([346.5, base / 2, -74, 7, -base + 0.08, 14, '#bdb29c'])
  const [ex, ez, ew, ed] = dormEntrance
  const roof = dormFrontBase + 4.46
  k.walls.push([ex, (roof + base) / 2, ez, ew, roof - base, ed, cream])
  k.slab([ex, ez, ew + 0.38, ed + 0.38], '#867e71', roof + 0.12, 0.15)
  k.slab([342.92, -57, 0.24, 20], '#bfac94', roof, 0.17)
  k.slab([348, -57, 11.4, 21.4], '#787366', 8, 0.29)
  // Ground floor, opening sashes and entrance trim belong to DormLakeApproach.
  for (let i = 0; i < 14; i++) {
    const z = -66 + i * 1.37
    for (const y of [3.0, 6.15]) {
      k.boxes.push([342.97, y, z, 0.09, 2.16, 0.85, '#363a3a'])
      ;(night ? k.lit : k.glass).push([342.91, y, z, 0.04, 2.03, 0.74, glass])
      k.boxes.push([342.86, y + 0.34, z, 0.065, 0.055, 0.82, '#383a39'])
    }
  }
  k.path(
    [
      [260, -113],
      [260, -196],
      [281, -218],
      [639, -218],
      [639, -105],
    ],
    8,
  )
  k.path(
    [
      [273, -100],
      [347, -100],
      [403, -96],
      ...Array.from({length: 13}, (_, i): [number, number] => [404+i, stadiumApproach(404+i)]),
    ],
    7.4,
  )
  // The fitted junction and bend continue in WestStadiumCorridor.
  k.path([[477, 25], [477, 109]], 7.4)
  k.path(
    [
      [344, -169],
      [344, -190],
      [344, -218],
    ],
    6,
  )
  // Streets on the dorm terraces use the same breakpoints as the terrain.
  k.path(
    [
      [311, -100],
      [311, -91],
    ],
    4,
    '#d8d8cd',
  )
  // The speculative diagonal lawn shortcut is absent from the recorded site.
  // StadiumPlazaApproach builds the real lower apron and stair instead.
  k.row([356, -211.54], [624, -211.54], 31, 2.05)
  // West grandstand trees now sit on the lawn slope in Stadium, not as roadside blobs.

  return k
}
export function Dormitories({ night }: { night: boolean }) {
  const kit = useMemo(() => residences(night), [night])
  return (
    <>
      <SiteKit kit={kit} />
      <LakesideDorms />
      <ResidenceTerraces night={night} />
      <NorthDormSigns ids={northOtherIds} />
      <DormLakeApproach night={night} />
      <ArcadeApproach night={night} />
      <StadiumPlazaApproach />
      {northOtherIds.map((id) => {
        const [x, z, w, d] = dormFootprint(id)
        return (
          <PitchedRoof
            key={id}
            x={x}
            z={z}
            y={residenceGrade(x, z) + 20.16 + (id===4 ? dormFourRise : 0)}
            w={w + 1.8}
            d={d + 1.8}
            rise={2.25}
            color="#42556e"
          />
        )
      })}
      <PitchedRoof x={dormLink[0]} z={dormLink[1]} w={11.5} d={21.5} rise={1.51} y={8.16} />
    </>
  )
}
