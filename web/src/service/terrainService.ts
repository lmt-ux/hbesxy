import { sundialWalk } from '../scenes/centralAxis/sundialPlazaPlan'
import { postWalk } from '../config/postLane'
import { residenceGrade, residenceWalk } from '../config/residenceGrade'
import { dormTwoStairWalk } from '../config/dormCollisionPlan'
import { labEntranceWalk, canteenPortalWalk } from '../config/buildingCollisionPlan'
import { westCampusWalk } from '../config/westCampusCollisionPlan'
import { sportsGrade, sportsWalk } from '../config/sportsPlan'
import { charger, eastWalk, frontageHeight } from '../config/marketPlan'
import { libraryFloor, shoreGrade, waterfrontWalk } from '../config/axisLevels'
import { westGrade, westWalk } from '../config/westGrade'
import { zhijingOuterGrade } from '../config/zhijingOuter'
import { pavilionWalk } from '../config/libraryToCanteen'
import { canteenOuterWalk } from '../config/canteenOuter'
import { slope } from '../config/sitePlan'
import { descentCenterX, southCampusRoadGround, southCampusRoadWalk, eastGravelGround, eastGravelWalk, eastGateApronGround, eastGateApronWalk } from '../config/southCampusRoadPlan'
import { gymFrontageTerrainY, gymFrontageWalkY } from '../config/gymSouthFrontagePlan'
import { southCourtGround,southCourtWalk } from '../config/southCourtPlan'
import { medicalSouthWestGround, medicalSouthWestWalk } from '../config/medicalSouthWestPlan'
import { stadiumVergeGroundCut, stadiumVergeWalk } from '../scenes/eastCampus/stadiumPlazaApproachPlan'
// The southern terrace drops away behind the gym. Outside campus the ridges rise again.
export const terrainService = {
  // Keep paved surfaces separate from the earth mesh (no terrain poking through stairs).
  getWalkHeight(x: number, z: number, eyeY?: number): number {
    const southRoad=southCampusRoadWalk(x,z)
    if(southRoad!==undefined)return southRoad
    const gateApron=eastGateApronWalk(x,z)
    if(gateApron!==undefined)return gateApron
    const gravel=eastGravelWalk(x,z)
    if(gravel!==undefined)return gravel
    const court=southCourtWalk(x,z)
    if(court!==undefined)return court
    const medical=medicalSouthWestWalk(x,z)
    if(medical!==undefined)return medical
    const gymFront=gymFrontageWalkY(x,z)
    if(gymFront!==undefined)return gymFront
    const labEntrance=labEntranceWalk(x,z)
    if(labEntrance!==undefined)return labEntrance
    const canteenPortal=canteenPortalWalk(x,z)
    if(canteenPortal!==undefined)return canteenPortal
    const westCampus=westCampusWalk(x,z,eyeY)
    if(westCampus!==undefined)return westCampus
    const dial=sundialWalk(x,z)
    if(dial!==undefined)return dial
    const stadiumVerge=stadiumVergeWalk(x,z,(u,v)=>this.getHeight(u,v))
    if(stadiumVerge!==undefined) return stadiumVerge
    if (
      Math.abs(x - charger.x) <= charger.span / 2 + 1.2 &&
      Math.abs(z - charger.z) <= charger.depth / 2 + 0.65
    )
      return charger.ground
    if (x >= eastWalk.from && x <= eastWalk.to && Math.abs(z - eastWalk.z) <= eastWalk.width / 2) return 0.12
    const floor =
      frontageHeight(x, z, eyeY) ??
      postWalk(x, z, eyeY) ??
      canteenOuterWalk(x, z) ??
      dormTwoStairWalk(x,z,eyeY,(u,v)=>this.getHeight(u,v),residenceGrade(405,-145)+3.28) ??
      residenceWalk(x, z, eyeY) ??
      libraryFloor(x, z) ??
      waterfrontWalk(x, z) ??
      sportsWalk(x, z) ??
      pavilionWalk(x, z) ??
      zhijingOuterGrade(x, z)
    if (floor !== undefined) return floor
    if (x > 207 && x <= 247 && z > 28 && z < 84) return this.getHeight(x, z) + 0.12
    if (x >= -68 && x <= 207 && z >= 25 && z <= 122) return westWalk(x, z)
    if (x >= -68 && x <= 247 && z >= -220 && z <= 110) return westWalk(x, z)
    const ground = this.getHeight(x, z)
    if (x >= slope.x - 5.8 && x <= slope.x + 5.8 && z >= slope.bottom && z <= 211)
      return ground + (Math.abs(x - slope.x) < 4 ? 0.09 : 0.12)
    if (x >= 285 && x <= 343 && z >= -85 && z <= 44) return ground + 0.108
    if (x > 247 && z <= 115) return ground + 0.1
    return ground
  },
  getHeight(x: number, z: number): number {
    const dxWest = Math.max(0, -75 - x)
    const dxEast = Math.max(0, x - 660)
    const dx = Math.max(dxWest, dxEast)
    const dzNorth = Math.max(0, -345 - z)
    const dzSouth = Math.max(0, z - 305)
    const dz = Math.max(dzNorth, dzSouth)
    const distOutside = Math.hypot(dx, dz)
    const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
    const smooth = (t: number) => {
      const c = clamp01(t)
      return c * c * (3 - 2 * c)
    }
    const descent = clamp01((z - 115) / (slope.bottom - 115))
    const southFade = 1 - smooth((z - 274) / 22)
    // Narrow road-cut valley widening south of z=180 into the parking apron & 18栋 forecourt basin.
    const basinMix = smooth((z - 180) / 14)
    const blockWestCut = 318 + 8 * smooth((z - 222) / 18)
    const valleyX = z>=slope.top?descentCenterX(z):slope.x
    const valleyWest = (valleyX - 9.5) * (1 - basinMix) + blockWestCut * basinMix
    const valleyEast = (valleyX + 9.5) * (1 - basinMix) + 416 * basinMix
    const westWall = clamp01((x - (valleyWest - 14)) / 14)
    const eastWall = clamp01((valleyEast + 15 - x) / 15)
    const basin = smooth(Math.min(westWall, eastWall))
    const corridorDrop =
      slope.drop * descent * basin * southFade * Math.min(1, Math.max(0, (476 - x) / 30, (z - 130) / 40))
    // Gentle wooded hillsides rising outside the road cut & east/west flanks of the 18栋 valley.
    const flankMask = smooth((z - 122) / 18) * (1 - basin) * clamp01((472 - x) / 32) * southFade
    const flankRise = flankMask * (4.5 + 4.5 * smooth((Math.abs(x - valleyX) - 18) / 24))
    const grade =
      westGrade(x, z) + residenceGrade(x, z) + shoreGrade(x, z) + sportsGrade(x, z) - corridorDrop + flankRise
    if (distOutside <= 0.001) {
      const existing=southCourtGround(x,z,stadiumVergeGroundCut(x,z,grade))
      const medical=medicalSouthWestGround(x,z,existing)
      const front=gymFrontageTerrainY(x,z,medical)
      return eastGateApronGround(x,z,eastGravelGround(x,z,southCampusRoadGround(x,z,front)))
    }

    const ridge = Math.sin(x * 0.012) * Math.cos(z * 0.011) * 26 + Math.sin(x * 0.028 + z * 0.022) * 12 + 32
    const ramp = Math.min(1, distOutside / 150)
    return grade + ramp * ramp * Math.max(8, ridge + distOutside * 0.25)
  },
}
