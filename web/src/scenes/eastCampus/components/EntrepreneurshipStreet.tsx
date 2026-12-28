import { IndoorMarket } from './IndoorMarket'
import { NorthDormSigns } from './NorthDormBuilder'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { useMemo } from 'react'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { SiteKit } from '../../../engine/components/SiteKit'
import { StreetParking } from '../../../engine/components/StreetParking'
import { levels } from '../../../config/residenceGrade'
import { dorms } from '../../../config/sitePlan'
import { buildCommercialStreet } from './commercialStreetKit'
import type { BadgeItem } from './streetFacade'

const nightLights: [number, number, number, string, number, number][] = [
  [362.6, 3.0, -152.4, '#ffe2b0', 18, 13],
  [362.6, 3.0, -145.2, '#ffe2b0', 18, 13],
  [362.6, 3.0, -137.2, '#ecf3ff', 16, 13],
  [362.7, 3.1, -119.5, '#ffe2b0', 22, 13],
  [362.7, 3.1, -113.8, '#e8f2ff', 18, 13],
  [362.7, 3.1, -108.0, '#e8f2ff', 18, 13],
  [378.5, 3.1, -101.2, '#ffe2b0', 18, 12],
  [383.0, 3.1, -101.2, '#ecf3ff', 16, 12],
  [372.6, 3.2, -101.0, '#ffe2b0', 12, 9],
]

function SignBadge({ badge }: { badge: BadgeItem }) {
  return (
    <group position={badge.position} rotation={[0, badge.yaw, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[badge.radius, badge.radius, 0.05, 28]} />
        <meshBasicMaterial color={badge.color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <torusGeometry args={[badge.radius * 0.88, badge.radius * 0.085, 8, 28]} />
        <meshBasicMaterial color={badge.ring} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function EntrepreneurshipStreet({
  night,
  enableLighting = false,
}: {
  night: boolean
  enableLighting?: boolean
}) {
  const built = useMemo(() => buildCommercialStreet(night), [night])

  return (
    <group>
      <SiteKit kit={built.kit} />
      <StreetParking layout={built.parking} />
      <mesh geometry={built.detailGeometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>

      {built.signs.map((s, i) => (
        <CampusSign
          key={i}
          position={s.position}
          rotation={s.rotation}
          fontSize={s.fontSize}
          color={s.color}
          lineHeight={s.lineHeight}
          maxWidth={s.maxWidth ?? Infinity}
        >
          {s.text}
        </CampusSign>
      ))}
      {built.badges.map((b, i) => (
        <SignBadge key={i} badge={b} />
      ))}

      {night &&
        enableLighting &&
        nightLights.map(([x, y, z, color, intensity, distance], i) => (
          <pointLight key={i} position={[x, y, z]} color={color} intensity={intensity} distance={distance} decay={2} />
        ))}

      {[dorms[1], dorms[2]].map(([x, z, w, d]) => (
        <PitchedRoof
          key={z}
          x={x}
          z={z}
          w={w + 1.8}
          d={d + 1.8}
          y={levels.upper + 20.16}
          rise={2.25}
          color="#42556e"
        />
      ))}

      {/* Granite pedestrian square east of plazaLane (x = 358.8..376.8, clean cool-grey matching Canteen Plaza, zero overlap with plazaLane!) */}
      <mesh position={[367.8, 0.075, -136.5]} receiveShadow>
        <boxGeometry args={[18.0, 0.2, 65.0]} />
        <CampusSurface
          id="precast_stone_paving"
          repeat={[6, 22]}
          color={night ? '#858a90' : '#cfd2d4'}
        />
      </mesh>

      <IndoorMarket />
      <NorthDormSigns ids={[1, 2]} />
    </group>
  )
}
