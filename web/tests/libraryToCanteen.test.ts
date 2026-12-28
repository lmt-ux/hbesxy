import assert from 'node:assert/strict'
import {
  foldedPavilion,
  northCourtyardDetails,
  pavilionBankCut,
  redMedallionCluster,
  roundaboutCornerLantern,
  steelTubeSculpture,
} from '../src/config/libraryToCanteen'
import { shore, shoreGrade } from '../src/config/axisLevels'
import { westTrail } from '../src/config/lakePlan'
import { terrainService } from '../src/service/terrainService'

// 1. Verify M-shaped folded double-gable pavilion sits flush beside westTrail at lake level facing east (+X)
assert.ok(foldedPavilion.peakHeight > foldedPavilion.valleyHeight, 'Folded M-roof peak must rise above central valley')
assert.ok(foldedPavilion.valleyHeight > foldedPavilion.sideHeight, 'Central valley must sit above side eaves')
assert.ok(Math.abs(foldedPavilion.yaw - Math.PI / 2) < 1e-4, 'Pavilion open front must face east (+X) toward Ruqin Lake')
const trailX = westTrail(foldedPavilion.center[1])
const trailY = shoreGrade(trailX, foldedPavilion.center[1]) + 0.114
assert.ok(
  trailX - foldedPavilion.center[0] > 2.2 && trailX - foldedPavilion.center[0] < 4.2,
  `Pavilion must sit directly alongside westTrail (${foldedPavilion.center[0]} vs ${trailX})`,
)
assert.ok(Math.abs(foldedPavilion.baseY - trailY) < 0.05, 'Pavilion floor must sit flush with lakeside westTrail')
assert.ok(
  pavilionBankCut(foldedPavilion.center[0], foldedPavilion.center[1], shoreGrade(foldedPavilion.center[0], foldedPavilion.center[1])) <
    foldedPavilion.baseY - 0.1,
  'Bank cutout must stay strictly below pavilion floor',
)
assert.ok(
  Math.abs(terrainService.getWalkHeight(foldedPavilion.center[0], foldedPavilion.center[1]) - foldedPavilion.baseY) < 0.05,
  'First-person walk height inside pavilion must stay flush with trail',
)

// 2. Verify stainless-steel tubular wave sculpture has all 4 staggered tiers (>100 tubes)
const totalTubes = steelTubeSculpture.tiers.reduce((sum, t) => sum + t.count, 0)
assert.equal(steelTubeSculpture.tiers.length, 4)
assert.ok(totalTubes >= 100, `Expected >= 100 vertical stainless tubes, got ${totalTubes}`)

// 3. Verify crimson cultural plaque cluster & north courtyard canopy
assert.ok(redMedallionCluster.slabs.length >= 6)
assert.ok(northCourtyardDetails.canopyWidth >= 12)
assert.equal(roundaboutCornerLantern.pos.length, 2)

console.log(
  `PASS: Library-to-Canteen zone (M-shaped pavilion + red-brick arch, ${totalTubes} stainless tubes, ${redMedallionCluster.slabs.length} crimson medallion totems & north courtyard canopy).`,
)
