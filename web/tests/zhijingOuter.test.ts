import assert from 'node:assert/strict'
import {
  outerCurvedWalks,
  outerDisplayTotems,
  outerLightColumns,
  partyHistoryWall,
  telecomStation,
  zhijingEastRoad,
  zhijingOuterCut,
  zhijingOuterGrade,
} from '../src/config/zhijingOuter'
import { terrainService } from '../src/service/terrainService'

// 1. Verify sunken 10-step entrance stair drops cleanly by -1.55 m from east road curb to Zhijing 1F apron
const topY = terrainService.getWalkHeight(zhijingEastRoad.stairTopX, zhijingEastRoad.stairZ)
const footY = terrainService.getWalkHeight(zhijingEastRoad.stairFootX, zhijingEastRoad.stairZ)
assert.ok(Math.abs(topY - 0.15) < 1e-4, `Expected stair top ~0.15m, got ${topY}`)
assert.ok(Math.abs(footY - (0.15 + zhijingEastRoad.sunkenDrop)) < 1e-4, `Expected stair foot ~-1.40m, got ${footY}`)
assert.ok(topY - footY > 1.5, 'Stair drop must exceed 1.5 m across 10 granite steps')

// Verify monotonic ascent from bottom landing up to road curb across all 10 steps
for (let i = 0; i < 20; i++) {
  const x0 = zhijingEastRoad.stairFootX + ((zhijingEastRoad.stairTopX - zhijingEastRoad.stairFootX) * i) / 20
  const x1 = zhijingEastRoad.stairFootX + ((zhijingEastRoad.stairTopX - zhijingEastRoad.stairFootX) * (i + 1)) / 20
  assert.ok(
    terrainService.getWalkHeight(x1, zhijingEastRoad.stairZ) >= terrainService.getWalkHeight(x0, zhijingEastRoad.stairZ) - 1e-6,
    '10-step stair walk height must be monotonic',
  )
}

// 2. Verify convex rolling grass embankment profile (Photo 16): midpoint sits higher than linear midpoint
const midX = (zhijingEastRoad.bermWestX + zhijingEastRoad.bermEastX) / 2
const midY = zhijingOuterGrade(midX, -56)!
const linearMid = 0.15 + zhijingEastRoad.sunkenDrop * 0.5
assert.ok(midY > linearMid + 0.1, `Expected convex grass shoulder > linear mid (${midY} vs ${linearMid})`)

// 3. Verify terrain cutout sits strictly below the sunken stair & apron so base grass never pokes through
const cutFoot = zhijingOuterCut(zhijingEastRoad.stairFootX, zhijingEastRoad.stairZ, 0)
assert.ok(cutFoot < footY - 0.05, `Terrain cutout ${cutFoot} must clear sunken landing ${footY}`)

// 4. Verify key architectural elements are present and cleanly positioned
assert.equal(outerCurvedWalks.length, 2)
assert.equal(outerDisplayTotems.length, 4)
assert.ok(outerLightColumns.length >= 1)
assert.ok(partyHistoryWall.length >= 16)
assert.ok(
  partyHistoryWall.center[0] >= 234 && partyHistoryWall.center[1] <= -50 && partyHistoryWall.yaw > 0.3,
  'Party History wall must sit angled along the NW Annex diagonal plaza edge',
)
assert.equal(telecomStation.towerPos[0], 211)

console.log(
  `PASS: Zhijing outer zone (10-step drop ${(topY - footY).toFixed(2)} m, convex berm shoulder, terrain cutout, Party History wall, curved totems & telecom station).`,
)
