import { DeliveryCab } from '../../../engine/components/DeliveryCab'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { courtFloor as y, parcelBay, serviceTruck } from '../../../config/courtProfile'
const fleet = new Parking(),
  k = fleet.pieces
const { face, z, opening } = parcelBay
const blue = '#194f9c'
const facade = (v: number, h: number, w: number, d: number, color: string, x = face, depth = 0.12) =>
  k.boxes.push([x, y + h, v, depth, d, w, color])
// The north/south halves of the podium stay solid. Recess the rolling
// shutters under the grey projection of 15, looking towards building 16.
k.walls.push([142.45, y + 1.49, z, 5.2, 3.08, 14, '#ddc9aa'])
for (const v of [-125, -120.8, -118.6, -114.76, -113]) facade(v, 1.58, 0.024, 3.09, '#af9678', 139.812, 0.022)
for (const h of [0.75, 1.53, 2.31]) facade(z, h, 13.97, 0.019, '#b29e84', 139.807, 0.022)
for (const v of [-121.47, opening]) {
  facade(v, 1.26, 3.04, 2.53, '#343839')
  for (const s of [-1, 1]) facade(v + s * 1.47, 1.23, 0.09, 2.51, '#737570', 139.54, 0.22)
  for (let j = 0; j < (v === opening ? 3 : 26); j++)
    facade(v, 2.397 - j * 0.091, 2.87, 0.084, '#b7b39c', 139.614, 0.06)
}
facade(opening, 2.879, 3.49, 0.721, blue, 139.51, 0.19)
facade(-119.08, 1.28, 0.537, 2.49, blue, 139.53, 0.14)
facade(-124.3, 1.41, 1.24, 1.58, '#b5b5ad', 139.543, 0.48)
for (const h of [1.06, 1.79]) fleet.round.push([139.292, y + h, -124.31, 0.072, 0.302, 0.247, '#52565f'])
for (let j = 0; j < 16; j++) facade(-124.31, 0.741 + j * 0.088, 1.135, 0.019, '#a2a39a', 139.206, 0.029)
for (const s of [-1, 1]) facade(-125.24 + s * 0.066, 1.74, 0.069, 3.48, '#cbb493', 139.64)
for (let j = 0; j < 5; j++) {
  const x = 138.5 - (j % 2) * 0.85,
    v = -117.87 - j * 0.944
  k.boxes.push([x, y + 0.25, v, 0.52, 0.43, 0.71, '#2463ac'])
  for (const h of [0.083, 0.461]) k.slab([x, v, 0.558, 0.774], '#4283bc', y + h, 0.036)
}
for (let i = 0; i < 17; i++) {
  const x = 132.2 + (i % 4) * 0.48,
    z = -122.06 + Math.floor(i / 4) * 0.438
  const height = 0.21 + 0.063 * (i % 4),
    angle = Math.sin(i) * 0.35
  k.boxes.push([
    x,
    y + height / 2,
    z,
    0.39,
    height,
    0.33,
    ['#caab7c', '#9a704a', '#ded5c7', '#b28960'][i % 4],
    angle,
  ])
  k.slab([x, z, 0.083, 0.335, angle], '#ede4cd', y + height + 0.003, 0.01)
}
const [tx, tz] = serviceTruck
function truck(dx: number, h: number, dz: number, w: number, height: number, d: number, color: string) {
  k.boxes.push([tx + dx, y + h, tz + dz, w, height, d, color])
}
truck(0, 0.584, 0, 6.21, 0.253, 1.89, '#262931')
truck(0.91, 1.98, 0, 4.57, 2.43, 2.137, '#34363b')
truck(3.205, 1.94, 0, 0.04, 2.18, 1.942, '#443931')
for (const h of [0.872, 1.604, 2.342]) truck(3.239, h, 0, 0.136, 0.061, 1.97, '#ad896b')
for (const s of [-1, 1]) {
  truck(0.81, 2.091, s * 1.079, 3.98, 1.284, 0.039, '#b5412b')
  truck(3.57, 1.99, s * 1.048, 0.858, 2.24, 0.068, '#e3dfd1')
  for (const h of [1.12, 2.75]) truck(3.48, h, s * 1.092, 0.46, 0.082, 0.059, '#313336')
}
export function ParcelStation() {
  return (
    <group name="parcel-station">
      <StreetParking layout={fleet} />
      <DeliveryCab variant="parcel" x={tx} y={y} z={tz} />
      <CampusSign
        position={[139.397, y + 2.867, opening]}
        rotation={[0, -Math.PI / 2, 0]}
        color="#fff"
        fontSize={0.375}
      >
        菜鸟驿站
      </CampusSign>
      <CampusSign
        position={[138.926, y + 3.323, -119.42]}
        rotation={[0, -Math.PI / 2, 0]}
        color="#f5dba2"
        fontSize={0.245}
      >
        快递服务
      </CampusSign>
      {[-1, 1].map((s) => (
        <CampusSign
          key={s}
          position={[tx + 0.81, y + 2.08, tz + s * 1.106]}
          rotation={[0, s > 0 ? 0 : Math.PI, 0]}
          fontSize={0.724}
          color="#fff"
        >
          货拉拉
        </CampusSign>
      ))}
    </group>
  )
}
