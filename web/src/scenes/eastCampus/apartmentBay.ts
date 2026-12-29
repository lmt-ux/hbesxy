import { terrainService } from '../../service/terrainService'

// Original survey station grid is retained so unrelated terrain sampling and
// older reference helpers remain stable. The 00:18–25 and 00:22 reference
// show a continuous lawn here, not the previously inferred scooter-bay cut.
export const apartmentBay = { wallX: 444.72, laneX: 446.15, from: -124, to: -91.4 }
export const bayLevel = (z: number) => terrainService.getHeight(apartmentBay.laneX, z) + 0.12
// The old western retaining-face apron has been retired. Keep this scoped
// compatibility hook neutral so the photo-fitted grass slope is not recut.
export function apartmentBayCut(_x: number, _z: number, y: number) { return y }

