// Run without starting the Vite server or rendering the campus.
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chdir } from 'node:process'
chdir(fileURLToPath(new URL('../', import.meta.url)))
const require = createRequire(import.meta.url)
// This independent fixture exposes real private west-campus Kit builders
// in an in-memory test bundle; it is not a production export.
await import('./westCampusCollision.mjs')
for (const name of [
  'quality.test',
  'westGate.test',
  'avenue.test',
  'northRoute.test',
  'postLane.test',
  'southWalk.test',
  'southCorridorVideo.test',
  'southDescentVideo.test',
  'southCourtVideo.test',
  'lakeGrade.test',
  'dormVideoCourt.test',
  'residenceGrade.test',
  'chongdeCorridor.test',
  'standWalk.test',
  'standCentralStair.test',
  'buildingCollision.test',
  'dormCollision.test',
  'lakeCollisionRoutes.test',
  'sportsCollision.test',
  'physicalEntityCollision.test',
  'marketWestEntryVideo.test',
  'boxPlazaGroundFacade.test',
  'boxPlazaGroundDetail.test',
  'boxPlazaInterior.test',
  'boxPlazaStair.test',
  'boxPlazaUpperVideo.test',
  'campus.test',
  'integration.test',
  'courtyard.test',
  'lakeSports.test',
  'summer.test',
  'lighting.test',
  'westSouth.test',
  'zhijingOuter.test',
  'libraryToCanteen.test',
  'canteenOuter.test',
  'areaReport',
]) {
  const { outputFiles } = buildSync({
    absWorkingDir: process.cwd(),
    entryPoints: ['tests/' + name + '.ts'],
    bundle: true,
    platform: 'node',
    write: false,
  })
  new Function('require', outputFiles[0].text)(require)
}
