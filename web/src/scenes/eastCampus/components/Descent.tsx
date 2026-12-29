import * as THREE from 'three'
import { useMemo } from 'react'
import { ParkedCars } from '../../../engine/components/ParkedCar'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, Plant } from '../../../engine/components/TreeStand'
import { block18, slope } from '../../../config/sitePlan'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { terrainService } from '../../../service/terrainService'
import { textureService } from '../../../service/textureService'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { strip,surface } from '../../../service/landscapeGeometry'
import { descentTop,descentCurveEnd,descentCenterX,descentRoadHalfAt,descentWalkHalfAt,descentRoadY,descentFootY,descentOffsetX } from '../../../config/southCampusRoadPlan'

const { x: slopeX, bottom, drop } = slope
const shelterParking = new Parking()

// The new upper descent is a single curved surface. Its lower end exactly
// matches the old x383 road and the original gantry and basin remain intact.
const sampleZ=(a:number,b:number,step=.4)=>{
 const n=Math.max(1,Math.ceil((b-a)/step));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}
const zs=sampleZ(descentTop,descentCurveEnd)
const roadStrip=(a:number,b:number,left:(z:number)=>number,right:(z:number)=>number)=>{
 const z=sampleZ(a,b)
 return strip(z.map(v=>[left(v),v]),z.map(v=>[right(v),v]))
}
export const upperDescentRoad=surface([strip(zs.map(z=>[descentCenterX(z)-descentRoadHalfAt(z),z]),zs.map(z=>[descentCenterX(z)+descentRoadHalfAt(z),z]))],(_,z)=>descentRoadY(z),.45)
export const upperDescentWalk=surface([
 strip(zs.map(z=>[descentCenterX(z)-descentWalkHalfAt(z),z]),zs.map(z=>[descentCenterX(z)-descentRoadHalfAt(z),z])),
 strip(zs.map(z=>[descentCenterX(z)+descentRoadHalfAt(z),z]),zs.map(z=>[descentCenterX(z)+descentWalkHalfAt(z),z])),
],descentFootY,.5)
const paint=[]
for(const side of [-1,1]){
 paint.push(roadStrip(descentTop+3.8,descentCurveEnd,z=>descentOffsetX(z,side*3.55)-.065,z=>descentOffsetX(z,side*3.55)+.065))
}
for(let z=122.2;z<descentCurveEnd;z+=5.2){
 paint.push(roadStrip(z,Math.min(z+2.3,descentCurveEnd),u=>descentCenterX(u)-.065,u=>descentCenterX(u)+.065))
}
for(let u=-3;u<=3;u+=.75)paint.push(roadStrip(150.9,153.1,z=>descentOffsetX(z,u)-.18,z=>descentOffsetX(z,u)+.18))
const upperDescentMarkings=surface(paint,(_,z)=>descentRoadY(z)+.016,.22)
function buildRoadAndEnvironment() {
  const k = new Kit()
  const braceTrees: Plant[] = []

  // Keep the original lower descent geometry, with no old straight road
  // beneath the new x403 upper tee and curve.
  k.path([[slopeX,descentCurveEnd],[slopeX,bottom],[slopeX,211]],7.8)
  for (const s of [-1, 1]) {
    k.path([[slopeX+s*3.55,descentCurveEnd],[slopeX+s*3.55,bottom],[slopeX+s*3.55,206]],.13,'#efede5',.115)
    k.path([[slopeX+s*4.85,descentCurveEnd],[slopeX+s*4.85,bottom],[slopeX+s*4.85,211]],1.8,'#dad7ce',.12)
  }
  for (let z=117;z<bottom+6;z+=5.2) if(z>=descentCurveEnd)
    k.path([[slopeX,z],[slopeX,Math.min(z+2.3,bottom+6)]],.13,'#efede5',.125)
  for (const cz of [197]) {
    const cy=terrainService.getHeight(slopeX,cz)+.13
    for(let u=-3;u<=3;u+=.75)k.slab([slopeX+u,cz,.36,2.2],'#f2f0e8',cy,.025)
  }

  // 2. Overhead Traffic & Speed-Camera Gantry across the road at z = 166 (Photo 4)
  const gy = terrainService.getHeight(slopeX, 166)
  for (const side of [-1, 1]) {
    k.boxes.push([slopeX + side * 4.75, gy + 2.85, 166, 0.22, 5.7, 0.22, '#e4e4de'])
  }
  k.boxes.push([slopeX, gy + 5.65, 166, 9.8, 0.24, 0.22, '#e4e4de'])
  k.boxes.push([slopeX - 1.5, gy + 5.55, 165.8, 1.35, 0.82, 0.12, '#1f6c48'])
  k.boxes.push([slopeX + 1.1, gy + 5.42, 165.72, 0.26, 0.26, 0.42, '#2d3236'])
  k.boxes.push([slopeX + 2.3, gy + 5.42, 165.72, 0.26, 0.26, 0.42, '#2d3236'])

  // 3. Slender black garden lamps & 3-pole wooden braced verge trees (Photo 3 & 4)
  for (const side of [-1, 1]) {
    for (let z = 121; z < bottom + 8; z += 16) {
      const lx = z>=descentCurveEnd?slopeX+side*5.6:descentCenterX(z)+side*Math.max(descentWalkHalfAt(z)+.25,Math.abs(descentOffsetX(z,5.6)-descentCenterX(z)))
      const ly = terrainService.getHeight(lx, z)
      k.boxes.push(
        [lx, ly + 1.65, z, 0.11, 3.3, 0.11, '#262a2d'],
        [lx, ly + 3.44, z, 0.27, 0.34, 0.27, '#f7eac8'],
        [lx, ly + 3.63, z, 0.4, 0.06, 0.4, '#24282b'],
      )
    }
    for (let z = 122; z <= 198; z += 11) {
      const tx = z>=descentCurveEnd?slopeX+side*6.55:descentCenterX(z)+side*Math.max(descentWalkHalfAt(z)+.55,Math.abs(descentOffsetX(z,6.55)-descentCenterX(z)))
      const ty = terrainService.getHeight(tx, z)
      braceTrees.push([tx, ty, z, 6.6 + (z % 2), 4.4, z])
      // Pale burlap trunk wrap + 3-pole angled timber stakes
      k.boxes.push([tx, ty + 0.85, z, 0.22, 1.7, 0.22, '#bda279'])
      for (let p = 0; p < 3; p++) {
        const ang = (p * Math.PI * 2) / 3 + side * 0.4
        const sx = tx + Math.cos(ang) * 0.45
        const sz = z + Math.sin(ang) * 0.45
        const inwardYaw = Math.atan2(tx - sx, z - sz)
        k.boxes.push([sx, ty + 0.72, sz, 0.075, 1.65, 0.075, '#72583d', inwardYaw, 0.42])
      }
    }
  }

  // Left-slope black iron benches facing the downhill avenue (Photo 4)
  for (const bz of [148, 174]) {
    const bx = descentOffsetX(bz,7.9)
    const by = terrainService.getHeight(bx, bz)
    k.solid([bx, bz, 0.55, 1.8], by, 1)
    k.boxes.push(
      [bx, by + 0.42, bz, 0.52, 0.06, 1.8, '#2b3033'],
      [bx + 0.23, by + 0.72, bz, 0.06, 0.52, 1.8, '#24282b'],
    )
  }

  // 4. Dark metallic security fence running along both hillside shoulders (Photo 3 & 4)
  for (const side of [-1, 1]) {
    for (let z = 124; z <= 192; z += 4) {
      const fx = descentOffsetX(z,side*10.6), nextX=descentOffsetX(z+4,side*10.6)
      const fy = terrainService.getHeight(fx, z)
      const fyNext = terrainService.getHeight(nextX, z + 4)
      k.boxes.push([fx, fy + 0.85, z, 0.07, 1.7, 0.07, '#222927'])
      if (z < 192) {
        const horizontal=Math.hypot(nextX-fx,4)
        const len = Math.hypot(horizontal, fyNext - fy)
        const pitch = -Math.atan2(fyNext - fy, horizontal)
        const yaw=Math.atan2(nextX-fx,4)
        k.boxes.push([(fx+nextX)/2, (fy + fyNext) / 2 + 1.55, z + 2, 0.045, 0.05, len, '#262e2c', yaw, pitch])
        k.boxes.push([(fx+nextX)/2, (fy + fyNext) / 2 + 0.85, z + 2, 0.045, 0.05, len, '#262e2c', yaw, pitch])
      }
    }
  }

  // 5. Electric scooter parking row tucked at slope base right (x = 368..376, z = 186..198, Photo 3)
  const scooterColors = ['#d8e2e6', '#3d586b', '#bf4b41', '#ecebe4', '#4e6c5a']
  // The first six stalls are still on the incline. Follow it down to
  // the level apron so the tyres and canopy have the same clearance.
  const pad = (z: number) => terrainService.getHeight(373.6, z) + 0.08
  for (const [from, to] of [[185.75, bottom], [bottom, 198.25]]) {
    const dy = pad(from) - pad(to)
    const pitch = Math.atan2(dy, to - from)
    k.paving.push([372.5, (pad(from) + pad(to)) / 2 - 0.08 * Math.cos(pitch),
      (from + to) / 2 - 0.08 * Math.sin(pitch), 6.2, 0.16, Math.hypot(to - from, dy), '#cbc9c0', 0, pitch])
  }
  const roofFall = pad(185.5) - pad(198.5)
  const roofY = (z: number) => pad(185.5) + 2.47 - (z - 185.5) * roofFall / 13
  k.boxes.push([372.5, roofY(192) - 0.06, 192, 6.8, 0.12, Math.hypot(13, roofFall),
    '#3e4a54', 0, Math.atan2(roofFall, 13)])
  for (const sz of [186.5, 192, 197.5]) {
    k.boxes.push([370.2, (roofY(sz) + pad(sz)) / 2 - 0.05, sz,
      0.11, roofY(sz) - pad(sz), 0.11, '#32383e'])
  }
  for (let i = 0; i < 8; i++) {
    const sz = 187 + i * 1.45
    // Park on the aisle side of the existing fence at x = 372.4.
    shelterParking.scooter(373.6, pad(sz), sz, -Math.PI / 2, i, scooterColors[i % scooterColors.length])
  }

  // 6. West Parking Apron (Photo 1 & 19_ortho, flush on -drop)
  k.slab([344, 207, 49, 23], '#d8d7ce', -drop + 0.08, 0.18)
  k.path(
    [
      [366, 206],
      [383, 206],
    ],
    7,
  )
  for (let i = 0; i < 17; i++) k.slab([322 + i * 2.7, 200, 0.13, 5], '#fffdf5', -drop + 0.12, 0.02)

  // 7. Curved perimeter loop road around the sculpted Block 18 forecourt (19_ortho)
  k.path(
    [
      [383, 211],
      [345, 220],
      [335, 228],
      [337, 245],
      [348, 251],
      [392, 247],
      [409, 229],
      [396, 216],
      [383, 211],
    ],
    6.2,
  )

  // Trees around the forecourt loop and hills outside the cut (keeps front sightlines clean)
  k.row([324, 224], [331, 247], 4, 1.8)
  k.row([338, 276], [368, 276], 5, 2.0)
  for (const [tx, tz] of [
    [354, 229],
    [379, 222],
    [373, 239],
    [393, 226],
  ]) {
    braceTrees.push([tx, -drop + 0.25, tz, 5.4, 3.6, tz])
  }

  return { k, braceTrees }
}

/**
 * 3-island contoured garden plaza + granite walkways inside the Block 18 loop (Photo 1 & 19_ortho).
 */
function buildForecourtPlazas() {
  const mkShape = (pts: [number, number][], topY: number, thick: number) => {
    const s = new THREE.Shape()
    const n = pts.length
    for (let i = 0; i < n; i++) {
      const [px, pz] = pts[i]
      const [nx, nz] = pts[(i + 1) % n]
      const [mx, mz] = [(px + nx) / 2, (pz + nz) / 2]
      if (i === 0) {
        const [lx, lz] = pts[n - 1]
        s.moveTo((lx + px) / 2, -(lz + pz) / 2)
      }
      s.quadraticCurveTo(px, -pz, mx, -mz)
    }
    s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 16 })
      .rotateX(-Math.PI / 2)
      .translate(0, topY - thick, 0)
  }

  // Main pale granite pedestrian plaza island spanning inside the loop + wide entrance apron
  const outerApron = mkShape(
    [
      [340, 223],
      [352, 218],
      [379, 213],
      [396, 219],
      [405, 230],
      [394, 244],
      [366, 249],
      [343, 247],
      [338, 235],
    ],
    -drop + 0.14,
    0.16,
  )

  // Three crisp rounded lawn islands separated by clean granite walkways (matching 19_ortho & Photo 1)
  const leftIsland = mkShape(
    [
      [343, 225],
      [356, 221],
      [363, 226],
      [358, 243],
      [344, 242],
      [341, 233],
    ],
    -drop + 0.27,
    0.14,
  )
  const topRightIsland = mkShape(
    [
      [366, 220],
      [382, 217],
      [394, 223],
      [382, 230],
      [368, 227],
    ],
    -drop + 0.27,
    0.14,
  )
  const botRightIsland = mkShape(
    [
      [367, 232],
      [385, 234],
      [398, 231],
      [392, 240],
      [372, 244],
      [363, 242],
    ],
    -drop + 0.27,
    0.14,
  )

  return { outerApron, leftIsland, topRightIsland, botRightIsland }
}

/**
 * Curved multi-tier white concrete lattice retaining wall cradling the West bluff (Photo 1 right & Photo 3 right)
 * plus hillcrest power pylon silhouette.
 */
function buildSlopeLatticeWall() {
  const k = new Kit()
  const cx = 311.5
  const cz = 247.5
  const tiers = 5
  const spanA0 = -0.78
  const spanA1 = 0.62
  const segs = 12

  for (let t = 0; t < tiers; t++) {
    const r = 17.5 - t * 2.05
    const y = -drop + 0.55 + t * 2.25
    const nextR = 17.5 - (t + 1) * 2.05
    const nextY = -drop + 0.55 + (t + 1) * 2.25

    for (let i = 0; i < segs; i++) {
      const a0 = spanA0 + ((spanA1 - spanA0) * i) / segs
      const a1 = spanA0 + ((spanA1 - spanA0) * (i + 1)) / segs
      const am = (a0 + a1) / 2
      const x0 = cx + Math.cos(a0) * r
      const z0 = cz + Math.sin(a0) * r
      const x1 = cx + Math.cos(a1) * r
      const z1 = cz + Math.sin(a1) * r
      const xm = (x0 + x1) / 2
      const zm = (z0 + z1) / 2
      const chord = Math.hypot(x1 - x0, z1 - z0) + 0.14
      const yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2

      // Horizontal curved concrete lattice rib beam
      k.boxes.push([xm, y, zm, chord, 0.34, 0.56, '#dcdad3', yaw])

      // Gravel/earth sloped infill panel + radial vertical rib climbing up to next tier
      if (t < tiers - 1) {
        const upX = cx + Math.cos(am) * nextR
        const upZ = cz + Math.sin(am) * nextR
        const dH = Math.hypot(upX - (cx + Math.cos(am) * r), upZ - (cz + Math.sin(am) * r))
        const dV = nextY - y
        const slopeLen = Math.hypot(dH, dV) + 0.18
        const radialYaw = Math.atan2(upX - xm, upZ - zm)
        const pitch = -Math.atan2(dV, dH)
        k.boxes.push([
          (xm + upX) / 2,
          (y + nextY) / 2 - 0.15,
          (zm + upZ) / 2,
          chord,
          0.45,
          slopeLen,
          '#787066',
          radialYaw,
          pitch,
        ])
        const ribUpX = cx + Math.cos(a0) * nextR
        const ribUpZ = cz + Math.sin(a0) * nextR
        const ribYaw = Math.atan2(ribUpX - x0, ribUpZ - z0)
        k.boxes.push([
          (x0 + ribUpX) / 2,
          (y + nextY) / 2,
          (z0 + ribUpZ) / 2,
          0.34,
          0.38,
          slopeLen,
          '#dcdad3',
          ribYaw,
          pitch,
        ])
      }
    }
  }

  // Steel lattice high-voltage pylon silhouette above the West hill crest (Photo 1 right)
  const px = 307
  const pz = 250
  const py = Math.max(terrainService.getHeight(px, pz), -drop + 10.5)
  for (const dx of [-1.2, 1.2]) {
    for (const dz of [-1.2, 1.2]) {
      k.boxes.push([px + dx * 0.55, py + 7.5, pz + dz * 0.55, 0.15, 15, 0.15, '#596066'])
    }
  }
  for (const cy of [4.5, 9.2, 13.6]) {
    k.boxes.push([px, py + cy, pz, cy > 11 ? 5.2 : 2.8, 0.16, 0.18, '#596066'])
  }
  k.boxes.push([px, py + 11.4, pz, 4.4, 0.14, 0.16, '#596066'])

  return k
}

const roadData = buildRoadAndEnvironment()
const gardenGeo = buildForecourtPlazas()
const latticeWallKit = buildSlopeLatticeWall()

const cars = [0, 3, 4, 10, 13].map((slot, i) => ({
  x: 322 + (slot + 0.5) * 2.7,
  y: -drop + 0.109,
  z: 200,
  yaw: i % 2 ? Math.PI : 0,
  color: ['#ece7df', '#5a6471', '#2d5067', '#efefed', '#993331'][i],
}))

export function Descent({
  night,
  selectRoad,
  selectBuilding,
}: {
  night: boolean
  selectRoad: () => void
  selectBuilding: () => void
}) {
  const kit = useMemo(() => {
    const k = new Kit()
    const glass = night ? '#ffd699' : '#4a6478'
    for (const [x, z, w, d, a = 0] of block18) {
      const floors = 13
      const h = floors * 3.35
      k.building([x, z, w, d, a], floors, '#dfd6c5', '#343c4a', night)
      if (w < 10) continue
      const c = Math.cos(a)
      const s = Math.sin(a)
      const facade = (
        u: number,
        v: number,
        y: number,
        width: number,
        height: number,
        depth: number,
        color: string,
      ) => {
        k.boxes.push([x + c * u + s * v, y - drop, z - s * u + c * v, width, height, depth, color, a])
      }
      // Dark 2-story colonnade podium & continuous top 13F dark gallery band (Photo 1)
      facade(0, -d / 2 - 0.17, 3.28, w, 6.56, 0.34, '#464547')
      facade(0, -d / 2 - 0.43, 6.55, w + 0.18, 0.38, 0.78, '#696563')
      facade(0, -d / 2 - 0.2, h - 1.78, w, 3.02, 0.26, '#3c4150')
      for (let i = -5; i <= 5; i++) {
        for (const y of [1.74, 4.86, h - 1.82])
          facade((i * w) / 12, -d / 2 - 0.39, y, 1.88, 1.9, 0.14, glass)
      }
      // Projecting dark charcoal stairwell towers crowning the facade folds + upper roof eaves (Photo 1)
      const towerOffsets = [0, (x < 365 ? 1 : -1) * (w / 2 - 1.4), (x < 365 ? -1 : 1) * (w * 0.24)]
      for (const t of towerOffsets) {
        facade(t, -d / 2 - 0.52, h / 2, 2.7, h, 1.08, '#3f4350')
        for (let j = 0; j < floors; j++)
          facade(t, -d / 2 - 1.09, 1.8 + j * 3.35, 1.8, 2.18, 0.14, night ? '#ffd99e' : '#5b7388')
        facade(t, -d / 2, h + 0.62, 3.38, 1.65, 3.1, '#bab2a6')
        facade(t, -d / 2, h + 1.56, 3.98, 0.32, 3.65, '#343c4e')
      }
      // Subtle overhanging roof trim & slight pitched ridge crown (Photo 1)
      facade(0, 0, h + 0.85, w - 1.2, 0.85, d - 1.2, '#414959')
      facade(0, 0, h + 1.55, w - 5.2, 0.6, d - 5.2, '#353c4b')
    }
    k.boxes.push([355, 1.72 - drop, 254.48, 4.6, 3.45, 0.51, night ? '#ffd59c' : '#41576c'])
    k.slab([355, 253, 11.5, 5.2], '#445362', 3.85 - drop, 0.55)
    return k
  }, [night])

  const sign = useMemo(() => textureService.getSignBoard('18 栋', 512, 128, 90), [])

  return (
    <>
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectRoad()
        }}
      >
        <mesh name='south-T curved upper descent' geometry={upperDescentRoad} receiveShadow><CampusSurface id='asphalt_02' color='#737e83' repeat={[.15,.15]} double/></mesh>
        <mesh geometry={upperDescentWalk} receiveShadow><CampusSurface id='precast_stone_paving' color='#dad7ce' repeat={[.39,.39]} double/></mesh>
        <mesh geometry={upperDescentMarkings} receiveShadow><meshStandardMaterial color='#efede5' side={THREE.DoubleSide} roughness={.92}/></mesh>
        <SiteKit kit={roadData.k} />
        <TreeStand plants={roadData.braceTrees} />
        <SiteKit kit={latticeWallKit} />
        <mesh geometry={gardenGeo.outerApron} receiveShadow>
          <meshLambertMaterial color="#d8d5cc" />
        </mesh>
        <mesh geometry={gardenGeo.leftIsland} receiveShadow>
          <meshLambertMaterial color="#6e9e44" />
        </mesh>
        <mesh geometry={gardenGeo.topRightIsland} receiveShadow>
          <meshLambertMaterial color="#6e9e44" />
        </mesh>
        <mesh geometry={gardenGeo.botRightIsland} receiveShadow>
          <meshLambertMaterial color="#6e9e44" />
        </mesh>
        <ParkedCars cars={cars} isNight={night} />
        <StreetParking layout={shelterParking} />
      </group>
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectBuilding()
        }}
      >
        <SiteKit kit={kit} />
        <mesh position={[355, 6 - drop, 254.03]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[6, 1.5]} />
          <meshBasicMaterial map={sign} />
        </mesh>
      </group>
    </>
  )
}
