import assert from 'node:assert/strict'
import { southBasin, terraceLevels, terraceSeats } from '../src/config/southTerrace'
import { eastTrail, onDeck, section, southTip } from '../src/config/lakePlan'
import { southPhotos } from '../src/config/southPhotos'
import { shore, shoreGrade } from '../src/config/axisLevels'
import { terrainService } from '../src/service/terrainService'
import { CENTRAL_AXIS_COLLIDERS } from '../src/scenes/centralAxis/centralAxis.config'
import { EAST_CAMPUS_COLLIDERS } from '../src/scenes/eastCampus/eastCampus.config'
import { metresPerUnit } from '../src/config/planScale'
const clear = (x: number, z: number) =>
  ![...EAST_CAMPUS_COLLIDERS, ...CENTRAL_AXIS_COLLIDERS].some(
    (b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ,
  )
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
assert.equal(southPhotos.length, 58)
for (const [
  index,
  {
    eye: [x, h, z],
    target,
    fov,
  },
] of southPhotos.entries()) {
  assert(clear(x, z), 'Obstructed camera ' + (index + 1))
  assert(target.every(Number.isFinite) && Math.abs(h - walk(x, z) - 1.64) < 0.001 && fov > 0)
}
const survey = [
  [319, 73],
  [316, 73],
  [313, 71],
  [311, 68.4],
  [305.5, 61],
  [301, 54],
  [298.5, 49],
  [297.5, 46],
  [297, 44],
  [296.9, 41.7],
]
let length = 0,
  previous = shoreGrade(319, 73)
for (let i = 1; i < survey.length; i++) {
  const [x, z] = survey[i - 1],
    [u, v] = survey[i]
  const distance = Math.hypot(u - x, v - z) * metresPerUnit
  length += distance
  for (let j = 1; j <= 50; j++) {
    const a = x + ((u - x) * j) / 50,
      b = z + ((v - z) * j) / 50,
      y = shoreGrade(a, b)
    assert(
      y <= previous + 0.00001 && previous - y < (distance * 0.18) / 50,
      'Invalid grade at ' + a + ',' + b,
    )
    assert(clear(a, b))
    assert(Math.abs(walk(a, b) - y - 0.12) < 0.025)
    previous = y
  }
}
assert(Math.abs(previous - shore.level) < 0.001)
// This walk descends from the local zero to the lake. Test its shoulder,
// toe and crossfall as fractions of the section, not the obsolete -4m excavation.
const relief = -shore.level
assert(shoreGrade(311, 68.4) < -0.09*relief && shoreGrade(301, 54) < -0.69*relief)
assert(shoreGrade(309, 55) > shoreGrade(302, 55) + 0.28*relief)
for (const centre of [235, 277]) {
  for (let j = -90; j <= 90; j++) assert(clear(centre + j / 10, 38))
  assert(Math.abs(walk(centre, 38) - shore.level - 0.54) < 0.001)
}
assert(!clear(313, 30.7) && clear(319, 30.7))
// The ring opens south. Walking due east must hit water, even on a row
// where the neck and the terrace both project over the lake.
for (const [x, z] of [[316.5, 30.7], [315, 33], [311.6, 33]]) {
  assert(!clear(x, z) && !onDeck(x, z), 'Open water at ' + x + ',' + z)
}
for (const [x, z] of [[313, 32.7], [313, 33.5], [313, 34.6], [315, 34.45], [317, 34],
  [318.5, 32], [319, 30.7], [320, 26], [321.25, 20]]) {
  assert(clear(x, z) && onDeck(x, z), 'Blocked terrace at ' + x + ',' + z)
  assert(Math.abs(walk(x, z) - shore.level - terraceLevels[0].height) < 1e-5)
}
for (const [index, x] of [323, 323.6, 324.12].entries()) {
  assert(Math.abs(walk(x, 23) - shore.level - terraceLevels[index].height) < 1e-5)
}
for (let z = 13; z <= 41.8; z += 0.125) {
  assert(clear(eastTrail(z), z), 'Blocked curved shore path at ' + z)
  if (z <= southTip) assert(shoreGrade(section(z, 2), z) < shore.water)
  if (z >= 18.6 && z <= 36.5) {
    const curb = eastTrail(z, -1.06)
    const pathY = shoreGrade(curb, z) + 0.114
    assert(Math.abs(pathY - walk(curb - 0.02, z)) < 0.01, 'High step at ' + z)
  }
}
for (const seat of terraceSeats) {
  const inward = (southBasin.x - seat.x) * Math.sin(seat.yaw) + (southBasin.z - seat.z) * Math.cos(seat.yaw)
  assert(inward > 0 && onDeck(seat.x, seat.z) && !clear(seat.x, seat.z))
}
console.log(
  'PASS: 57 survey views, grating camera, both doorways, basin and descent (' +
    length.toFixed(1) +
    ' m, ' +
    (-previous).toFixed(2) +
    ' m drop).',
)
