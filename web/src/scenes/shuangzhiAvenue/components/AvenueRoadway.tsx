import { CampusSurface } from '../../../engine/components/CampusSurface'

import { useMemo } from 'react'
import { textureService } from '../../../service/textureService'
import { SHUANGZHI_CONFIG } from '../shuangzhiAvenue.config'
import { buildAvenue } from '../avenueGeometry'
import { getPbrTextureSet } from '../../../service/pbrTextureService'
import { avenueHeight } from '../../../config/westGrade'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
const road = buildAvenue()
const bumps = new Kit()
for (const x of [98, 211])
  for (let i = 0; i < 22; i++)
    bumps.slab(
      [x, -104.725 + i * 0.45, 0.43, 0.445],
      i % 2 ? '#343739' : '#e0ae48',
      avenueHeight(x) + 0.184,
      0.072,
    )

for (const x of [36, 64, 105, 134, 164, 192, 222]) {
  for (const z of [-104.82, -95.18]) {
    bumps.slab([x, z, 0.94, 0.35], '#3d4141', avenueHeight(x) + 0.139, 0.026)
    for (let j = 0; j < 9; j++)
      bumps.slab([x - 0.4 + j * 0.1, z, 0.045, 0.31], '#81807c', avenueHeight(x) + 0.146, 0.011)
  }
}
interface AvenueRoadwayProps {
  enableLighting: boolean
}

// Eastbound tangent. The continuous west entrance road owns the quarter turn.
export function AvenueRoadway({ enableLighting }: AvenueRoadwayProps) {
  const asphaltEW = useMemo(() => getPbrTextureSet('asphalt_02', 1 / 7, 1 / 7), [])
  const blue = useMemo(() => textureService.getBlueTrack(0.4, 0.4), [])

  const [rcx, rcz] = SHUANGZHI_CONFIG.roundaboutCenter
  return (
    <group>
      <mesh geometry={road.asphalt} receiveShadow>
        {enableLighting ? (
          <CampusSurface id="asphalt_02" repeat={[1 / 7, 1 / 7]} color="#5c6268" />
        ) : (
          <meshStandardMaterial map={asphaltEW.map} color="#d6def0" roughness={0.86} />
        )}
      </mesh>
      <mesh geometry={road.paving} receiveShadow>
        <CampusSurface id="precast_stone_paving" repeat={[0.42, 0.42]} color="#c8c3bb" />
      </mesh>
      <mesh geometry={road.blue} receiveShadow>
        <meshStandardMaterial map={blue} />
      </mesh>
      <mesh geometry={road.curb} receiveShadow>
        <meshLambertMaterial color="#babcb9" />
      </mesh>
      <mesh geometry={road.face} receiveShadow>
        <meshLambertMaterial color="#5e6468" />
      </mesh>
      <mesh geometry={road.grass} receiveShadow>
        <CampusSurface id="grass_ground" color="#749648" repeat={[0.52, 0.52]} />
      </mesh>
      <mesh geometry={road.white}>
        <meshBasicMaterial color="#faf7e9" polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <SiteKit kit={bumps} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[rcx, 0.116, rcz]} receiveShadow>
        <ringGeometry args={[6.2, 14.2, 96]} />
        <CampusSurface id="asphalt_02" repeat={[4, 4]} color="#555a60" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[rcx, 0.132, rcz]}>
        <ringGeometry args={[6.44, 6.66, 96]} />
        <meshBasicMaterial color="#f2f2ee" />
      </mesh>
    </group>
  )
}
