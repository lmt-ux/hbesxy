import * as THREE from 'three'
import { cutSundialCorner } from '../../../config/sundialCorner'
import { zhijingOuterCut } from '../../../config/zhijingOuter'
import { pavilionBankCut } from '../../../config/libraryToCanteen'
import { terrainService } from '../../../service/terrainService'
import { apartmentBayCut } from '../../eastCampus/apartmentBay'
import { transferStationTerrain } from '../../eastCampus/transferStationPlan'
import { TERRAIN_XS, TERRAIN_ZS } from './terrainGrid'

/**
 * Base terrain and distant Enshi mountain backdrop, with per-vertex tint for
 * lawns, wooded hollows, plowed earth and clay embankments.
 */
export function buildTerrainGeometry() {
  const xs = TERRAIN_XS
  const zs = TERRAIN_ZS
  const geom = new THREE.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1)
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, xs[i % xs.length], 0, zs[Math.floor(i / xs.length)])
  const colors: number[] = []
  const cCampus = new THREE.Color('#4a7333')
  const meadow = new THREE.Color('#58813c')
  const gardenLawn = new THREE.Color('#5a7a3a')
  const cHillLow = new THREE.Color('#4a7539')
  const cHillHigh = new THREE.Color('#365f38')
  const cForest = new THREE.Color('#2b5030')
  const cSunlit = new THREE.Color('#6a9446')
  const cRedEarth = new THREE.Color('#8a4a28')
  const cClay = new THREE.Color('#94431f')
  const tmp = new THREE.Color()

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    // Preserve all surveyed surfaces. Lower only the procedural western
    // foothills so the low key light clears the skyline along the avenue.
    const outside = Math.min(1, Math.max(0, (-x - 85) / 90))
    const ridge = 1 - outside * (0.52 + 0.15 * Math.cos((z + 43) * 0.021))
    const undulation =
      Math.sin(x * 0.086 + z * 0.044) * 2.8 +
      Math.cos(x * 0.16 - z * 0.124) * 1.65 +
      Math.sin(z * 0.24 + x * 0.17) * 0.68
    const h = terrainService.getHeight(x, z) * ridge + outside * undulation
    // Leave clearance under the textured lawn where the two slopes meet.
    const underLawn = Math.min(x - 81, 89.3 - x, -109 - z, z + 151)
    pos.setY(
      i,
      pavilionBankCut(
        x,
        z,
        cutSundialCorner(x, z, zhijingOuterCut(x, z, transferStationTerrain(x, z, apartmentBayCut(x, z, h)))),
      ) -
        Math.max(0, Math.min(1, underLawn)) * 0.085,
    )

    const wave =
      Math.sin(x * 0.031 + z * 0.017) * Math.sin(x * 0.014 - z * 0.027) +
      0.6 * Math.sin(x * 0.071 + z * 0.053 + 1.3) +
      0.35 * Math.sin(x * 0.19 - z * 0.16)
    if (h < 0.3) tmp.copy(cCampus).multiplyScalar(0.94 + 0.07 * Math.sin(x * 0.045 + z * 0.032))
    else if (h < 35) {
      tmp.copy(cHillLow).lerp(cHillHigh, h / 35)
      // Sunlit clearings against dark wooded hollows give the ridge depth.
      tmp.lerp(cSunlit, Math.max(0, wave) * 0.32)
      tmp.lerp(cForest, Math.min(0.62, Math.max(0, -wave) * 0.62))
    } else tmp.copy(cHillHigh)
    const verge = Math.min(x - 82, 258 - x, -z - 138, z + 190)
    if (verge > 0) tmp.lerp(meadow, Math.min(1, verge / 8) * (0.77 + 0.15 * Math.sin(x * 0.8 + z * 0.5)))
    const garden = Math.min(x - 261, 306 - x, z + 88, -z - 48)
    if (garden > 0) tmp.lerp(gardenLawn, Math.min(1, garden / 5) * (0.76 + 0.1 * Math.sin(x * 1.2 + z)))
    const grass = Math.min(x - 282, 323 - x, z - 40, 85 - z)
    if (grass > 0) tmp.lerp(meadow, Math.min(1, grass / 5) * (0.72 + 0.11 * Math.sin(x * 1.9 + z)))
    // Patchy winter lawn west of the grandstand stairs (reference image / 211700)
    const standLawn = Math.min(x - 452, 483 - x, z + 40, 32 - z)
    if (standLawn > 0) {
      const patch = 0.5 + 0.5 * Math.sin(x * 0.73 + z * 0.41)
      tmp.lerp(new THREE.Color(patch > 0.62 ? '#8a7a42' : '#6d7a3c'), Math.min(1, standLawn / 3) * 0.55)
    }
    // Plowed red-brown earth field south of Zhishan rear road (reference image/150115)
    const plowed = Math.min(x - 95.5, 189 - x, z - 92.2, 108.6 - z)
    if (plowed > 0) tmp.lerp(cRedEarth, Math.min(1, plowed / 1.5))
    // Driving school red-clay embankment & unpaved soil islands (reference image/150256)
    const clay = Math.min(x - 18, 95 - x, z - 112, 125 - z)
    if (clay > 0) tmp.lerp(cClay, Math.min(1, clay / 2.2))
    const driveSoil = Math.min(x - 24, 94 - x, z - 87.8, 114 - z)
    if (driveSoil > 0) tmp.lerp(cClay, Math.min(0.85, driveSoil / 2.5))
    colors.push(tmp.r, tmp.g, tmp.b)
  }

  const uv = geom.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), -pos.getZ(i))
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  return geom
}

// Partition after computing normals. Adjacent tiles then share exactly the same
// heights, UVs and edge normals, including the nonuniform survey breakpoints.
export function buildTerrainTiles() {
  const source = buildTerrainGeometry()
  const cols = TERRAIN_XS.length
  const rows = TERRAIN_ZS.length
  const tiles: THREE.BufferGeometry[] = []
  const stride = 84
  for (let z = 0; z < rows - 1; z += stride) {
    for (let x = 0; x < cols - 1; x += stride) {
      const w = Math.min(stride, cols - x - 1),
        h = Math.min(stride, rows - z - 1)
      const tile = new THREE.PlaneGeometry(1, 1, w, h)
      for (const [key, attribute] of Object.entries(source.attributes)) {
        const n = attribute.itemSize,
          line = (w + 1) * n
        const data = new Float32Array(line * (h + 1))
        for (let j = 0; j <= h; j++) {
          const start = ((z + j) * cols + x) * n
          data.set(attribute.array.subarray(start, start + line), j * line)
        }
        tile.setAttribute(key, new THREE.BufferAttribute(data, n))
      }
      tiles.push(tile)
    }
  }
  source.dispose()
  return tiles
}
