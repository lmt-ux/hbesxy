import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { Granite } from './Granite'
import { createCanteenTextures } from './CanteenTextures'
import { PhotiniaPlanter } from './PhotiniaPlanter'
import { CanteenMainBuilding } from './CanteenMainBuilding'
import { canteenPortalPaving, canteenPortalY } from '../../../config/buildingCollisionPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import {
  westEscalator,
  CANTEEN_LEVELS,
  CANTEEN_PALETTE,
  ROUNDABOUT_ARC,
  SE_PLAZA_CURVE,
} from '../../../config/canteenOuter'

// Flanking plaza sycamores (including the symmetrical pair framing the open central view to 如琴湖)
const CANTEEN_TREES: Plant[] = [
  [275.6, 0.24, -116.5, 8.4, 6.0, 0.9],
  [297.2, 0.24, -106.4, 8.2, 5.4, 2.3],
  [316.8, 0.24, -106.4, 8.5, 5.6, 4.1],
  [339.04, 0.24, -106.52, 9.7, 5.35, 1.55],
]

function buildCanteenPlazaGeometry() {
  // Unified Raised Canteen Plaza (x=264.85..347.8, z=-126.0..-104.7, top y=CANTEEN_LEVELS.plazaY)
  // - SW corner carved smoothly around the circular roundabout arc (ROUNDABOUT_ARC)
  // - SE corner sweeps cleanly along a quarter-circle curve (SE_PLAZA_CURVE, reference image)
  const { westX, eastX, northZ, southZ, r: seR, cx: seCx, cz: seCz } = SE_PLAZA_CURVE
  const s = new THREE.Shape()
  s.moveTo(westX, -northZ)
  s.lineTo(eastX, -northZ)
  s.lineTo(eastX, -seCz)
  const seSegs = 36
  for (let i = 1; i <= seSegs; i++) {
    const a = (Math.PI * 0.5 * i) / seSegs
    const wx = seCx + Math.cos(a) * seR
    const wz = seCz + Math.sin(a) * seR
    s.lineTo(wx, -wz)
  }
  const { cx, cz, plazaCutR: r } = ROUNDABOUT_ARC
  const aStart = -Math.asin((-southZ + cz) / r)
  const aEnd = -Math.acos((westX - cx) / r)
  s.lineTo(cx + Math.cos(aStart) * r, -southZ)
  const swSegs = 40
  for (let i = 1; i <= swSegs; i++) {
    const a = aStart + ((aEnd - aStart) * i) / swSegs
    const wx = cx + Math.cos(a) * r
    const wz = cz + Math.sin(a) * r
    s.lineTo(wx, -wz)
  }
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  g.translate(0, CANTEEN_LEVELS.plazaY - 0.16, 0)
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.34, p.getZ(i) * 0.34)
  uv.needsUpdate = true
  g.computeVertexNormals()
  return g
}

function buildSeCurbMeshes() {
  const { cx, cz, r } = SE_PLAZA_CURVE
  const makeArc = (rIn: number, rOut: number, yBase: number, h: number) => {
    const sh = new THREE.Shape()
    const segs = 36
    for (let i = 0; i <= segs; i++) {
      const a = (Math.PI * 0.5 * i) / segs
      const x = cx + Math.cos(a) * rOut
      const z = cz + Math.sin(a) * rOut
      if (i === 0) sh.moveTo(x, -z)
      else sh.lineTo(x, -z)
    }
    for (let i = segs; i >= 0; i--) {
      const a = (Math.PI * 0.5 * i) / segs
      sh.lineTo(cx + Math.cos(a) * rIn, -(cz + Math.sin(a) * rIn))
    }
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    g.translate(0, yBase, 0)
    g.computeVertexNormals()
    return g
  }
  return {
    riserGeo: makeArc(r - 0.24, r + 0.04, 0.112, 0.132),
    capGeo: makeArc(r - 0.26, r + 0.02, 0.238, 0.026),
    stripeGeo: makeArc(r + 0.14, r + 0.28, 0.122, 0.009),
  }
}

// Two adjoining fabric panels share a mitred ridge over the corner of the bun shop.
function cornerAwning() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([
    326.05, 2.94, -125.55, 335.55, 2.94, -125.55, 335.55, 2.94, -131.74,
    325.85, 2.49, -124.15, 336.95, 2.49, -124.15, 336.95, 2.49, -131.74,
  ], 3))
  geo.setIndex([0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2])
  geo.computeVertexNormals()
  return geo
}
const awning = cornerAwning()
const canteenPlazaGeo = buildCanteenPlazaGeometry()
const seCurbMeshes = buildSeCurbMeshes()
const canteenParking = new Parking()
// Parked scooters neatly lined along the WEST curb yellow bays (reference image)
for (let i = 0; i < 5; i++)
  canteenParking.scooter(266.3, CANTEEN_LEVELS.plazaY + 0.005, -122.4 + i * 2.15, Math.PI / 2, i + 2)
// Parked scooters tucked neatly along the north edge of the East Photinia Planter (reference image)
for (let i = 0; i < 5; i++)
  canteenParking.scooter(323.5 + i * 2.2, CANTEEN_LEVELS.plazaY + 0.005, -111.4, Math.PI, i + 10)

const FRAME_DARK = CANTEEN_PALETTE.frameDark
const GLASS_DAY = '#2b475d'
const GLASS_NIGHT = CANTEEN_PALETTE.glassNight
const PLAZA_LIGHT = CANTEEN_PALETTE.plazaLight

/**
 * Plaza plinth steps, curbs, road apron, ground-floor storefronts, SW exterior escalator,
 * waste sorting kiosks & inner atrium details.
 * (Main building hero structure, warm dry-hung limestone PBR, portal & 3F roof live in CanteenMainBuilding.tsx)
 */
function buildCanteenSiteKit(night: boolean) {
  const k = new Kit()
  const glass = night ? GLASS_NIGHT : GLASS_DAY
  const glazedBatch = night ? k.lit : k.glass

  // 1. Crisp full-width 2-step cool-grey granite entrance plinth stepping up from y=0.24 plaza -> 0.34 -> 0.44 apron
  k.slab([307, -124.75, 56, 3.3], PLAZA_LIGHT, CANTEEN_LEVELS.apronY, 0.24)
  k.slab([307, -122.72, 56, 0.48], CANTEEN_PALETTE.plazaMain, 0.34, 0.2)
  k.boxes.push([307, 0.39, -123.1, 56, 0.1, 0.05, CANTEEN_PALETTE.curbFace])
  k.boxes.push([307, 0.438, -123.12, 56, 0.022, 0.08, '#e8ebee'])
  k.boxes.push([307, 0.29, -122.49, 56, 0.1, 0.05, CANTEEN_PALETTE.curbFace])
  k.boxes.push([307, 0.338, -122.51, 56, 0.022, 0.08, '#e2e5e8'])

  // 2. Perimeter raised granite curb risers & bevelled coping along south, west & east straight edges
  k.boxes.push([307.575, 0.18, -104.72, 68.05, 0.14, 0.24, CANTEEN_PALETTE.curbFace])
  k.boxes.push([307.575, 0.252, -104.72, 68.05, 0.032, 0.28, CANTEEN_PALETTE.curbTop])
  k.slab([307.575, -104.46, 68.05, 0.14], '#f0f0ea', 0.125, 0.01)
  k.boxes.push([264.88, 0.18, -119.75, 0.24, 0.14, 12.5, CANTEEN_PALETTE.curbFace])
  k.boxes.push([264.88, 0.252, -119.75, 0.28, 0.032, 12.5, CANTEEN_PALETTE.curbTop])
  k.boxes.push([347.82, 0.18, -118.45, 0.24, 0.14, 15.1, CANTEEN_PALETTE.curbFace])
  k.boxes.push([347.82, 0.252, -118.45, 0.28, 0.032, 15.1, CANTEEN_PALETTE.curbTop])
  // Clean continuous dark asphalt road along south avenue & SE intersection (y = 0.115)
  k.roads.push([321.5, 0.07, -100.0, 96.0, 0.09, 9.6, '#3e4145'])
  // Asphalt infill under the curved curb. Its top stays just below the avenue paving.
  k.roads.push([345.95, 0.057, -107.9, 8.9, 0.11, 6.8, '#3e4145'])
  for (let j = 0; j < 9; j++)
    k.slab([339.2, -103.85 + j * 0.95, 3.1, 0.44], '#efede1', 0.133, 0.012)
  k.slab([341.25, -104.42, 0.84, 0.41], '#363537', 0.136, 0.02)
  for (let j = 0; j < 10; j++)
    k.slab([340.88 + j * 0.082, -104.42, 0.028, 0.37], '#797977', 0.142, 0.01)
  for (let j = 0; j < 25; j++)
    k.slab([341.64, -105.3 - 0.83 * j, 0.44, 0.39], '#8d8983', 0.25, 0.015)
  k.disk(340.65, -108.65, 0.37, 0.256, '#57504a')
  k.disk(340.65, -108.65, 0.313, 0.26, '#75695b')
  // Whitewashed plane tree in a cut-corner planting bed by the crossing.
  const treeX = 339.04, treeZ = -106.52
  k.cylinders.push([treeX, 1.03, treeZ, 0.43, 1.56, 0.43, '#eeeade'])
  k.cylinders.push([treeX, 1.845, treeZ, 0.436, 0.076, 0.436, '#cdad30'])
  k.cylinders.push([treeX, 2.41, treeZ, 0.38, 1.08, 0.38, '#72614a'])
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const radius = i % 2 ? 1.15 : 1
    k.boxes.push([treeX + radius * Math.sin(a), 0.302, treeZ + radius * Math.cos(a),
      i % 2 ? 0.54 : 1.28, 0.12, 0.135, '#aaa9a2', a])
    for (const r of [0.36, 0.72])
      k.foliage.push([treeX + r * Math.sin(a), 0.39, treeZ + r * Math.cos(a),
        0.65, 0.31 + 0.065 * Math.sin(3 * i), 0.55, i % 2 ? '#465532' : '#344b2b', a])
  }
  // Zebra crosswalk heading east into Chongde South Road & dashed yellow centerline (reference image)
  for (let i = 0; i < 9; i++) k.slab([349.35, -103.85 + i * 0.95, 3.35, 0.44], '#eeede4', 0.128, 0.016)
  for (let x = 363; x < 394; x += 4.2) k.slab([x, -100.0, 2.1, 0.14], '#e8cc56', 0.128, 0.014)

  // 3. South Ground Storefronts (preserved intact!)
  // West Wing South Face: "食 堂 入 口" (x=281.4) + "蜜雪冰城" (x=286.0) + 2 red fire hydrants & AC unit + 1F glass door bay
  k.boxes.push([281.4, 2.25, -125.88, 4.35, 3.85, 0.18, FRAME_DARK])
  ;(night ? k.lit : k.glass).push([281.4, 1.65, -125.8, 3.95, 2.45, 0.08, night ? '#f4f0e4' : '#2e4657'])
  for (const dx of [-1.0, 0, 1.0]) k.boxes.push([281.4 + dx, 1.65, -125.72, 0.06, 2.55, 0.06, FRAME_DARK])
  for (const dx of [-0.08, 0.08]) k.boxes.push([281.4 + dx, 1.42, -125.68, 0.035, 0.62, 0.06, '#d6dce0'])
  k.boxes.push([281.4, 4.32, -125.15, 4.4, 0.1, 1.45, '#7e868e'])
  k.boxes.push([286.0, 4.32, -125.15, 4.65, 0.1, 1.45, '#7e868e'])
  k.boxes.push([286.0, 3.32, -125.76, 4.65, 1.24, 0.22, '#d41b23'])
  k.boxes.push([286.0, 1.42, -125.84, 4.4, 2.45, 0.14, '#2b201c'])
  ;(night ? k.lit : k.glass).push([286.0, 1.85, -125.74, 3.95, 1.15, 0.08, night ? '#fff2cc' : '#4a3d34'])
  k.boxes.push([286.0, 0.85, -125.7, 4.05, 0.96, 0.24, '#bfa486'])
  k.boxes.push([286.0, 2.55, -124.92, 4.7, 0.1, 1.35, '#cc2027', 0, 0.22])
  for (const sx of [283.95, 288.15]) {
    k.boxes.push([sx, 1.02, -124.72, 0.62, 1.24, 0.08, '#f0ece0'])
    k.boxes.push([sx, 1.02, -124.76, 0.68, 1.3, 0.05, '#2d353c'])
  }
  for (const hx of [288.65, 289.18]) {
    k.cylinders.push([hx, 0.72, -124.85, 0.13, 0.62, 0.13, '#b82820'])
    k.cylinders.push([hx, 1.06, -124.85, 0.17, 0.1, 0.17, '#cc3026'])
  }
  k.boxes.push([289.95, 0.84, -125.25, 0.88, 0.76, 0.45, '#dad9d0'])
  k.boxes.push([290.8, 1.92, -125.88, 1.9, 3.1, 0.16, FRAME_DARK])
  glazedBatch.push([290.8, 1.92, -125.8, 1.65, 2.85, 0.08, night ? '#596360' : '#2c4252'])

  // 老高包子铺 — the service counter and red awning turn onto the east shopfront.
  k.boxes.push([330.87, 1.68, -125.82, 9.36, 2.54, 0.38, '#362f29'])
  k.boxes.push([330.87, 3.55, -125.74, 9.36, 1.26, 0.38, '#a55223'])
  k.boxes.push([330.87, 4.23, -125.66, 9.47, 0.09, 0.84, '#504943'])
  k.boxes.push([330.87, 2.78, -125.42, 9.23, 0.09, 0.11, '#ffe5b0'])
  for (const x of [326.26, 327.98, 330.6, 332.88, 335.35])
    k.boxes.push([x, 1.68, -125.52, 0.096, 2.48, 0.13, '#795137'])
  for (const x of [326.69, 327.52])
    glazedBatch.push([x, 1.62, -125.6, 0.78, 2.26, 0.06, night ? '#f4db9b' : '#29363b'])
  k.boxes.push([331.64, 0.86, -125.28, 7.3, 0.83, 0.76, '#dba45c'])
  k.boxes.push([331.64, 1.31, -125.24, 7.46, 0.085, 0.94, '#c2b9a6'])
  for (const x of [328.97, 331.51, 334.1])
    k.boxes.push([x, 0.88, -124.883, 2.18, 0.59, 0.048, '#f2d89a'])
  for (const [x, n] of [[328.55, 5], [329.17, 4], [329.79, 6], [334.63, 3]]) {
    for (let j = 0; j < n; j++) {
      const y = 1.43 + j * 0.16
      k.cylinders.push([x, y, -125.24, 0.52, 0.154, 0.52, '#cb9b61'])
      k.cylinders.push([x, y + 0.065, -125.24, 0.535, 0.025, 0.535, '#88532e'])
    }
  }
  for (let i = 0; i < 15; i++)
    k.cylinders.push([330.59 + (i % 5) * 0.24, 1.426, -124.97 - Math.floor(i / 5) * 0.22,
      0.205, 0.142, 0.205, '#fff1ce'])
  const canvas = '#9b2732'
  k.boxes.push([331.4, 2.425, -124.15, 11.1, 0.14, 0.055, canvas])
  k.boxes.push([336.95, 2.425, -127.945, 0.055, 0.14, 7.59, canvas])
  for (let j = 0; j < 30; j++)
    k.cylinders.push([326.035 + 0.37 * j, 2.365, -124.15, 0.37, 0.065, 0.144, canvas, 0, Math.PI / 2])
  for (let j = 0; j < 21; j++)
    k.cylinders.push([336.95, 2.365, -124.33 - 0.361 * j, 0.361, 0.065, 0.144, canvas, Math.PI / 2, Math.PI / 2])

  // White pitched-roof outdoor service/event canopy tent right of South Main Entrance (Photos 7 & 9)
  {
    const tx = 322.2,
      tz = -122.4
    const baseY = CANTEEN_LEVELS.plazaY
    for (const dx of [-1.8, 1.8])
      for (const dz of [-1.25, 1.25])
        k.cylinders.push([tx + dx, baseY + 1.12, tz + dz, 0.045, 2.24, 0.045, '#cfd4d8'])
    k.boxes.push([tx - 0.98, baseY + 2.56, tz, 2.15, 0.07, 2.75, '#e8e6de', 0, 0, 0.34])
    k.boxes.push([tx + 0.98, baseY + 2.56, tz, 2.15, 0.07, 2.75, '#e8e6de', 0, 0, -0.34])
  }

  // 4. West Perimeter Windows, Protruding West Wing Storefronts & SW Exterior Escalator (preserved intact!)
  for (let j = 0; j < 5; j++) {
    const z = -179.85 + j * 3.77
    k.boxes.push([278.91, 4.95, z - 1.85, 0.22, 9.4, 0.31, '#dfd5c3'])
    k.boxes.push([278.84, 2.07, z, 0.25, 3.81, 3.13, FRAME_DARK])
    glazedBatch.push([278.687, 2.07, z, 0.067, 3.62, 2.99, night ? '#c3cfad' : '#2a4152'])
    for (const d of [-0.78, 0, 0.78]) k.boxes.push([278.63, 2.07, z + d, 0.054, 3.7, 0.048, FRAME_DARK])
    k.boxes.push([278.63, 2.89, z, 0.055, 0.079, 3.16, FRAME_DARK])
    k.boxes.push([278.88, 7.05, z, 0.27, 3.35, 1.33, FRAME_DARK])
    glazedBatch.push([278.726, 7.05, z, 0.06, 3.15, 1.17, glass])
    k.boxes.push([278.65, 7.05, z, 0.05, 3.2, 0.041, FRAME_DARK])
    k.boxes.push([278.63, 7.98, z, 0.05, 0.048, 1.26, FRAME_DARK])
  }
  k.boxes.push([278.79, 4.52, -172.25, 0.42, 0.22, 19.12, '#c8bfa9'])

  const wx0 = 274.8
  const wzS = -135.8
  // West Wing South End Wall Windows & 2F Escalator Doorway
  k.boxes.push([276.6, 2.25, wzS + 0.04, 3.1, 3.65, 0.14, FRAME_DARK])
  glazedBatch.push([276.6, 2.25, wzS + 0.08, 2.86, 3.42, 0.06, night ? '#dfe9ec' : '#2d4558'])
  k.boxes.push([276.4, 1.75, wzS + 0.11, 1.35, 1.45, 0.03, '#e5e0d4'])
  for (let wi = 0; wi < 3; wi++) {
    const ux = 275.4 + wi * 1.15
    k.boxes.push([ux, 7.25, wzS + 0.04, 0.88, 3.45, 0.14, FRAME_DARK])
    glazedBatch.push([ux, 7.25, wzS + 0.08, 0.72, 3.25, 0.06, night ? (wi === 2 ? '#fff0c8' : '#737d85') : glass])
  }
  k.boxes.push([277.9, 6.25, wzS + 0.06, 1.45, 3.1, 0.16, FRAME_DARK])
  ;(night ? k.lit : k.glass).push([277.9, 6.25, wzS + 0.1, 1.24, 2.9, 0.08, night ? '#fff4d8' : '#2e4352'])
  k.boxes.push([277.4, 8.62, wzS + 0.12, 3.25, 0.96, 0.18, '#5a3e22'])

  // West Wing West Ground Storefront Arcade ("正宗柳州螺蛳粉" + stalls + patio umbrellas)
  k.boxes.push([273.3, 4.54, -137.4, 3.05, 0.1, 0.5, '#c5c7c4'])
  k.boxes.push([274.15, 3.92, -149.3, 1.35, 0.2, 23.8, '#d6cfb8'])
  k.boxes.push([274.22, 3.24, -149.3, 1.18, 1.28, 23.6, '#e5dcc4'])
  k.boxes.push([274.15, 1.42, -140.4, 1.05, 2.52, 4.6, '#5a3820'])
  ;(night ? k.lit : k.glass).push([273.58, 1.85, -140.4, 0.1, 1.48, 4.05, night ? '#fff2c4' : '#584434'])
  ;(night ? k.lit : k.boxes).push([273.56, 0.72, -140.4, 0.12, 0.92, 3.85, night ? '#fff078' : '#f2df7a'])
  k.boxes.push([273.12, 2.48, -140.4, 1.25, 0.12, 4.7, '#d44524', 0, -0.22])
  for (const sz of [-145.6, -150.8, -156.0, -160.0]) {
    k.boxes.push([274.15, 1.42, sz, 1.05, 2.52, 4.5, '#78756d'])
    k.boxes.push([273.6, 1.38, sz, 0.08, 2.15, 4.0, '#a8a69e'])
    k.boxes.push([273.18, 2.48, sz, 1.1, 0.1, 4.4, '#d9d2be', 0, -0.2])
  }
  for (let j = 0; j < 7; j++) {
    const wz = -138.2 - j * 3.1
    k.boxes.push([wx0 - 0.04, 7.25, wz, 0.14, 3.25, 1.15, FRAME_DARK])
    glazedBatch.push([wx0 - 0.09, 7.25, wz, 0.06, 3.05, 0.98, night ? (j < 2 ? '#e4edf2' : '#56626c') : glass])
    if (j >= 1 && j <= 5) k.boxes.push([274.25, 4.82, wz, 0.56, 1.25, 0.92, '#d4d3c8'])
  }
  for (const uz of [-142.8, -148.2, -154.0]) {
    k.boxes.push([271.5, 0.49, uz, 0.18, 0.74, 0.18, FRAME_DARK])
    k.boxes.push([271.5, 1.5, uz, 0.08, 2.3, 0.08, '#5a584f'])
    k.slab([271.5, uz, 2.35, 2.35], '#586044', 2.62, 0.14)
    k.boxes.push([271.5, 0.78, uz, 0.84, 0.07, 1.48, '#8d6642'])
  }

  // Main Canteen SW Recessed West Face Windows + SW Exterior Escalator (preserved intact!)
  k.boxes.push([278.95, 2.25, -131.2, 0.16, 3.65, 8.6, FRAME_DARK])
  glazedBatch.push([278.88, 2.25, -131.2, 0.08, 3.45, 8.3, night ? '#eef5fa' : '#2d4456'])
  for (let m = -3; m <= 3; m++) k.boxes.push([278.82, 2.25, -131.2 + m * 1.2, 0.08, 3.55, 0.06, FRAME_DARK])
  for (const wz of [-133.9, -131.4, -128.9]) {
    k.boxes.push([278.95, 7.25, wz, 0.16, 3.25, 1.24, FRAME_DARK])
    glazedBatch.push([278.88, 7.25, wz, 0.08, 3.05, 1.08, night ? '#dfe8ec' : glass])
  }
  {
    const { x: escX, foot: zFoot, top: zTop, count: escSteps, width } = westEscalator
    const yFoot = CANTEEN_LEVELS.plazaY
    const yTop = CANTEEN_LEVELS.floor2Y
    const dz = zFoot - zTop
    const dy = yTop - yFoot
    const len = Math.hypot(dz, dy)
    const pitch = Math.atan2(dy, dz)
    const midZ = (zFoot + zTop) / 2
    const midY = (yFoot + yTop) / 2
    k.boxes.push([escX, midY - 0.36, midZ, 1.95, 0.82, len + 0.35, '#868d94', 0, pitch])
    k.boxes.push([escX, yTop - 0.36, zTop - 0.56, 2.05, 0.72, 1.12, '#8c939a'])
    k.boxes.push([escX, yFoot + 0.14, -126.5, 2.05, 0.28, 1.25, '#7e858c'])
    for (let s = 0; s < escSteps; s++) {
      const t = (s + 0.5) / escSteps
      k.slab([escX, zFoot - dz * t, width, dz / escSteps + 0.04], '#42464a', yFoot + dy * t, 0.24)
    }
    for (const sx of [-0.88, 0.88]) {
      // Continuous escalator side rail; separate from the walk surface.
      const n=Math.ceil(dy/.16)
      for(let i=0;i<n;i++){
        const t=(i+.5)/n
        k.solid([escX+sx,zFoot-dz*t,.12,dz/n],yFoot+dy*i/n,1.10+dy/n)
      }
      k.solid([escX+sx,-135.15,.11,1.2],yTop,.98)
      k.solid([escX+sx,-126.45,.11,1.15],yFoot,.98)
      k.boxes.push([escX + sx, midY + 0.18, midZ, 0.12, 0.42, len + 0.2, '#adb3b8', 0, pitch])
      k.boxes.push([escX + sx, midY + 1.02, midZ, 0.11, 0.09, len + 0.3, '#22262a', 0, pitch])
      k.boxes.push([escX + sx, yTop + 0.98, -135.15, 0.11, 0.09, 1.2, '#22262a'])
      k.boxes.push([escX + sx, yFoot + 0.98, -126.45, 0.11, 0.09, 1.15, '#22262a'])
    }
  }

  // 5. Inner Atrium Courtyard (x = 300..314, z = -169..-139)
  k.slab([307, -154, 14, 30], night ? '#59554d' : '#d2d0c8', 0.18, 0.2)
  k.boxes.push([302.8, 7.6, -154, 5.4, 0.45, 22, '#5a6068'])
  k.boxes.push([302.8, 3.8, -154, 4.8, 7.2, 21.2, night ? '#73654d' : '#dfd6c6'])
  for (const side of [-1, 1]) {
    k.boxes.push([307, 4.4, -154 + side * 14.9, 13.6, 8.2, 0.22, FRAME_DARK])
    glazedBatch.push([307, 4.4, -154 + side * 14.86, 13.0, 7.6, 0.12, night ? '#ffd884' : glass])
    k.boxes.push([307 + side * 6.9, 4.4, -154, 0.22, 8.2, 29.6, FRAME_DARK])
    glazedBatch.push([307 + side * 6.86, 4.4, -154, 0.12, 7.6, 29.0, night ? '#ffd884' : glass])
    k.slab([307, -154 + side * 14.1, 13.6, 1.8], '#a6a298', 4.6, 0.18)
  }
  if (night) k.lit.push([309.5, 0.26, -154, 7.5, 0.06, 26, '#f2c168'])

  // 6. West Curb Black Rubber Chevron Ramps + Yellow Scooter Bays + Streetlight (reference image)
  k.boxes.push([264.48, 0.178, -117.2, 0.56, 0.12, 10.6, '#232629', 0, 0, 0.22])
  for (let i = 0; i < 8; i++) {
    const rz = -121.8 + i * 1.32
    for (const dx of [-0.08, 0.08]) {
      k.boxes.push([264.48 + dx, 0.225 + dx * 0.18, rz - 0.12, 0.26, 0.022, 0.075, '#e8be32', 0.65])
      k.boxes.push([264.48 + dx, 0.225 + dx * 0.18, rz + 0.12, 0.26, 0.022, 0.075, '#e8be32', -0.65])
    }
  }
  k.slab([267.55, -117.2, 0.09, 11.4], '#dfba38', CANTEEN_LEVELS.plazaY + 0.008, 0.014)
  for (let i = 0; i <= 6; i++) {
    k.slab([266.3, -122.9 + i * 1.9, 2.5, 0.09], '#dfba38', CANTEEN_LEVELS.plazaY + 0.008, 0.014)
  }
  k.cylinders.push([265.15, 3.25, -117.4, 0.15, 6.2, 0.15, '#dadcd8'])
  k.boxes.push([265.75, 6.32, -117.4, 1.25, 0.14, 0.34, '#5a6066'])
  if (night) k.lit.push([266.1, 6.22, -117.4, 0.45, 0.05, 0.22, '#fff2c4'])

  // 7. White-and-teal 4-bin waste sorting stations flanking the EAST end of the West Photinia Planter
  // (Exact placement from reference image & reference image!)
  for (const kx of [289.2, 292.3]) {
    k.boxes.push([kx, 0.805, -106.2, 2.98, 1.12, 0.85, '#dbe4e8'])
    k.slab([kx, -106.2, 3.08, 1.02], '#3b8c9d', 1.44, 0.14)
  }

  // 8. Granite tree-pit curbs with natural low shrub groundcover flanking plaza & central promenade to 如琴湖
  for (const [tx, tz] of [
    [275.6, -116.5],
    [297.2, -106.4],
    [316.8, -106.4],
  ] as const) {
    k.slab([tx, tz, 2.25, 2.25], CANTEEN_PALETTE.curbTop, 0.3, 0.14)
    k.slab([tx, tz, 1.85, 1.85], '#425232', 0.31, 0.08)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      k.foliage.push([
        tx + Math.cos(a) * 0.56,
        0.44,
        tz + Math.sin(a) * 0.56,
        0.58,
        0.26,
        0.58,
        i % 2 ? '#3d632e' : '#4d7638',
      ])
    }
  }

  return k
}

export function CanteenCompound({ night }: { night: boolean; enableLighting?: boolean }) {
  const kit = useMemo(() => buildCanteenSiteKit(night), [night])
  const tex = useMemo(createCanteenTextures, [])
  useEffect(
    () => () => {
      Object.values(tex).forEach((t) => t.dispose())
    },
    [tex],
  )

  return (
    <group>
      {/* Ultra-High-Precision Canteen Main Building (warm dry-hung limestone PBR + stepped portal + 3F colonnade + roof) */}
      <CanteenMainBuilding night={night} />

      <SiteKit kit={kit} />
      <mesh geometry={awning} castShadow receiveShadow>
        <meshStandardMaterial color="#b5303d" roughness={0.88} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[330.87, 3.55, -125.537]}>
        <planeGeometry args={[9.32, 1.24]} />
        <meshStandardMaterial map={tex.laoGaoSign} emissiveMap={tex.laoGaoSign}
          emissive="white" emissiveIntensity={0.42} roughness={0.72} />
      </mesh>
      <StreetParking layout={canteenParking} />

      {/* Symmetrical Pair of Red-Tip Photinia (红叶石楠) Planters flanking the open central promenade to 如琴湖:
          - WEST planter shifted cleanly clear of the roundabout arc & stone bollards (west edge x=275.6, south edge z=-106.1)
          - EAST planter (matching reference image & reference image) with 3 mature trees */}
      <PhotiniaPlanter
        centerX={281.5}
        centerZ={-108.4}
        outerW={11.8}
        outerD={4.6}
        seed={279108}
        trees={[
          [278.6, -108.4, 6.8],
          [284.4, -108.4, 6.2],
        ]}
      />
      <PhotiniaPlanter
        centerX={329.8}
        centerZ={-108.0}
        outerW={16.0}
        outerD={5.2}
        seed={329108}
        trees={[
          [324.4, -108.0, 6.2],
          [329.8, -108.0, 7.0],
          [335.0, -108.0, 6.0],
        ]}
      />
      <TreeStand plants={CANTEEN_TREES} />

      {/* Contoured raised Canteen Plaza deck cleanly carved around SW roundabout & SE quarter-circle arc (top y=0.24) */}
      <mesh geometry={canteenPlazaGeo} receiveShadow>
        <CampusSurface id="precast_stone_paving" repeat={[1.8, 1.8]} color={CANTEEN_PALETTE.plazaMain} />
      </mesh>
      {/* Sweeping SE corner curved bevelled granite curb & solid white road edge stripe (reference image) */}
      <mesh geometry={seCurbMeshes.riserGeo} castShadow receiveShadow>
        <meshStandardMaterial color={CANTEEN_PALETTE.curbFace} roughness={0.8} />
      </mesh>
      <mesh geometry={seCurbMeshes.capGeo} receiveShadow>
        <meshStandardMaterial color={CANTEEN_PALETTE.curbTop} roughness={0.7} />
      </mesh>
      <mesh geometry={seCurbMeshes.stripeGeo}>
        <meshBasicMaterial color="#f0f0ea" polygonOffset polygonOffsetFactor={-1} />
      </mesh>

      {/* Seamless contoured granite paving from canteenPlazaGeo (removed redundant dark rectangular Granite overlay at x=276..338
          that created a harsh bright/dark seam across the SW tree pit & poked into the south curb!)
          Twin symmetrical light-slate decorative courtyard carpets flanking West & East with crisp stone framing */}
      {[286.8, 327.2].map((cx) => (
        <group key={cx}>
          <Granite area={[cx, -116.8, 16.4, 9.2]} y={CANTEEN_LEVELS.plazaY + 0.006} straight tile={[0.78, 0.78]} color="#b2b7bc" />
          <Granite area={[cx, -116.8, 11.4, 5.2]} y={CANTEEN_LEVELS.plazaY + 0.008} straight tile={[0.78, 0.78]} color="#c8cdd1" />
          <Granite area={[cx, -116.8, 16.4, 0.55]} y={CANTEEN_LEVELS.plazaY + 0.009} straight tile={[0.78, 0.55]} color={CANTEEN_PALETTE.plazaLight} />
          <Granite area={[cx, -116.8, 0.55, 9.2]} y={CANTEEN_LEVELS.plazaY + 0.009} straight tile={[0.55, 0.78]} color={CANTEEN_PALETTE.plazaLight} />
        </group>
      ))}
      <Granite area={[307, -124.55, 56, 2.9]} y={CANTEEN_LEVELS.apronY + 0.004} straight tile={[0.9, 0.55]} color={CANTEEN_PALETTE.plazaLight} />
      <Granite area={canteenPortalPaving} y={canteenPortalY} straight tile={[0.9, 0.55]} color={CANTEEN_PALETTE.plazaLight} />

      {/* Framed Campus Notice Boards flanking South Main Entrance inner limestone reveals */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[307 + side * 7.55, 1.85, -125.84]}>
          <planeGeometry args={[1.72, 1.08]} />
          <meshStandardMaterial map={tex.noticeBoard} roughness={0.35} />
        </mesh>
      ))}
      {/* Glass balustrades on SW Exterior Escalator */}
      {[-0.88, 0.88].map((sx) => (
        <mesh
          key={sx}
          position={[277.7 + sx, (CANTEEN_LEVELS.plazaY + CANTEEN_LEVELS.floor2Y) / 2 + 0.56, -130.9]}
          rotation={[Math.atan2(CANTEEN_LEVELS.floor2Y - CANTEEN_LEVELS.plazaY, 7.8), 0, 0]}
        >
          <boxGeometry args={[0.06, 0.82, 9.1]} />
          <meshStandardMaterial color="#9cb6c0" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
      {/* Glowing "正宗柳州螺蛳粉" West Wing Sign */}
      <mesh position={[273.58, 3.24, -140.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[4.6, 1.24]} />
        <meshStandardMaterial
          map={tex.luoSiFenSign}
          emissive={night ? '#ff6a38' : '#000000'}
          emissiveMap={tex.luoSiFenSign}
          emissiveIntensity={night ? 0.92 : 0}
          roughness={0.38}
        />
      </mesh>
      {/* Glowing "食 堂 入 口" transom sign directly left of 蜜雪冰城 */}
      <mesh position={[281.4, 3.12, -125.72]}>
        <planeGeometry args={[4.25, 0.96]} />
        <meshStandardMaterial
          map={tex.shiTangRuKouSign}
          emissive={night ? '#ffffff' : '#000000'}
          emissiveMap={tex.shiTangRuKouSign}
          emissiveIntensity={night ? 0.92 : 0}
          roughness={0.32}
        />
      </mesh>
      {/* Glowing bright red "蜜雪冰城" SW South Sign */}
      <mesh position={[286.0, 3.32, -125.63]}>
        <planeGeometry args={[4.6, 1.18]} />
        <meshStandardMaterial
          map={tex.miXueSign}
          emissive={night ? '#ff3838' : '#000000'}
          emissiveMap={tex.miXueSign}
          emissiveIntensity={night ? 1.08 : 0}
          roughness={0.36}
        />
      </mesh>
      {/* Bronze-gold "阳光餐厅" sign above SW escalator 2F doorway */}
      <mesh position={[277.4, 8.62, -135.56]}>
        <planeGeometry args={[3.2, 0.92]} />
        <meshStandardMaterial
          map={tex.yangGuangWestSign}
          emissive={night ? '#a87d32' : '#000000'}
          emissiveMap={tex.yangGuangWestSign}
          emissiveIntensity={night ? 0.35 : 0}
          roughness={0.48}
        />
      </mesh>
      {/* Crisp 4-bin waste sorting station graphic front panels */}
      {[289.2, 292.3].map((kx) => (
        <mesh key={kx} position={[kx, 0.84, -105.75]}>
          <planeGeometry args={[2.92, 1.06]} />
          <meshStandardMaterial map={tex.sortingStation} roughness={0.62} />
        </mesh>
      ))}
      {/* South Main Entrance 1F glowing "青春饭堂 活力满满" banner */}
      <mesh position={[307, 3.55, -130.12]}>
        <planeGeometry args={[8.2, 1.38]} />
        <meshStandardMaterial
          map={tex.qingChunBannerSign}
          emissive={night ? '#ffe9b8' : '#000000'}
          emissiveMap={tex.qingChunBannerSign}
          emissiveIntensity={night ? 0.95 : 0}
          roughness={0.36}
        />
      </mesh>
      {/* South Main Entrance 2F glowing "阳光餐厅 元气饭堂" lightbox sign */}
      <mesh position={[307, 7.15, -129.85]}>
        <planeGeometry args={[6.4, 1.72]} />
        <meshStandardMaterial
          map={tex.yangGuangSign}
          emissive={night ? '#ffbb5c' : '#000000'}
          emissiveMap={tex.yangGuangSign}
          emissiveIntensity={night ? 1.15 : 0}
          roughness={0.34}
        />
      </mesh>
    </group>
  )
}
