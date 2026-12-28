import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { courtFloor as y } from '../../../config/courtProfile'
import { AvenueSigns } from './AvenueSigns'
import { CourtAccess } from './CourtAccess'
import { ParcelStation } from './ParcelStation'
export const lowerParking = new Parking()
const lot = lowerParking,
  k = lot.pieces
// Looking down from the lawn: apron, stone spheres, narrow drive and 16.
k.roads.push([122.8, y - 0.076, -134.37, 4.8, 0.15, 35.26, '#45464b'])
k.roads.push([127.42, y - 0.075, -121.23, 9.42, 0.15, 8.5, '#696e71'])
k.pave([129.6, -143, 8.8, 28.1], '#cfcdc3', y)
k.pave([135.97, -121.49, 7.71, 9.65], '#c7c6bf', y)
k.pave([132.08, -128.41, 3.86, 13.76], '#c9c8c0', y + 0.004)
k.pave([116.37, -134, 8.06, 5.3], '#c7c5bd', y + 0.01)
k.pave([112.4, -134, 3.8, 42], '#cac8bf', y + 0.006)
k.pave([119.95, -134, 0.93, 42], '#dbd7ca', y + 0.005)
for (const x of [120.6, 125]) k.slab([x, -140, 0.098, 24], '#efeee6', y + 0.012, 0.024)
for (let j = 0; j < 16; j++)
  k.pave([116.9, -153.2 + j * 0.24, 6.97, 0.235], j % 2 ? '#969991' : '#cacbc3', y + 0.016)
for (const z of [-146.04, -131.35])
  for (let j = 1; j < 6; j++) k.slab([125.53 + j * 0.779, z, 0.043, 1.86], '#efbd47', y + 0.022, 0.012)
for (const z of [-144.44, -137.61]) k.slab([129.61, z, 8.71, 0.2], '#827e77', y + 0.012, 0.031)
for (const x of [120.27, 125.31])
  for (let i = 0; i < 12; i++) {
    const z = -146.5 + i * 1.477
    if (Math.abs(z + (x > 122 ? 141 : 134)) > 1.1) lot.bollard(x, y, z)
  }
for (const x of [132.66, 134.04]) lot.bollard(x, y, -125.72)
for (let j = 0; j < 10; j++) {
  k.slab([125.49 + 0.715 * j, -118.35, 0.044, 2.28], '#e2b445', y + 0.026, 0.043)
  if (j < 4) lot.scooter(125.87 + 0.715 * j, y, -118.35, Math.PI, j)
}
for (const h of [-119.51, -117.21]) k.slab([128.71, h, 6.51, 0.046], '#edb742', y + 0.023, 0.042)
for (const z of [-146.04, -131.35]) {
  for (let j = 0; j < 6; j++)
    lot.scooter(125.92 + j * 0.779, y + 0.02, z, Math.PI * (z < -139 ? 0 : 1), j + 3)
  k.slab([127.82, z, 4.72, 1.92], '#e0b753', y + 0.014, 0.035)
  k.slab([127.82, z, 4.58, 1.78], '#a9a9a2', y + 0.017, 0.024)
}
{
  const z = -128.02,
    len = 4.17
  k.slab([127.64, z, 4.67, len], '#566a38', y + 0.235, 0.238)
  for (let j = 0; j < 9; j++)
    k.foliage.push([125.84 + 0.43 * j, y + 0.411, z, 0.58, 0.42, len * 0.554, '#516337'])
  k.slab([130.11, z, 0.16, len], '#6c6f69', y + 0.027, 0.056)
}
k.boxes.push([128.69, y + 1.124, -125.54, 4.25, 2.25, 0.73, '#555967'])
k.slab([128.69, -125.54, 4.33, 0.846], '#aaa9a3', y + 2.3, 0.07)
for (const z of [-149, -143, -126, -119]) {
  k.slab([117.86, z, 0.18, 0.18], '#e8e4d6', y + 2.24, 2.36)
  for (let j = 0; j < 8; j++)
    k.foliage.push([
      117.86 + Math.sin(j) * 0.85,
      y + 2.95 + 0.46 * Math.sin(j * 3),
      z + Math.cos(j) * 0.85,
      1.27,
      1.47,
      1.13,
      j % 2 ? '#445831' : '#526638',
    ])
}
for (const z of [-144, -132, -126.1]) {
  k.boxes.push([130.32, y + 1.59, z, 0.081, 3.18, 0.081, '#26272b'])
  k.boxes.push([130.32, y + 3.32, z, 0.29, 0.38, 0.29, '#ded6bc'])
  k.slab([130.32, z, 0.39, 0.39], '#393736', y + 3.55, 0.083)
}
for (let i = 0; i < 36; i++)
  k.foliage.push([142 + i * 1.55, 0.62, -110.9, 1.15, 0.64, 0.85, i % 2 ? '#548039' : '#678644'])
export function NorthFrontage() {
  return (
    <group>
      <CourtAccess />
      <StreetParking layout={lot} />
      <ParcelStation />
      <AvenueSigns />
    </group>
  )
}
