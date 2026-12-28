import { apartmentBay, bayLevel } from '../apartmentBay'
import { strip, surface } from '../../../service/landscapeGeometry'
import { CampusSurface } from '../../../engine/components/CampusSurface'

const { wallX, laneX, from, to } = apartmentBay
const apron = surface(
  [
    strip(
      [
        [wallX, from],
        [laneX, from],
      ],
      [
        [wallX, to],
        [laneX, to],
      ],
    ),
  ],
  (_x, z) => bayLevel(z),
  0.46,
)
const markings = surface(
  [
    strip(
      [
        [laneX - 0.16, from + 0.36],
        [laneX - 0.12, from + 0.36],
      ],
      [
        [laneX - 0.16, to - 0.73],
        [laneX - 0.12, to - 0.73],
      ],
    ),
  ],
  (_x, z) => bayLevel(z) + 0.008,
  0.48,
)

export function ApartmentRetainingFace() {
  return (
    <>
      <mesh geometry={apron} receiveShadow>
        <CampusSurface id="asphalt_02" color="#767b74" repeat={[0.28, 0.28]} />
      </mesh>
      <mesh geometry={markings} receiveShadow>
        <meshStandardMaterial color="#b69a4b" roughness={0.88} />
      </mesh>
    </>
  )
}
