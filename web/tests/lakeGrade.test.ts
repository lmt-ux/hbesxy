import assert from 'node:assert/strict'
import { landingY, northShelf, shoreGrade } from '../src/config/axisLevels'
import { southTurn, southJunction } from '../src/config/southTerrace'
import { dormConnector, gateSteps, gateTreads, linkSteps, northSteps, eastTrail } from '../src/config/lakePlan'
import { footway } from '../src/config/residenceGrade'
import { terrainService } from '../src/service/terrainService'
import { lakesideKit } from '../src/scenes/eastCampus/components/Lakeside'
import { waterfrontKit } from '../src/scenes/eastCampus/components/RuqinLakeAndPlaza'
import { residenceKit } from '../src/scenes/eastCampus/components/ResidenceTerraces'
import { TERRAIN_XS, TERRAIN_ZS } from '../src/scenes/environment/terrain/terrainGrid'

const near = (a: number, b: number) => assert(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)

// Check actual terrain triangles. Sampling the analytic profile alone misses
// grass cutting across a corner between adjacent mesh rows.
function interval(axis: number[], value: number) {
  const i = axis.findIndex(v => v > value)
  return [axis[i - 1], axis[i], (value - axis[i - 1]) / (axis[i] - axis[i - 1])]
}
function clearance(x: number, z: number, y: number) {
  const [a, b, u] = interval(TERRAIN_XS, x)
  const [c, d, v] = interval(TERRAIN_ZS, z)
  const ground = u + v <= 1
    ? (1 - u - v) * shoreGrade(a, c) + u * shoreGrade(b, c) + v * shoreGrade(a, d)
    : (u + v - 1) * shoreGrade(b, d) + (1 - u) * shoreGrade(a, d) + (1 - v) * shoreGrade(b, c)
  assert(y > ground, 'Terrain through paving at ' + x + ', ' + z)
}

for (const [color, count] of [
  ['#737679', gateTreads.length - 1],
  ['#707376', 2],
  ['#bebfb9', linkSteps.count],
  ['#c7c8c4', northSteps.count + 1],
  ['#c8c9c5', northSteps.count],
  ['#bcbdb7', 4 * northSteps.count + 1],
] as const) {
  const parts = lakesideKit.paving.filter(p => p[6] === color)
  assert.equal(parts.length, count)
  for (const [x, y, z, w, h, d] of parts) {
    for (const dx of [-0.49, 0, 0.49]) for (const dz of [-0.49, 0, 0.49]) {
      const px = x + dx * w, pz = z + dz * d
      near(walk(px, pz), y + h / 2)
      clearance(px, pz, y + h / 2)
    }
  }
}
for (const [x, , z, w, , d] of waterfrontKit.boxes) {
  if (x + w / 2 <= gateSteps.from || x - w / 2 >= gateSteps.to) continue
  assert(Math.abs(z - gateSteps.center) >= d / 2 + gateSteps.half, 'Wall across Block 13 stairs')
}
// The lake-facing doors sit on a lower terrace, independent of the inner court.
for (const stairs of [gateSteps, linkSteps]) {
  const { from, to, center } = stairs
  near(walk(from, center), landingY)
  near(walk(to, center) - landingY, 1.6)
  let previous = landingY
  for (let i = 1; i <= 100; i++) {
    const height = walk(from + (to - from) * i / 100, center)
    assert(height >= previous && height - previous < 0.17)
    previous = height
  }
}
for (let z = -81; z <= -33; z += 0.25) {
  const surface = walk(340, z)
  near(surface, shoreGrade(340, z) + footway)
  if (z >= -67) near(surface, landingY + 1.6)
  for (const x of [337.76, 340, 342.95]) clearance(x, z, surface)
}
near(walk(340, -81), footway)
near(walk(gateSteps.roadEnd, gateSteps.center), footway)
for (let x = gateSteps.to; x < gateSteps.roadEnd; x += 0.05) {
  const y = walk(x, gateSteps.center)
  near(y, shoreGrade(x, -24) + footway)
  near(y, shoreGrade(x, -28) + footway)
  clearance(x, gateSteps.center, y)
}
near(walk(330.25, northSteps.eastSouth + 0.01), northShelf)
for (let z = northSteps.eastSouth; z <= -66; z += 0.04) {
  for (const off of [-1.06, 0, 1.06]) {
    const x = eastTrail(z, off)
    near(shoreGrade(x, z) + 0.14, landingY)
    clearance(x, z, shoreGrade(x, z) + 0.114)
  }
}
// Check both curbs at the new junction and across the former gap beside Block 13.
for (let i = 0; i <= 100; i++) {
  const { start, end, left, width } = dormConnector
  const z = start + (end - start) * i / 100
  for (const x of [left + 0.01, left + width / 2, left + width - 0.01]) {
    near(walk(x, z), shoreGrade(x, z) + footway)
    clearance(x, z, walk(x, z))
  }
  for (const off of [-1.06, -0.78, 0, 0.78, 1.06]) {
    const [x, row] = southTurn(i / 100, off)
    clearance(x, row, shoreGrade(x, row) + 0.114)
    if (!i) near(x, eastTrail(southJunction.bend, off))
    if (i === 100) near(x, southJunction.right)
  }
}
for (const z of [48, 49.25, 51, 56]) near(shoreGrade(322.5, z), shoreGrade(343, z))
for (const center of [498, 592]) {
  const apron = residenceKit.routes.find(r => r.width > 16 && r.points[0][1] === -113.15 &&
    Math.abs(r.points[0][0] - center) < 32)
  assert(apron)
  for (const x of [center - 30, center, center + 30]) {
    for (const z of [-120, -114, -106]) near(residenceKit.height(x, z) + apron.lift, walk(x, z))
  }
}
console.log('PASS: Ruqin stairs, retaining wall openings, approach grades and dorm courtyard paving.')
