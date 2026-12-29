import { dais, daisSteps, wings, aisleHalf, rearDoor, arcadePosts, southPosts, crossWalk, frontWalk, tiers, standSteps, rearWellCopingTop } from '../../../config/standPlan'
import { scooterHoods } from './CourtyardVehicles'
import { addNorthCourts, NorthCourtDetails } from './NorthCourtDetails'
import { NorthStandLawn } from './NorthStandLawn'
import { EastSportsHall } from './EastSportsHall'
import { SouthStadiumCorridor } from './SouthStadiumCorridor'
import { WestStadiumCorridor } from './WestStadiumCorridor'
import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { strip, surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'
import { eastDormWallSection } from '../../../config/eastDormPlan'
import { fieldPaint, northPaintArea, paintArea,southPaintArea } from '../fieldPaint'
import { southCourtFloor,southCourtOutline,southCourtEnd,southCourtEast,southBadmintonNorth,southCourtFenceFloor,southCourtStair,southCourtStepY } from '../../../config/southCourtPlan'
import { clipPolygons2D } from '../../../service/planarGeometry'
import type { Point } from '../../../config/sitePlan'
import type { Polygon } from 'polygon-clipping'
import { local } from '../../../config/planScale'
import { arcadeY, terraceLift } from '../../../config/axisLevels'
import {
  fences,
  southCourts,
  track,
  tennis,
  badminton,
  volley,
  entry,
  northEntry,
  floor,
  tables,
  nwWallCurve,
  westRoadX,
  westSlopeFoot,
  standBank,
  bankWallX,
  bankHeight,
} from '../../../config/sportsPlan'

const courtRect=(a:number,b:number,c:number,d:number):Polygon=>[[[a,b],[c,b],[c,d],[a,d],[a,b]]]
const courtFootprint:Polygon=[southCourtOutline]
const accessCut=courtRect(southCourtStair.x-southCourtStair.half-.02,southCourtStair.start,southCourtStair.x+southCourtStair.half+.02,southCourtStair.landingEnd+.02)
const southLowDeck=surface([courtFootprint],()=>southCourtFloor-.025,.60)
const cutHigh=(shape:Polygon,y:number,trim=false)=>{
 const rest=trim?clipPolygons2D('difference',shape,courtFootprint,accessCut,courtRect(483.95,southCourtEnd,southCourtEast+.01,122.35)):
   clipPolygons2D('difference',shape,courtFootprint,accessCut)
 return surface(rest,()=>y,.90)
}
const retainedHighPads=[
 [cutHigh(courtRect(493,-41,609,82),floor-.03),'#c1bdb2'],
 [cutHigh(courtRect(484,40.5,558,121.5),floor-.032,true),'#367c70'],
 [cutHigh(courtRect(484,34.5,500,63.5),floor-.023),'#c0574c'],
 [cutHigh(courtRect(499.7,69.2,567.5,122),floor-.04,true),'#b5b4a9'],
] as const
const sportsParking = new Parking()
const eastNorthPad=(()=>{
  const north:[number,number][]=[],south:[number,number][]=[]
  for(let i=0;i<=124;i++){
    const x=550+i*.5
    north.push([x,Math.max(-80.30,eastDormWallSection(x).crestZ+.015)])
    south.push([x,-51])
  }
  return surface([strip(north,south)],()=>floor-.025,.9)
})()


const CAGE_H = 2.9,
  CAGE_HX = 6.17,
  CAGE_HZ = 11.6
// Tall black practice netting cages around both tennis courts.
const tennisCage = (() => {
  const panes = []
  for (const [x, z] of tennis)
    for (const s of [-1, 1]) {
      const side = new PlaneGeometry(CAGE_HZ * 2, CAGE_H)
      side.rotateY(Math.PI / 2)
      side.translate(x + s * CAGE_HX, floor + CAGE_H / 2, z)
      panes.push(side)
      const end = new PlaneGeometry(CAGE_HX * 2, CAGE_H)
      end.translate(x, floor + CAGE_H / 2, z + s * CAGE_HZ)
      panes.push(end)
    }
  return mergeGeometries(panes)
})()
function chainLinkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, 128, 128)
  c.strokeStyle = 'rgba(46, 78, 62, 0.92)'
  c.lineWidth = 3.2
  for (let i = -128; i < 256; i += 16) {
    c.beginPath()
    c.moveTo(i, 0)
    c.lineTo(i + 128, 128)
    c.stroke()
    c.beginPath()
    c.moveTo(i, 128)
    c.lineTo(i + 128, 0)
    c.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
  return tex
}
const chainMesh = (() => {
  const panes = []
  for (const [x, z, u, v] of fences) {
    const d = Math.hypot(u - x, v - z)
    const pane = new PlaneGeometry(d, 4.05)
    pane.rotateY(Math.atan2(u - x, v - z) + Math.PI / 2)
    pane.translate((x+u)/2,southCourtFenceFloor(x,z,u,v,floor)+2.12,(z+v)/2)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (d / 0.42), uv.getY(i) * (4.05 / 0.42))
    panes.push(pane)
  }
  return mergeGeometries(panes)
})()
const northCourtsZ = [-32.4, -16.7]
const courtX = 496.56, halfCourt = local(3.05)
const tapeY = (t: number) => floor + 1.55 - 0.17 * (1 - t * t)
const northNets = (() => {
  const nets: BufferGeometry[] = []
  const binding: BufferGeometry[] = []
  for (const z of northCourtsZ) {
    const net = new PlaneGeometry(2 * halfCourt, 0.76, 24, 1)
    const p = net.attributes.position, uv = net.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / halfCourt
      p.setXYZ(i, courtX + p.getX(i), tapeY(t) + p.getY(i) - 0.38, z)
      uv.setXY(i, uv.getX(i) * 35, uv.getY(i) * 5)
    }
    nets.push(net)
    for (const drop of [0, 0.76]) {
      const points = Array.from({ length: 17 }, (_, i) => {
        const t = i / 8 - 1
        return new Vector3(courtX + halfCourt * t, tapeY(t) - drop, z)
      })
      binding.push(new TubeGeometry(new CatmullRomCurve3(points), 24, drop ? 0.009 : 0.019, 6))
    }
  }
  return { net: mergeGeometries(nets), binding: mergeGeometries(binding) }
})()
const netRows = [16],
  netW = 5.4,
  netH = 1.46,
  netX = 499.15
function badmintonNetTexture() {
  const c = document.createElement('canvas').getContext('2d')!
  const canvas = c.canvas
  canvas.width = canvas.height = 64
  c.clearRect(0, 0, 64, 64)
  c.strokeStyle = 'rgba(248, 247, 240, 0.88)'
  c.lineWidth = 1.15
  for (let i = 0; i <= 64; i += 8) {
    c.beginPath()
    c.moveTo(i, 0)
    c.lineTo(i, 64)
    c.stroke()
    c.beginPath()
    c.moveTo(0, i)
    c.lineTo(64, i)
    c.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 4
  return tex
}
const badmintonNetMesh = (() => {
  const panes = []
  // Promenade portable badminton net(s)
  for (const bz of netRows) {
    const pane = new PlaneGeometry(netW, netH)
    pane.translate(netX, floor + 0.16 + netH / 2, bz)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (netW / 0.15), uv.getY(i) * (netH / 0.15))
    panes.push(pane)
  }
  // Real woven mesh planes for the 4 south badminton courts (h = 0.78 m band, 0.77..1.55 m above floor)
  for (const [bx, bz] of badminton) {
    const bw = 5.8,
      bh = 0.78
    const pane = new PlaneGeometry(bw, bh)
    pane.translate(bx,southCourtFloor+1.53-bh/2,bz)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (bw / 0.14), uv.getY(i) * (bh / 0.14))
    panes.push(pane)
  }
  // Real woven mesh planes for the 2 volleyball courts (h = 0.98 m band, 1.38..2.36 m above floor)
  for (const [vx, vz] of volley) {
    const vw = 8.5,
      vh = 0.98
    const pane = new PlaneGeometry(vw, vh)
    if (vx === 482) pane.rotateY(Math.PI / 2)
    pane.translate(vx, floor + 2.35 - vh / 2, vz)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (vw / 0.18), uv.getY(i) * (vh / 0.18))
    panes.push(pane)
  }
  return mergeGeometries(panes)
})()

// The north wing has a separate lawn with a curved shoulder and a lower curb.
const promenadeBeds = [
  { z0: 6.2, z1: 31.5 },
]

function westWallXAt(z: number) {
  if (z < 0) return bankWallX(z)
  return westSlopeFoot(z) + 0.14
}

function westWallTopAt(z: number) {
  const x = westWallXAt(z)
  const base = terrainService.getHeight(x - 0.8, z) + 0.04
  return base + (z > 0 ? 1.24 : 1.48)
}

function slopeEastXAt(z: number) {
  if (z < -40.8) return 473.65
  return 492.25
}

function grandstandSlopeY(x: number, z: number) {
  const xW = westWallXAt(z)
  const xE = slopeEastXAt(z)
  const t = Math.max(0, Math.min(1, (x - xW) / Math.max(1.0, xE - xW)))
  const yW = westWallTopAt(z) - 0.05
  const yE = z < -40.8 ? floor - 0.03 : floor + 0.06
  const crown = Math.sin(t * Math.PI) * 0.12
  return yW + (yE - yW) * t + crown
}

const grandstandSlopeMesh = (() => {
  const parts: BufferGeometry[] = []
  const sections: { zA: number; zB: number; eastFn: (z: number) => number; nz: number }[] = [
    { zA: 6.1, zB: 31.6, eastFn: () => 492.25, nz: 30 },
  ]
  const nx = 10
  for (const sec of sections) {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    for (let j = 0; j <= sec.nz; j++) {
      const z = sec.zA + ((sec.zB - sec.zA) * j) / sec.nz
      const xW = westWallXAt(z) + 0.04
      const xE = sec.eastFn(z)
      const yW = westWallTopAt(z) - 0.05
      const yE = sec.zB <= -41.0 ? floor - 0.03 : floor + 0.06
      for (let i = 0; i <= nx; i++) {
        const t = i / nx
        const x = xW + (xE - xW) * t
        const crown = Math.sin(t * Math.PI) * 0.12
        const y = yW + (yE - yW) * t + crown
        pos.push(x, y, z)
        uv.push(x * 0.45, -z * 0.45)
      }
    }
    const stride = nx + 1
    for (let j = 0; j < sec.nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * stride + i
        idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    parts.push(g)
  }
  return mergeGeometries(parts)
})()

const bedTreeSites: [number, number, number][] = []
for (const { z0, z1 } of promenadeBeds)
  for (const [x, off] of [
    [489.55, 2.2],
    [491.15, 4.2],
  ] as const)
    for (let z = z0 + off; z < z1 - 1.2; z += 4.4) bedTreeSites.push([x, grandstandSlopeY(x, z) - 0.04, z])
// Lower slope trees seated cleanly on the continuous grass embankment (video 1 00:28–00:32 & video 2 00:00–00:06)
for (let z = 9.0; z <= 29.2; z += 4.8) {
  const foot = westWallXAt(z)
  const x = foot + 2.5 + 0.65 * Math.sin(z * 0.5)
  bedTreeSites.push([x, grandstandSlopeY(x, z) - 0.04, z])
}

// Bare winter trees: limewashed lower trunks with a fan of fine twiggy branches,
// as in the December promenade photos (reference image).
const winterWhite: BufferGeometry[] = []
const winterBark: BufferGeometry[] = []
const upAxis = new Vector3(0, 1, 0)
function limb(target: BufferGeometry[], a: Vector3, b: Vector3, r0: number, r1: number, seg: number) {
  const axis = b.clone().sub(a)
  const g = new CylinderGeometry(r1, r0, axis.length(), seg, 1)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(upAxis, axis.clone().normalize()))
  g.translate(a.x + axis.x / 2, a.y + axis.y / 2, a.z + axis.z / 2)
  target.push(g)
}
bedTreeSites.forEach(([tx, ty, tz], ti) => {
  const h = 4.7 + 0.55 * Math.abs(Math.sin(ti * 1.7 + 0.5))
  const rnd = (n: number) => Math.abs(Math.sin(ti * 12.9898 + n * 78.233)) % 1
  const lx = (rnd(1) - 0.5) * 0.22
  const lz = (rnd(2) - 0.5) * 0.22
  const base = new Vector3(tx, ty, tz)
  const top = new Vector3(tx + lx * h, ty + h, tz + lz * h)
  const sleeveTop = new Vector3(tx + lx * 1.05, ty + 1.05, tz + lz * 1.05)
  limb(winterWhite, base, sleeveTop, 0.085, 0.072, 7)
  limb(winterBark, sleeveTop, top, 0.07, 0.028, 6)
  const branches = 6 + (ti % 2)
  for (let j = 0; j < branches; j++) {
    const f = 0.38 + 0.52 * (j / (branches - 1))
    const start = base.clone().lerp(top, f)
    const ang = j * 2.399 + rnd(10 + j) * 0.6
    const spread = 0.55 + rnd(20 + j) * 0.55
    const len = (2.05 - 0.9 * f) * (0.75 + 0.5 * rnd(30 + j))
    const dir = new Vector3(Math.cos(ang) * spread, 0.78 + rnd(40 + j) * 0.4, Math.sin(ang) * spread).normalize()
    const mid = start.clone().addScaledVector(dir, len * 0.55)
    const end = start.clone().addScaledVector(dir, len)
    limb(winterBark, start, mid, 0.028, 0.016, 5)
    limb(winterBark, mid, end, 0.016, 0.006, 4)
    for (let k = 0; k < 2; k++) {
      const fa = ang + (k ? 0.9 : -0.9) + rnd(50 + j * 3 + k) * 0.5
      const fd = new Vector3(Math.cos(fa) * 0.55, 1, Math.sin(fa) * 0.55).normalize()
      const tip = mid.clone().addScaledVector(fd, len * (0.45 + 0.2 * rnd(60 + j * 2 + k)))
      limb(winterBark, mid, tip, 0.011, 0.004, 4)
    }
  }
})
const winterWhiteMesh = mergeGeometries(winterWhite)
const winterBarkMesh = mergeGeometries(winterBark)

// Smooth cast-in-place architectural gray concrete retaining wall + chamfered coping
// along the west grandstand scooter bay, cleanly abutting the rubble wall at z = -50.5,
// the grandstand stairs at z = ±6.75, and ending at the south slope stairs (z = 30.8).
const westWallMesh = (() => {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const ranges: [number, number][] = [
    [nwWallCurve.westSouthZ, standBank.stairs],
    [6.75, 30.8],
  ]
  for (const [zA, zB] of ranges) {
    const steps = Math.ceil((zB - zA) / 0.72)
    let prev: number | null = null
    let dist = 0
    let prevX = westWallXAt(zA),
      prevZ = zA
    for (let s = 0; s <= steps; s++) {
      const z = zA + ((zB - zA) * s) / steps
      const x = westWallXAt(z)
      if (s > 0) dist += Math.hypot(x - prevX, z - prevZ)
      prevX = x
      prevZ = z
      const base = terrainService.getHeight(x - 0.8, z) + 0.04
      const wallH = z > 0 ? 1.24 : bankHeight(x, z) - base + 0.13
      const top = base + wallH
      const i = pos.length / 3
      const prof: [number, number, number][] = [
        [-0.24, base - 0.12, 0.0],
        [0.24, base - 0.12, 0.4],
        [0.2, top - 0.05, wallH + 0.35],
        [0.14, top + 0.04, wallH + 0.45],
        [-0.2, top + 0.04, wallH + 0.8],
        [-0.26, top - 0.04, wallH + 0.9],
      ]
      for (const [dx, py, v] of prof) {
        pos.push(x + dx, py, z)
        uv.push(dist * 0.35, v * 0.35)
      }
      if (prev !== null) {
        for (let k = 0; k < 6; k++) {
          const n = (k + 1) % 6
          idx.push(prev + k, i + k, i + n, prev + k, i + n, prev + n)
        }
      }
      prev = i
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
})()

// Smooth terrain-hugging concrete scooter parking apron between westRoad and the gray concrete wall (video 1 00:26–00:33 & video 2 00:00–00:06).
const scooterBayMesh = (() => {
  const polys = [
    [nwWallCurve.westSouthZ, standBank.stairs],
    [6.9, 31.2],
  ].map(([zA, zB]) => {
    const steps = Math.ceil((zB - zA) / 0.9)
    const roadEdge: [number, number][] = []
    const wallEdge: [number, number][] = []
    for (let s = 0; s <= steps; s++) {
      const z = zA + ((zB - zA) * s) / steps
      const rx = westRoadX(z)
      roadEdge.push([rx + 3.62, z])
      wallEdge.push([z < 0 ? bankWallX(z) : westSlopeFoot(z) + 0.08, z])
    }
    return strip(roadEdge, wallEdge)
  })
  return surface(polys, (x, z) => terrainService.getHeight(x, z) + 0.125, 0.6)
})()

const northScooters: [number, number][] = []
for (let i = 2; i < 36; i++) {
  if (i % 7 === 5 || i === 33) continue
  northScooters.push([-48.81 + i * 1.18, [3, 5, 9, 11, 15, 19, 21, 23, 27, 31, 35][i % 11]])
}
function scooterPose(z: number) {
  const x = westRoadX(z) + 5.43
  const yaw = Math.PI / 2 + Math.atan(westRoadX(z + 0.5) - westRoadX(z - 0.5))
  return { x, y: terrainService.getHeight(x, z) + 0.135, yaw }
}

// Narrow rubber wedges and parking stripes drape across the short incline.
// Parameter u measures the distance from the asphalt towards the charging rail.
function chargingBay() {
  const pos: number[] = [], rgb: number[] = [], faces: number[] = []
  const paint = new Color()
  function quad(points: number[][], tint: string) {
    const i = pos.length / 3
    paint.set(tint)
    for (const p of points) {
      pos.push(...p)
      rgb.push(paint.r, paint.g, paint.b)
    }
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function at(z: number, u: number, h = 0.139) {
    const x = westRoadX(z) + 3.56 + u
    return [x, terrainService.getHeight(x, z) + h, z]
  }
  for (let z = -49.15; z < -8; z += 0.72) {
    const p = (u: number, v: number, lift = 0) => at(z + v, u, 0.103 + 0.162 * u + lift)
    quad([p(0, 0), p(0, 0.71), p(0.38, 0.71), p(0.38, 0)], '#363a3c')
    quad([p(0.38, 0), p(0.38, 0.71), at(z + 0.71, 0.38, 0.118), at(z, 0.38, 0.118)], '#25282a')
    for (const sign of [-1, 1]) {
      const v = 0.355 + sign * 0.15
      quad([p(0.08,v,0.005), p(0.15,v,0.005), p(0.31,0.355,0.005), p(0.24,0.355,0.005)], '#e6bd53')
    }
  }
  for (let z = -49.4; z < -7.7; z += 1.18) {
    const slant = (westRoadX(z + 0.5) - westRoadX(z - 0.5)) * 0.76 + 0.1
    const stripe = (u: number, side: number) => at(z + (1.75 - u) * slant + side * 0.026, u)
    for (let j = 0; j < 5; j++) {
      const u = 0.46 + j * 0.49
      quad([stripe(u,-1), stripe(u,1), stripe(u+0.49,1), stripe(u+0.49,-1)], '#e3bd56')
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const bayPaint = chargingBay()

const rainHoods = scooterHoods(northScooters
  .filter(([, seed]) => seed % 3 === 0)
  .map(([z, seed]) => ({ ...scooterPose(z), z, seed })))

function northArcade(k: Parking['pieces'], cream: string) {
  // North arcade, viewed from the lawn. Keep the stair mouth open below the fascia.
  const charcoal = '#353c40'
  const bays = arcadePosts
  k.boxes.push([502.3, floor + 4.99, -28.6, 0.24, 2.78, 28.8, '#ece8da'])
  for (const height of [3.72, 4.73, 6.32]) {
    k.boxes.push([502.1, floor + height, -28.6, 0.24, 0.09, 28.86, charcoal])
    k.boxes.push([502.09, floor + height + 0.09, -28.6, 0.25, 0.1, 28.86, '#d0d3cc'])
  }
  for (let i = 0; i < bays.length; i++) {
    const z = bays[i]
    k.boxes.push([502.04, floor + 3.2, z, 0.55, 6.4, 0.48, cream])
    k.boxes.push([502.04, floor + 0.12, z, 0.57, 0.16, 0.5, '#c9c6bb'])
    if (i === 0) continue
    const mid = (z + bays[i - 1]) / 2
    k.boxes.push([502.05, floor + 5.41, mid, 0.28, 0.095, 0.19, '#7b8080', 0, 0, 0.24])
    k.boxes.push([501.98, floor + 5.35, mid, 0.17, 0.04, 0.16, '#fff3d7'])
  }
  // The central former decorative door is the photographed yellow-stair entry.
  for (const door of [-36.86, -32.35, -20.34, -17.78]) {
    k.boxes.push([504.81, floor + 1.22, door, 0.18, 2.38, 1.18, '#303635'])
    k.boxes.push([504.71, floor + 1.2, door, 0.05, 2.28, 1.04, '#454c4b'])
    k.boxes.push([504.67, floor + 1.54, door, 0.04, 1.39, 0.84, '#243236'])
    k.boxes.push([504.6, floor + 1.05, door + 0.37, 0.08, 0.32, 0.034, '#c4c5c2'])
    if (door > -20.5) continue
    const win = door + 1.78
    k.boxes.push([504.81, floor + 1.64, win, 0.17, 1.28, 1.95, charcoal])
    k.boxes.push([504.7, floor + 1.64, win, 0.06, 1.14, 1.82, '#26373e'])
    for (const dz of [-0.6, 0, 0.6]) k.boxes.push([504.65, floor + 1.64, win + dz, 0.045, 1.2, 0.044, '#171e21'])
    k.boxes.push([504.69, floor + 0.97, win, 0.48, 0.08, 2.09, '#bdbbb2'])
    if (door > -40) k.boxes.push([504.61, floor + 1.6, win, 0.035, 1.12, 1.25, '#dcdcd4'])
  }
  // High transoms, drinks cooler, cabinet and extinguishers on the brick section.
  for (const z of [-24.83, -22.96]) {
    k.boxes.push([504.79, floor + 2.7, z, 0.13, 0.98, 1.81, charcoal])
    k.boxes.push([504.71, floor + 2.7, z, 0.06, 0.87, 1.71, '#202d33'])
    k.boxes.push([504.65, floor + 2.7, z, 0.06, 0.9, 0.045, charcoal])
  }
  const cooler = -24.58
  k.boxes.push([504.31, floor + 1.1, cooler, 0.8, 2.1, 1.17, '#32649b'])
  k.boxes.push([503.9, floor + 1.12, cooler, 0.055, 2.02, 1.12, '#dbebed'])
  k.boxes.push([503.86, floor + 1.21, cooler, 0.035, 1.51, 0.98, '#1d3846'])
  k.boxes.push([503.85, floor + 0.24, cooler, 0.045, 0.1, 0.54, charcoal])
  const bottles = ['#52975b', '#edb453', '#b34837', '#b4dfef', '#4f91b2']
  for (let row = 0; row < 5; row++) {
    const y = floor + 0.48 + row * 0.29
    k.boxes.push([503.81, y, cooler, 0.076, 0.035, 0.96, '#d5e5e5'])
    for (let j = 0; j < 8; j++)
      k.cylinders.push([503.8, y + 0.122, cooler + (j - 3.5) * 0.118, 0.083, 0.2, 0.083, bottles[(row + (j >> 1)) % 5]])
  }
  k.boxes.push([503.73, floor + 1.2, cooler, 0.04, 1.55, 0.045, '#fafaf6'])
  k.boxes.push([504.39, floor + 0.53, -21.68, 0.72, 0.96, 1.05, '#adaea7'])
  k.slab([504.39, -21.68, 0.78, 1.12], charcoal, floor + 1.04, 0.055)
  for (const z of [-22.67, -22.43]) {
    k.cylinders.push([504.34, floor + 0.34, z, 0.165, 0.58, 0.165, '#b22e21'])
    k.cylinders.push([504.34, floor + 0.65, z, 0.074, 0.1, 0.074, charcoal])
  }
  k.boxes.push([504.76, floor + 1.81, -25.51, 0.06, 0.6, 0.77, '#f3efea'])
}

export function makeStadium(night: boolean) {
  const k = sportsParking.pieces
  // Reset cached pieces on rebuild (night/day toggle)
  k.boxes.length = 0
  k.walls.length = 0
  k.glass.length = 0
  k.lit.length = 0
  k.roads.length = 0
  k.paving.length = 0
  k.foliage.length = 0
  k.disks.length = 0
  k.cylinders.length = 0
  k.steel.length = 0
  k.rails.length = 0
  k.solids.length = 0
  sportsParking.round.length = 0
  sportsParking.wheels.length = 0
  for (const group of Object.values(sportsParking.vehicles)) group.length = 0

  const white = '#eceee5',
    steel = '#2a564f',
    rack = '#23675c',
    navy = '#24354b',
    redBrick = '#6a352b',
    cream = '#eae6d8',
    graniteDark = '#5d6266',
    graniteCap = '#b8b9b4',
    weathered = '#cbc5b4',
    bannerRed = '#8c2420'
  const [cx, cz] = track

  // Continuous plinth pads for courts, track, and south courts
  // The west end is cut back to the diagonal perimeter in the court surface.
  // End the exposed pads at the painted court edges. The court already has a
  // continuous base, and a second shadow-casting slab just below it causes striping.
  // West part of the old north pad is preserved. The east half is now
  // clipped along the surveyed lawn shoulder instead of hovering over it.
  // Leave the stairwell open all the way to its top riser. Stop the west
  // strip behind the new fence line instead of cantilevering over the bank.
  for(const [a,b,edge] of [[521.8,523.5,-78.69],[523.5,534.5,northEntry.top],[534.5,550,-80.30]]){
    k.slab([(a+b)/2,(edge-51)/2,b-a,-51-edge], '#1a5644', floor-.025, .14)
  }
  k.slab([(standBank.curb + 612) / 2, -45.9, 612 - standBank.curb, 10.2], '#1a5644', floor - 0.025, 0.14)
  k.slab([575, 95, 55, 40], '#b5b4a9', floor - 0.03, 0.16)

  // Dark rectangular stone tiles on the west grandstand promenade (reference image / 211708)
  k.pave([497.5, -5, 9.2, 74], '#666863', floor - 0.004, 0.16)
  // Dark stone promenade edge curb & corner bollards bordering the continuous grass embankment (zero floating flat lawn slabs!)
  for (const { z0, z1 } of promenadeBeds) {
    const len = z1 - z0,
      mid = (z0 + z1) / 2
    k.boxes.push([492.25, floor + 0.14, mid, 0.28, 0.32, len + 0.24, '#646763'])
    k.boxes.push([492.25, floor + 0.31, mid, 0.36, 0.05, len + 0.3, '#8c8f8a'])
    for (let z = z0 + 2.8; z < z1 - 1.8; z += 6.2) {
      if (Math.abs(z) < 8) continue
      k.foliage.push([490.8, grandstandSlopeY(490.8, z) + 0.16, z, 0.46, 0.32, 0.44, '#5a6e3e'])
    }
    for (const bz of [z0 - 0.35, z1 + 0.35]) {
      k.boxes.push([491.85, floor + 0.57, bz, 0.34, 1.1, 0.34, '#b9bcb8'])
      k.boxes.push([491.85, floor + 1.12, bz, 0.38, 0.06, 0.38, '#4a4d4f'])
      k.boxes.push([491.85, floor + 0.04, bz, 0.4, 0.08, 0.4, '#3b3e40'])
    }
  }
  // North promenade. A low granite edge follows the grass, with the playing
  // lines and the two portable nets measured from the same doubles sidelines.
  const edgeLength = standBank.stairs - standBank.fence
  const blocks = Math.ceil(edgeLength / 1.15)
  for (let j = 0; j < blocks; j++) {
    const z = standBank.fence + (j + 0.5) * edgeLength / blocks
    k.slab([standBank.curb, z, 0.17, edgeLength / blocks - 0.006], j % 3 ? '#888b86' : '#92928b', floor + 0.017, 0.19)
  }
  k.slab([483.35, standBank.fence, 19.2, 0.16], '#707874', floor + 0.05, 0.21)
  for (const z of northCourtsZ) {
    // The woven plane is rendered separately from the posts. Keep its
    // actual sagging mesh band solid at walking height (no full court box).
    k.solid([courtX, z, 2 * halfCourt, 0.025], tapeY(0) - 0.76, tapeY(1) - (tapeY(0) - 0.76))
    for (const side of [-1, 1]) {
      const x = courtX + halfCourt * side
      k.cylinders.push([x, floor + 0.79, z, 0.043, 1.58, 0.043, '#e6bd24'])
      k.cylinders.push([x, floor + 1.53, z, 0.053, 0.08, 0.053, '#f6f3d2'])
      k.slab([x + side * 0.24, z, 0.57, 0.28], '#ddaf1c', floor + 0.115, 0.09)
      k.slab([x + side * 0.34, z, 0.29, 0.23], '#f2cb38', floor + 0.145, 0.04)
      for (const dz of [-0.115, 0.115])
        sportsParking.wheels.push([x + side * 0.43, floor + 0.047, z + dz, 0.045, 0.038, 0.045, '#303335', Math.PI / 2])
    }
  }
  // South promenade nets
  for (const bz of netRows) {
    for (const s of [-1, 1]) {
      const px = netX + s * (netW / 2)
      k.boxes.push([px, floor + 0.14, bz, 0.38, 0.22, 0.48, '#d4b12a'])
      k.boxes.push([px, floor + netH / 2 + 0.14, bz, 0.055, netH, 0.055, '#e6e2d4'])
    }
    k.boxes.push([netX, floor + netH + 0.15, bz, netW, 0.06, 0.03, '#f4f1e6'])
    k.boxes.push([netX, floor + 0.3, bz, netW, 0.03, 0.025, '#d8d2c4'])
  }
  // White painted court lines on the dark stone promenade (reference image / 145244)
  for (const [cz, half] of [
    [16, 4.9],
  ] as const) {
    const x0 = 493.55,
      x1 = 501.25,
      z0 = cz - half,
      z1 = cz + half,
      t = 0.045
    for (const zz of [z0, z1])
      k.slab([(x0 + x1) / 2, zz, x1 - x0 + t, t], '#e7e6df', floor + 0.004, 0.006)
    for (const xx of [x0, x1])
      k.slab([xx, cz, t, z1 - z0 + t], '#e7e6df', floor + 0.004, 0.006)
    for (const zz of [z0 + 1.0, z1 - 1.0])
      k.slab([(x0 + x1) / 2, zz, x1 - x0, t * 0.85], '#e7e6df', floor + 0.004, 0.006)
    k.slab([(x0 + x1) / 2, cz, x1 - x0, t * 0.85], '#e7e6df', floor + 0.004, 0.006)
    for (const xx of [x0 + 0.46, x1 - 0.46])
      k.slab([xx, cz, t * 0.85, z1 - z0], '#e7e6df', floor + 0.004, 0.006)
  }
  // Promenade colonnade details: blue vending machines, dual bins, wall AC units (reference image / 145244)
  northArcade(k, cream)
  for (const vz of [14.7]) {
    k.boxes.push([504.3, floor + 1.1, vz, 0.86, 2.2, 1.0, '#2b78c2'])
    k.boxes.push([503.85, floor + 1.34, vz, 0.05, 1.0, 0.78, '#b9d8ee'])
    k.boxes.push([503.84, floor + 1.34, vz, 0.06, 0.86, 0.07, '#2a3440'])
    k.boxes.push([503.86, floor + 2.04, vz, 0.05, 0.26, 0.82, '#3a88cf'])
    k.boxes.push([503.88, floor + 0.42, vz, 0.05, 0.34, 0.8, '#eef0ea'])
  }
  for (const [bz, bn] of [
    [10.55, 2],
    [15.75, 1],
  ] as const) {
    for (let j = 0; j < bn; j++) {
      const zBin = bz + (j - (bn - 1) / 2) * 0.62
      k.boxes.push([504.4, floor + 0.52, zBin, 0.52, 1.04, 0.56, '#3f4448'])
      k.boxes.push([504.12, floor + 0.55, zBin, 0.04, 0.76, 0.46, '#a9aca9'])
      k.boxes.push([504.095, floor + 0.78, zBin, 0.03, 0.16, 0.3, '#3d7a55'])
    }
  }
  for (const az of [8.9, 24.4]) {
    k.boxes.push([504.78, floor + 4.65, az, 0.42, 0.72, 0.98, '#dcdad0'])
    k.boxes.push([504.56, floor + 4.65, az, 0.05, 0.6, 0.74, '#c2c2b8'])
    k.boxes.push([504.52, floor + 4.66, az + 0.12, 0.04, 0.4, 0.4, '#777c7d'])
    for (const s of [-1, 1]) k.boxes.push([504.8, floor + 4.2, az + s * 0.35, 0.08, 0.32, 0.08, '#8b8d88'])
  }

  // Football goals and nets + 2 portable white training goals parked on north & south D-zone aprons (reference image / 145058)
  for (const s of [-1, 1]) {
    const edge = cz + s * local(52.5),
      rear = edge + s * 1.68
    for (const a of [-1, 1]) {
      const x = cx + a * local(3.66)
      k.slab([x, edge, 0.105, 0.105], white, floor + 2.44, 2.44)
      k.slab([x, rear, 0.067, 0.067], white, floor + 2.3, 2.3)
      for (const h of [0.13, 2.35]) k.slab([x, edge + s * 0.84, 0.058, 1.74], white, floor + h, 0.07)
    }
    k.slab([cx, edge, local(7.32) + 0.11, 0.11], white, floor + 2.48, 0.12)
    for (let j = -13; j <= 13; j++) k.slab([cx + j * 0.232, rear, 0.018, 0.024], white, floor + 2.28, 2.28)
    for (let j = 1; j <= 10; j++) k.slab([cx, rear, 6.11, 0.024], white, floor + j * 0.228, 0.018)
    // Portable white training goal
    const gx = cx + s * 18,
      gz = cz + s * local(58.5)
    for (const a of [-1, 1]) {
      k.boxes.push([gx + a * 2.4, floor + 1.0, gz, 0.08, 2.0, 0.08, white])
      k.boxes.push([gx + a * 2.4, floor + 0.08, gz + s * 0.7, 0.08, 0.08, 1.4, white])
    }
    k.boxes.push([gx, floor + 2.0, gz, 4.88, 0.08, 0.08, white])
  }

  // Flagpole Dais (国旗台) inside north D-zone (x=560, z=-64.5) (reference image / 144943)
  const { x: fx, z: fz } = dais
  k.slab([fx, fz, 5.8, 3.4], '#a9a79d', floor + 1.15, 1.15)
  k.slab([fx, fz, 6, dais.halfDepth * 2], '#c8c6bd', floor + dais.y, 0.12)
  for (const { z, y } of daisSteps) {
    k.slab([fx, z, dais.width, dais.run], '#b9b7ad', floor + y, y)
    k.slab([fx, z + dais.run / 2 - 0.03, dais.width, 0.05], '#908d85', floor + y + 0.002, 0.02)
  }
  // Carved pale-grey balustrades around the dais perimeter
  for (const s of [-1, 1]) {
    k.boxes.push([fx + s * 2.75, floor + 1.65, fz, 0.18, 0.85, 3.2, '#c8c6bd'])
    k.boxes.push([fx + s * 1.95, floor + 1.65, fz + 1.55, 1.75, 0.85, 0.18, '#c8c6bd'])
  }
  k.boxes.push([fx, floor + 1.65, fz - 1.55, 5.6, 0.85, 0.18, '#c8c6bd'])
  // 3 slender tapered white/silver flagpoles (17 m center, 15 m flanking)
  for (const [dx, poleH] of [
    [-1.4, 15.0],
    [0, 17.2],
    [1.4, 15.0],
  ] as [number, number][]) {
    k.boxes.push([fx + dx, floor + 1.22 + poleH / 2, fz, 0.12, poleH, 0.12, '#e4e5e0'])
    k.foliage.push([fx + dx, floor + 1.22 + poleH + 0.12, fz, 0.14, 0.14, 0.14, '#d8d9d4'])
  }

  // Green-roofed Referee / Starter Stands (reference image / 145027)
  for (const [rx, rz] of [
    [560, -68.2],
    [524, 44],
  ] as [number, number][]) {
    k.slab([rx, rz, 3.8, 1.8], '#b8b6ad', floor + 1.65, 1.65)
    k.boxes.push([rx, floor + 2.85, rz, 4.1, 0.16, 2.2, '#24584c'])
    for (const sx of [-1.6, 1.6]) {
      k.boxes.push([rx + sx, floor + 2.25, rz - 0.75, 0.08, 1.2, 0.08, '#cfd2ce'])
      k.boxes.push([rx + sx, floor + 2.25, rz + 0.75, 0.08, 1.2, 0.08, '#cfd2ce'])
    }
  }

  // Inferred safe stepped connection from retained high promenade to low courts.
  const sc=southCourtStair
  for(let i=0;i<sc.count;i++){
    const run=(sc.end-sc.start)/sc.count,z=sc.start+(i+.5)*run,h=southCourtStepY(z)
    k.pave([sc.x,z,sc.half*2,run],'#c5c3b9',h,Math.max(.22,h-southCourtFloor+.12))
    k.slab([sc.x,z+run*.47,sc.half*2,.028],'#ddd8c9',h+.004,.014)
  }
  k.pave([sc.x,(sc.end+sc.landingEnd)/2,sc.half*2,sc.landingEnd-sc.end],'#c5c3b9',southCourtFloor,.18)
  for(const side of [-1,1]){
    const x=sc.x+side*(sc.half+.12)
    for(let i=0;i<=sc.count;i+=2){
      const z=sc.start+(sc.end-sc.start)*i/sc.count,h=southCourtStepY(z)
      k.cylinders.push([x,h+.46,z,.055,.92,.055,steel])
    }
    const mid=(sc.start+sc.end)/2,h=(sc.top+sc.bottom)/2
    k.boxes.push([x,h+.94,mid,.055,.055,Math.hypot(sc.end-sc.start,sc.top-sc.bottom),steel,0,Math.atan((sc.top-sc.bottom)/(sc.end-sc.start))])
  }
  const top=floor,bottom=southCourtFloor-.08
  function upperEdge(a:Point,b:Point){
    const [x,z]=a,[u,v]=b,d=Math.hypot(u-x,v-z)
    if(d<.05)return
    const yaw=Math.atan2(u-x,v-z),mx=(x+u)/2,mz=(z+v)/2
    k.boxes.push([mx,(top+bottom)/2,mz,.19,top-bottom,d+.012,'#a5a7a1',yaw])
    k.boxes.push([mx,top+.045,mz,.27,.09,d+.012,'#aeb1aa',yaw])
    k.boxes.push([mx,top+.94,mz,.045,.044,d+.02,steel,yaw])
    k.boxes.push([mx,top+.48,mz,.041,.04,d+.02,steel,yaw])
    for(let i=0;i<=Math.ceil(d/.95);i++){
      const t=i/Math.max(1,Math.ceil(d/.95))
      k.cylinders.push([x+(u-x)*t,top+.48,z+(v-z)*t,.042,.96,.042,steel])
    }
  }
  upperEdge([484,58.6],[sc.x-sc.half-.02,58.6])
  upperEdge([sc.x+sc.half+.02,58.6],[498.65,58.6])
  upperEdge([498.65,58.6],[498.65,southBadmintonNorth])
  upperEdge([498.65,southBadmintonNorth],[516.2,southBadmintonNorth])
  upperEdge([516.2,southBadmintonNorth],[516.2,58.6])
  const edge=southCourtOutline.slice(4,-3)
  for(let i=1;i<edge.length;i++)upperEdge(edge[i-1],edge[i])
  // Basketball hoops
  addNorthCourts(k)
  for (const [x, z] of southCourts) {
    for (const s of [-1, 1]) {
      const post = z + s * local(15.18),
        board = z + s * local(12.8),
        rim = z + s * local(12.425)
      k.slab([x, post, 0.68, 0.91], rack, southCourtFloor + 0.28, 0.28)
      k.slab([x, post, 0.2, 0.24], rack, southCourtFloor + 3.44, 3.44)
      k.slab([x, (post + board) / 2, 0.2, Math.abs(post - board)], rack, southCourtFloor + 3.52, 0.19)
      k.boxes.push([x, southCourtFloor + 2.44, (post + board) / 2, 0.1, 0.13, 2.55, rack, 0, Math.atan(0.85) * s])
      k.glass.push([x, southCourtFloor + 3.475, board, local(1.8), 1.05, 0.065, '#96b5bc'])
      for (const a of [-1, 1]) {
        k.slab([x + a * 0.73, board, 0.057, 0.103], white, southCourtFloor + 4, 1.06)
        k.slab([x, board, 1.5, 0.103], white, southCourtFloor + 3.5 + a * 0.5, 0.062)
        k.slab([x + a * 0.246, board - s * 0.046, 0.03, 0.026], white, southCourtFloor + 3.49, 0.45)
        k.slab([x, board - s * 0.046, 0.52, 0.026], white, southCourtFloor + 3.27 + a * 0.215, 0.032)
      }
      for (let j = 0; j < 16; j++) {
        const a = (Math.PI * j) / 8,
          u = x + 0.192 * Math.cos(a),
          v = rim + 0.192 * Math.sin(a)
        k.slab([u, v, 0.032, 0.086, -a], '#d44a27', southCourtFloor + 3.066, 0.032)
        if (j % 2 === 0) k.slab([u, v, 0.018, 0.018], white, southCourtFloor + 3.039, 0.35)
      }
    }
  }

  // Long sides face the courts across the western drain.
  for (const [x, z] of tables) {
    k.slab([x, z, 1.27, 2.28], '#246db4', floor + 0.76, 0.06)
    for (const s of [-1, 1]) {
      k.slab([x + s * 0.615, z, 0.03, 2.24], '#f3f4ef', floor + 0.766, 0.012)
      k.slab([x, z + s * 1.115, 1.23, 0.03], '#f3f4ef', floor + 0.766, 0.012)
      k.boxes.push([x + s * 0.43, floor + 0.677, z, 0.05, 0.05, 1.68, '#a8453c'])
      k.boxes.push([x + s * 0.68, floor + 0.83, z, 0.085, 0.12, 0.075, '#d17a2c'])
      k.slab([x, z + s * 0.94, 0.95, 0.07], '#64352e', floor + 0.055, 0.048)
    }
    k.slab([x, z, 0.02, 2.24], '#f3f4ef', floor + 0.766, 0.012)
    k.slab([x, z, 1.42, 0.035], '#8d4737', floor + 0.91, 0.15)
    k.slab([x, z, 1.46, 0.045], '#d6a169', floor + 0.928, 0.024)
  }
  // Net sports: cylindrical steel posts + crisp top white tape & bottom tension cord;
  // fine woven netting is rendered seamlessly via badmintonNetMesh above.
  for (const [points, h, w, bandH] of [
    [badminton, 1.55, 5.85, 0.78],
    [volley, 2.38, 8.55, 0.98],
  ] as const) {
    for (const [x, z] of points) {
      const netBase=points===badminton?southCourtFloor:floor
      const cross = x === 482,
        a = cross ? Math.PI / 2 : 0
      const postColor = points === volley ? '#d4b43a' : steel
      for (const s of [-1, 1])
        k.cylinders.push([
          x + (cross ? 0 : (s * w) / 2),
          netBase + h / 2,
          z + (cross ? (s * w) / 2 : 0),
          0.072,
          h,
          0.072,
          postColor,
        ])
      k.slab([x, z, w, 0.024, a], white, netBase + h, 0.052)
      k.slab([x, z, w, 0.018, a], '#3d4848', netBase + h - bandH, 0.022)
    }
  }
  // Tennis courts: white-taped nets inside tall black netting cages with yellow corner & green mid posts.
  for (const [x, z] of tennis) {
    // Mesh-only cage planes are otherwise absent from SiteKit collision.
    // Match the existing four closed panels, not the entire playing area.
    for (const s of [-1, 1]) {
      k.solid([x + s * CAGE_HX, z, 0.025, 2 * CAGE_HZ], floor, CAGE_H)
      k.solid([x, z + s * CAGE_HZ, 2 * CAGE_HX, 0.025], floor, CAGE_H)
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        k.boxes.push([x + sx * CAGE_HX, floor + CAGE_H / 2, z + sz * CAGE_HZ, 0.13, CAGE_H, 0.13, '#d8b93a'])
    for (const sx of [-1, 1]) {
      for (const mz of [-CAGE_HZ * 0.34, CAGE_HZ * 0.34])
        k.boxes.push([x + sx * CAGE_HX, floor + CAGE_H / 2, z + mz, 0.11, CAGE_H, 0.11, '#2f8a4f'])
      k.boxes.push([x + sx * CAGE_HX, floor + CAGE_H, z, 0.07, 0.07, CAGE_HZ * 2, '#22292a'])
      k.boxes.push([x + sx * CAGE_HX, floor + 0.05, z, 0.05, 0.05, CAGE_HZ * 2, '#22292a'])
    }
    for (const sz of [-1, 1]) {
      k.boxes.push([x, floor + CAGE_H / 2, z + sz * CAGE_HZ, 0.11, CAGE_H, 0.11, '#2f8a4f'])
      k.boxes.push([x, floor + CAGE_H, z + sz * CAGE_HZ, CAGE_HX * 2, 0.07, 0.07, '#22292a'])
      k.boxes.push([x, floor + 0.05, z + sz * CAGE_HZ, CAGE_HX * 2, 0.05, 0.05, '#22292a'])
    }
    const netHalf = 5.2
    for (const s of [-1, 1])
      k.slab([x + s * netHalf, z, 0.085, 0.085], '#2c3e3a', floor + 1.07, 1.07)
    k.slab([x, z, netHalf * 2, 0.02], '#3a4542', floor + 1.05, 0.93)
    k.slab([x, z, netHalf * 2, 0.035], '#f3f4ef', floor + 1.07, 0.05)
    k.slab([x, z, 0.045, 0.02], '#f3f4ef', floor + 0.58, 0.98)
  }

  // Perimeter posts and rails; diamond mesh is drawn as textured planes in Stadium().
  function fence(x: number, z: number, endX: number, endZ: number) {
    const d = Math.hypot(endX - x, endZ - z), yaw = Math.atan2(endX - x, endZ - z)
    const base=southCourtFenceFloor(x,z,endX,endZ,floor)
    const north = z < 0 && x <= 523.5
    const n = Math.ceil(d / (north ? 3.2 : 3.05))
    for (let i = 0; i <= n; i++) {
      const u = x + ((endX - x) * i) / n, v = z + ((endZ - z) * i) / n
      if (north) k.cylinders.push([u, base + 2.11, v, 0.078, 4.22, 0.078, '#25483f'])
      else k.slab([u, v, 0.07, 0.07], steel, base + 4.22, 4.22)
    }
    const midX = (x + endX) / 2, midZ = (z + endZ) / 2
    if (north && (x < 474 || z < -75 || endZ < -75))
      k.slab([midX, midZ, 0.2, d + 0.02, yaw], '#888781', base + 0.26, 0.44)
    k.slab([midX, midZ, 0.04, d, yaw], steel, base + 4.2, 0.05)
    k.slab([midX, midZ, 0.035, d, yaw], steel, base + 0.18, 0.04)
  }
  for (const [x, z, u, v] of fences) fence(x, z, u, v)


  // === North Stadium 13-Step Wide Granite Staircase & Granite Entry Plaza (reference image–144923, 144935) ===
  const nRun = (northEntry.top - northEntry.foot) / northEntry.steps
  for (let i = 0; i < northEntry.steps; i++) {
    const sz = northEntry.foot + (i + 0.5) * nRun
    const sh = northEntry.from + ((northEntry.to - northEntry.from) * (i + 1)) / northEntry.steps
    // Tread color '#c8c7bf' intentionally distinct from main west stairs '#d4d1c7'
    k.pave([northEntry.x, sz, northEntry.half * 2, nRun], '#c8c7bf', sh, 0.36)
    k.slab([northEntry.x, sz - nRun * 0.44, northEntry.half * 2, 0.04], '#e4e3dc', sh + 0.005, 0.032)
  }
  // Sloped dark-grey granite-clad cheek walls & light-grey coping caps flanking the north stairs
  for (const side of [-1, 1] as const) {
    const wx = northEntry.x + side * (northEntry.half + 0.22)
    const segments = northEntry.steps * 2
    const run = northEntry.top - northEntry.foot
    const rise = northEntry.to - northEntry.from
    for (let i = 0; i < segments; i++) {
      const t = (i + 0.5) / segments
      const czWall = northEntry.foot + (northEntry.top - northEntry.foot) * t
      const topY = northEntry.from + (northEntry.to - northEntry.from) * t + 0.72
      k.boxes.push([
        wx,
        topY / 2,
        czWall,
        0.42,
        topY,
        run / segments + 0.01,
        graniteDark,
      ])
    }
    k.boxes.push([wx, northEntry.from+rise/2+.73, northEntry.foot+run/2,
      .52, .15, Math.hypot(run,rise)+.04, graniteCap, 0, -Math.atan2(rise,run)])
  }
  // Grey granite tiled top landing plaza connecting north stairs, basketball court gate, and track curve
  k.pave([529, -70.6, 14.0, 13.2], '#8e908c', floor - 0.006, 0.18)
  // Steel gate header frame at top of north stairs mounting the 温馨提示 signboard (two flanking struts clear the text)
  for (const px of [northEntry.x - northEntry.half + 0.2, northEntry.x + northEntry.half - 0.2]) {
    k.boxes.push([px, floor + 2.0, -77.12, 0.1, 4.0, 0.1, steel])
  }
  k.boxes.push([northEntry.x, floor + 3.92, -77.12, northEntry.half * 2 - 0.3, 0.08, 0.08, steel])
  k.boxes.push([northEntry.x, floor + 2.38, -77.12, northEntry.half * 2 - 0.3, 0.06, 0.06, steel])
  for (const sx of [northEntry.x - 1.0, northEntry.x + 1.0]) {
    k.boxes.push([sx, floor + 3.15, -77.12, 0.07, 1.54, 0.07, steel])
  }
  // Open double wire-mesh gate doors swung inward so the stair top stays unobstructed
  for (const side of [-1, 1] as const) {
    const gx = northEntry.x + side * 4.5
    k.slab([gx, -76.0, 0.05, 2.1], steel, floor + 2.1, 2.1)
    k.slab([gx, -74.95, 0.07, 0.07], steel, floor + 2.1, 2.1)
    k.slab([gx, -76.0, 0.08, 2.1], steel, floor + 2.15, 0.06)
    k.slab([gx, -76.0, 0.08, 2.1], steel, floor + 0.15, 0.06)
  }
  // Dark-grey hooded 3-bin waste cabinet at top-east corner of north stairs (reference image / 144923)
  k.boxes.push([534.7, floor + 0.72, -76.2, 0.75, 1.44, 2.1, '#34383c'])
  k.slab([534.7, -76.2, 0.88, 2.25], '#262a2e', floor + 1.5, 0.1)
  // Blue horizontal steel pipe railing along the east grass embankment plateau (reference image)
  for (let i = 0; i <= 6; i++) {
    const rx = 538.0 + i * 1.8
    k.boxes.push([rx, floor + 0.52, -79.4, 0.06, 1.04, 0.06, '#2764a8'])
  }
  for (const rh of [0.38, 0.72, 1.02]) k.boxes.push([543.4, floor + rh, -79.4, 10.9, 0.05, 0.05, '#2764a8'])

  // === Main West Granite Entrance (climbing from raised plaza arcadeY to stadium floor; KEEP '#d4d1c7' count = entry.steps) ===
  const run = (entry.top - entry.foot) / entry.steps
  k.pave([482.31, 0.275, 3.38, 12.95], '#cac8bd', arcadeY, 0.24)
  for (let i = 0; i < entry.steps; i++) {
    const x = entry.foot + (i + 0.5) * run,
      h = arcadeY + ((floor - arcadeY) * (i + 1)) / entry.steps
    k.pave([x, 0, run, entry.half * 2], '#d4d1c7', h, 0.4)
    k.slab([x - run * 0.46, 0, 0.04, entry.half * 2], white, h + 0.006, 0.04)
  }
  // One continuous sloping cheek and cap on each side of the west flight.
  const stairLength = Math.hypot(entry.top - entry.foot, floor - arcadeY)
  const inclination = Math.atan2(floor - arcadeY, entry.top - entry.foot)
  for (const side of [-1, 1]) {
    const z = side * (entry.half + 0.22)
    const x = (entry.foot + entry.top) / 2
    const y = (arcadeY + floor) / 2 + 0.65
    k.boxes.push([x + 0.13, y - 0.76, z, stairLength, 1.52, 0.4, graniteDark, 0, 0, inclination])
    k.boxes.push([x, y, z, stairLength + 0.05, 0.12, 0.5, graniteCap, 0, 0, inclination])
  }
  // West grandstand scooter parking & charging bay (video 1 00:26–00:33 & video 2 00:00–00:06):
  // - Continuous black-and-yellow chevron rubber ramp curb along the road edge
  // - Crisp angled yellow parking stall lines
  // - Green e-bike charging bar strictly on the north bay (z < 0, video 1); clean gray concrete wall on south bay (video 2)
  // - Neatly parked scooters tucked inside the bay
  for (const [zA, zB, hasCharger] of [
    [-50.0, -7.8, true],
    [7.8, 30.6, false],
  ] as const) {
    // Green e-bike charging rail & socket boxes along north concrete retaining wall only
    if (hasCharger) {
      for (let z = zA + 0.6; z <= zB - 0.4; z += 1.8) {
        const wx = bankWallX(z) - 0.3
        const dx = bankWallX(z + 0.5) - bankWallX(z - 0.5)
        const yaw = Math.atan2(dx, 1.0)
        const wy = terrainService.getHeight(wx, z) + 0.12
        const grade = terrainService.getHeight(wx, z + 0.5) - terrainService.getHeight(wx, z - 0.5)
        const length = Math.hypot(1, dx, grade)
        k.boxes.push([wx, wy + 0.82, z, 0.06, 0.14, 1.8 * length, '#2d8b46', yaw, -Math.asin(grade / length)])
        k.boxes.push([wx - 0.04, wy + 0.82, z, 0.08, 0.18, 0.14, '#e5e7e2', yaw])
      }
      for (const [z, seed] of northScooters) {
        const { x, y, yaw } = scooterPose(z)
        sportsParking.scooter(x, y, z, yaw, seed)
      }
      continue
    }
    // Black rubber ramp strip with yellow chevron markers along road edge
    for (let z = zA; z <= zB; z += 0.92) {
      const rx = westRoadX(z)
      const dx = westRoadX(z + 0.5) - westRoadX(z - 0.5)
      const yaw = Math.atan2(dx, 1.0)
      const curbX = rx + 3.74
      const cy = terrainService.getHeight(curbX, z) + 0.145
      k.boxes.push([curbX, cy, z, 0.34, 0.06, 0.88, '#282b2e', yaw])
      k.boxes.push([curbX - 0.02, cy + 0.032, z, 0.18, 0.012, 0.28, '#e0b932', yaw])
    }
    // Angled yellow bay lines & neatly aligned parked scooters
    let idxSlot = 0
    for (let z = zA + 0.6; z <= zB - 0.5; z += 1.18) {
      const rx = westRoadX(z)
      const dx = westRoadX(z + 0.5) - westRoadX(z - 0.5)
      const roadYaw = Math.atan2(dx, 1.0)
      const px = rx + 5.25
      const y = terrainService.getHeight(px, z) + 0.128
      k.slab([px, z - 0.52, 2.35, 0.065, roadYaw + 0.28], '#dfb83d', y + 0.012, 0.014)
      const keepScooter = idxSlot % 4 === 1 || idxSlot % 7 === 0
      if (keepScooter) {
        sportsParking.scooter(px + 0.18, y + 0.008, z, Math.PI / 2 + roadYaw, Math.round(Math.abs(z) * 7))
      }
      idxSlot++
    }
  }
  // Dark-green "体能狮" signboard fascia on south end of west grandstand colonnade (video 2 00:02–00:07)
  k.boxes.push([502.12, floor + 4.35, 28.0, 0.18, 2.15, 5.4, '#1c3b28'])
  k.boxes.push([502.02, floor + 4.92, 28.0, 0.04, 0.56, 0.56, '#d9b538'])
  // White CCTV camera poles flanking main entrance (reference image)
  for (const czPole of [-7.2, 7.2]) {
    k.boxes.push([483.2, terraceLift + 2.3, czPole, 0.09, 4.6, 0.09, '#e6e7e2'])
    k.boxes.push([483.05, terraceLift + 4.45, czPole, 0.38, 0.16, 0.22, '#cfd3d6'])
  }

  // === Authentic West Grandstand & Central Red-Brick Rostrum (NO central ground-floor tunnel!) ===
  // Matches reference image–145048, 145141–145244 and user screenshots 1–3.
  // Helper: dark navy-blue vertical-bar steel guardrail segment along X or Z
  const addNavyRailZ = (rx: number, zA: number, zB: number, baseY: number, h = 0.85) => {
    const len = Math.abs(zB - zA),
      midZ = (zA + zB) / 2
    if (len < 0.15) return
    k.boxes.push([rx, baseY + h, midZ, 0.055, 0.055, len, navy])
    k.boxes.push([rx, baseY + 0.22, midZ, 0.045, 0.045, len, navy])
    const bars = Math.max(1, Math.floor(len / 0.85))
    for (let i = 0; i <= bars; i++) {
      const bz = zA + ((zB - zA) * i) / bars
      k.boxes.push([rx, baseY + h / 2, bz, 0.042, h, 0.042, navy])
    }
  }
  // Helper: continuous sloped dark navy-blue vertical-bar handrail running STRAIGHT along X between (x1, y1) and (x2, y2)
  const addSlopedNavyRailX = (rz: number, x1: number, y1: number, x2: number, y2: number, h = 1.15, spacing = 0.28, color = navy) => {
    const xA = x1 <= x2 ? x1 : x2,
      yA = x1 <= x2 ? y1 : y2
    const xB = x1 <= x2 ? x2 : x1,
      yB = x1 <= x2 ? y2 : y1
    const dx = xB - xA,
      dy = yB - yA
    const len = Math.hypot(dx, dy)
    if (len < 0.1) return
    // SiteKit uses YXZ order: Ry(+pi/2) * Rx(pitch) maps local +Z to (+cos(pitch), -sin(pitch), 0)
    const pitch = -Math.atan2(dy, dx)
    const midX = (xA + xB) / 2,
      midY = (yA + yB) / 2
    for (const [rh, thick] of [
      [h, 0.06],
      [h * 0.52, 0.04],
      [0.14, 0.048],
    ] as [number, number][]) {
      k.boxes.push([midX, midY + rh, rz, thick, thick, len + 0.08, color, Math.PI / 2, pitch])
    }
    const bars = Math.max(2, Math.round(dx / spacing))
    for (let i = 0; i <= bars; i++) {
      const t = i / bars
      const bx = xA + dx * t,
        by = yA + dy * t
      k.boxes.push([bx, by + h / 2, rz, 0.042, h, 0.042, color])
    }
  }
  // Each solid riser shares its exact upper face with the walking surface.
  for (const { left, right, z, width, y } of standSteps) {
    const rear = right <= crossWalk.back + 1e-6 && wings.some(wing => wing.rear === z)
    const x = (left + right) / 2
    k.slab([x, z, right - left, width], rear ? '#be9029' : '#aba9a3', floor + y, y + 0.05)
    k.slab([x, z, right - left, width + 0.012], rear ? '#dfa92d' : '#c5c3bb', floor + y + 0.002, 0.036)
    k.steel.push([x + (rear ? -1 : 1) * ((right - left) / 2 - 0.036),
      floor + y + 0.004, z, 0.023, 0.005, width - 0.08, rear ? '#815c23' : '#797871'])
  }

  // --- 1. Central Red-Brick Rostrum (主席台, z = -12.75 .. +4.75) — SOLID GROUND FLOOR, NO TUNNEL ---
  const rMinZ = -12.75,
    rMaxZ = 4.75,
    rMidZ = (rMinZ + rMaxZ) / 2, // -4.0
    rLen = rMaxZ - rMinZ // 17.5
  // Solid ground-floor podium core (closes the fake z=0 through-tunnel completely)
  k.boxes.push([510.4, floor + 1.225, rMidZ, 10.8, 2.45, rLen, weathered])
  // East (track-facing) cream-concrete podium retaining wall + 2 vertical drainage pipes + 2 orange safety cones (reference image)
  k.boxes.push([515.85, floor + 1.225, rMidZ, 0.36, 2.45, rLen, weathered])
  for (const pz of [-9.4, 1.4]) {
    k.boxes.push([516.08, floor + 1.15, pz, 0.12, 2.1, 0.12, '#8b887e'])
    k.boxes.push([516.1, floor + 2.18, pz, 0.14, 0.1, 0.85, '#8b887e'])
    k.boxes.push([516.55, floor + 0.26, pz + 0.9, 0.22, 0.52, 0.22, '#d84a26'])
  }
  // West promenade colonnade: square cream columns, red-brick ground floor, dark band (reference image / 211710)
  k.slab([503.65, rMidZ, 3.3, rLen + 0.4], '#3a3834', floor + 0.05, 0.1)
  k.boxes.push([505.05, floor + 1.72, rMidZ, 0.42, 3.44, rLen, redBrick])
  k.boxes.push([504.82, floor + 0.16, rMidZ, 0.08, 0.32, rLen, '#4d4b44'])
  for (let p = 0; p < 5; p++) {
    const pz = -12.4 + p * 4.2
    k.boxes.push([502.15, floor + 1.73, pz, 0.62, 3.46, 0.62, cream])
  }
  k.boxes.push([502.15, floor + 3.42, rMidZ, 0.7, 0.28, rLen + 0.2, '#3e4246'])
  k.slab([503.55, rMidZ, 3.5, rLen + 0.3], '#d6d3c8', floor + 3.62, 0.16)
  for (let b = 0; b < 4; b++) {
    const dz = -10.3 + b * 4.2
    k.boxes.push([504.8, floor + 1.18, dz, 0.14, 2.24, 1.52, '#25292c'])
    k.glass.push([504.7, floor + 1.18, dz, 0.08, 2.0, 1.32, '#222d33'])
    k.boxes.push([504.65, floor + 1.2, dz, 0.06, 2.05, 0.06, '#4a5256'])
    k.boxes.push([504.64, floor + 1.3, dz + 0.16, 0.05, 0.28, 0.05, '#9aa1a1'])
    k.boxes.push([504.64, floor + 1.3, dz - 0.16, 0.05, 0.28, 0.05, '#9aa1a1'])
    k.boxes.push([504.7, floor + 2.44, dz, 0.08, 0.42, 1.34, '#333d42'])
    k.boxes.push([504.8, floor + 1.62, dz + 1.95, 0.14, 1.34, 1.02, '#25292c'])
    k.glass.push([504.71, floor + 1.62, dz + 1.95, 0.08, 1.2, 0.88, '#28343b'])
    k.boxes.push([504.66, floor + 1.62, dz + 1.95, 0.05, 1.22, 0.05, '#4a5256'])
    if (b === 1 || b === 2) k.boxes.push([504.55, floor + 2.55, dz + 1.55, 0.42, 0.62, 0.78, '#d5d1c6'])
    ;(night ? k.lit : k.boxes).push([
      504.62,
      floor + 5.15,
      dz,
      0.16,
      0.22,
      0.34,
      night ? '#ffe2a8' : '#d8d2c4',
    ])
  }
  // Wall-mounted AC outdoor units & no-smoking signs on the red-brick ground floor (reference image)
  for (const az of [-9.0, 3.4]) {
    k.boxes.push([504.35, floor + 0.56, az, 0.44, 0.7, 0.94, '#deddd6'])
    k.boxes.push([504.1, floor + 0.56, az + 0.14, 0.05, 0.54, 0.54, '#858b8c'])
    k.boxes.push([504.24, floor + 0.12, az, 0.6, 0.08, 0.98, '#7a7d78'])
    for (const s of [-1, 1]) k.boxes.push([504.28, floor + 0.34, az + s * 0.36, 0.56, 0.42, 0.07, '#9a9c97'])
  }
  for (const sz of [-7.55, 0.95]) {
    k.boxes.push([504.82, floor + 2.32, sz, 0.06, 0.5, 0.74, '#f2f1ec'])
    k.boxes.push([504.78, floor + 2.38, sz, 0.04, 0.3, 0.3, '#c44035'])
    k.boxes.push([504.77, floor + 2.3, sz, 0.04, 0.14, 0.5, '#262b2e'])
  }
  // Upper open stage floor slab (y = floor + 2.45)
  k.slab([510.5, rMidZ, 11.1, rLen + 0.2], '#d4d1c7', floor + 2.48, 0.22)
  // West upper red-brick facade (completely clean of red slogan banners!) with 2 pairs of tall dark windows (reference image)
  k.boxes.push([503.65, floor + 6.32, rMidZ, 3.05, 5.7, rLen, redBrick])
  for (const wz of [-11.3, -9.8, 1.8, 3.3]) {
    k.boxes.push([502.1, floor + 6.6, wz, 0.16, 2.66, 1.06, '#2b2d2e'])
    k.glass.push([502.0, floor + 6.6, wz, 0.05, 2.46, 0.9, '#2f4554'])
    for (let m = 0; m < 2; m++)
      k.boxes.push([501.97, floor + 5.88 + m * 0.94, wz, 0.05, 0.06, 0.94, '#1f2326'])
    if (wz === -11.3 || wz === 1.8 || wz === 3.3) {
      // Bottom-hopper pane tilted open toward the promenade.
      k.boxes.push([501.84, floor + 5.58, wz, 0.045, 0.42, 0.84, '#bcc9ce', 0, 0, 0.62])
      k.boxes.push([501.8, floor + 5.38, wz, 0.05, 0.055, 0.9, '#3a4145'])
    }
  }
  // Flanking north & south red-brick piers on east side + tall 4-pane dark windows
  for (const s of [-1, 1] as const) {
    const pierZ = rMidZ + s * 7.6
    // Full-height masonry behind a short side entrance onto the stage.
    k.boxes.push([508.425, floor + 5.75, pierZ, 6.45, 6.6, 2.3, redBrick])
    k.boxes.push([513.725, floor + 7.15, pierZ, 4.15, 3.8, 2.3, redBrick])
    k.boxes.push([514.35, floor + 3.85, pierZ, 2.9, 2.8, 2.3, redBrick])
    k.boxes.push([515.92, floor + 6.35, pierZ, 0.14, 2.62, 1.2, '#2b2d2e'])
    k.glass.push([515.84, floor + 6.35, pierZ, 0.08, 2.44, 1.06, '#314654'])
    for (let m = 0; m < 3; m++)
      k.boxes.push([515.79, floor + 5.55 + m * 0.8, pierZ, 0.06, 0.06, 1.1, '#23282c'])
  }
  // Open white-interior stage recess (back wall at x=505.35, side walls, white ceiling beams, 3 dark brown doors)
  k.boxes.push([505.35, floor + 5.72, rMidZ, 0.24, 6.4, 12.9, '#eeede7'])
  for (const dz of [rMidZ - 4.2, rMidZ + 2.2, rMidZ + 4.1])
    k.boxes.push([505.52, floor + 3.55, dz, 0.08, 2.15, 0.95, '#3c2a24'])
  for (const s of [-1, 1] as const)
    k.boxes.push([508.45, floor + 5.74, rMidZ + s * 6.42, 6.4, 6.36, 0.2, '#eeede7'])
  for (let b = -2; b <= 2; b++)
    k.boxes.push([510.5, floor + 8.72, rMidZ + b * 2.4, 10.4, 0.22, 0.24, '#e2e1da'])
  // Flat rostrum roof with white metal fascia and dark top trim
  k.slab([509.05, rMidZ, 14.6, rLen + 0.5], '#c9cbc6', floor + 9.2, 0.26)
  k.boxes.push([501.82, floor + 9.18, rMidZ, 0.14, 0.34, rLen + 0.56, '#8f9391'])
  k.boxes.push([501.78, floor + 9.39, rMidZ, 0.16, 0.1, rLen + 0.58, '#555b5c'])
  // Dark navy-blue front railing across the open stage lip
  addNavyRailZ(515.75, rMinZ, rMaxZ, floor + 2.48, 0.96)
  // West entry is tucked under the rear rows. Both wings meet the podium.
  const wellHalfZ = rearDoor.half
  for (const { side, zA, zB, rear, oldRear, midAisle, outer, stage } of wings) {
    const len = zB - zA,
      mid = (zA + zB) / 2
    // Two-storey west colonnade: square columns, gallery lights, ground-floor doors and windows
    k.slab([503.65, mid, 3.3, len + 0.2], '#3a3834', floor + 0.05, 0.1)
    // Leave a doorway between the two stretches of the rear wall.
    for (const [segA, segB] of [
      [zA, rear - wellHalfZ - 0.05],
      [rear + wellHalfZ + 0.05, zB],
    ]) {
      if (segB - segA > 0.3) {
        k.boxes.push([505.15, floor + 1.72, (segA + segB) / 2, 0.44, 3.44, segB - segA, '#d8d0be'])
        k.boxes.push([505.2, floor + 5.05, (segA + segB) / 2, 0.36, 2.7, segB - segA, '#cfc6b4'])
      }
    }
    if (side > 0) for (const pz of southPosts)
      k.boxes.push([502.15, floor + 3.2, pz, 0.62, 6.4, 0.62, cream])
    k.boxes.push([502.15, floor + 3.42, mid, 0.7, 0.28, len + 0.2, '#3e4246'])
    k.slab([503.55, mid, 3.5, len + 0.2], '#cfc8b8', floor + 3.62, 0.16)
    k.boxes.push([503.7, floor + 6.42, mid, 3.3, 0.22, len + 0.25, '#3a3e42'])
    k.slab([503.55, mid, 3.55, len + 0.3], '#d5d0c4', floor + 6.38, 0.14)
    // Ground-floor doors, windows and gallery wall lights along each bay
    for (let bay = zA + 2.3; side > 0 && bay < zB - 1.2; bay += 4.6) {
      if (Math.abs(bay - rear) < wellHalfZ + 1.1) continue
      k.boxes.push([504.9, floor + 1.2, bay, 0.14, 2.2, 1.35, '#2a2c2e'])
      k.glass.push([504.82, floor + 1.2, bay, 0.08, 2.0, 1.18, '#2c3a42'])
      // Retain adjacent service doors but do not project their window into
      // the newly opened central stair mouth.
      if (Math.abs(bay + 1.55 - rear) >= wellHalfZ + 0.52) {
        k.glass.push([504.84, floor + 1.62, bay + 1.55, 0.08, 1.2, 0.9, '#314049'])
        k.boxes.push([504.78, floor + 1.62, bay + 1.55, 0.06, 1.28, 0.98, '#5c564c'])
      }
      ;(night ? k.lit : k.boxes).push([
        504.7,
        floor + 5.2,
        bay,
        0.16,
        0.22,
        0.36,
        night ? '#ffe2a8' : '#d9d3c6',
      ])
    }
    for (const dz of side > 0 ? [zA + 4.5, zB - 4.5] : []) {
      k.boxes.push([504.55, floor + 2.62, dz + 1.2, 0.42, 0.64, 0.8, '#d5d1c6'])
    }
    const gaps = [outer, midAisle, stage].sort((a, b) => a - b)
    const bands = (skip: number[], fn: (z0: number, z1: number) => void) => {
      let cursor = zA
      for (const z of skip) {
        const half = z === rear ? wellHalfZ : aisleHalf
        if (z - half > cursor) fn(cursor, z - half)
        cursor = z + half
      }
      if (cursor < zB) fn(cursor, zB)
    }
    // The photographed rear-access stair is an OPEN well in the centre of
    // the eight upper tiers, not a second flight over the yellow treads.
    // Restore the old lateral well to ordinary supported seats, preserving the
    // two genuine plain upper aisles and the lower spectator stairs.
    for (const row of tiers) {
      const { x, y, depth } = row
      const skip = row.front > crossWalk.front ? gaps : [outer, stage, rear].sort((a,b)=>a-b)
      bands(skip, (l, r) => {
        k.slab([x, (l + r) / 2, depth, r - l], '#aaa9a0', floor + y, y + 0.04)
        const count = Math.floor((r - l - 0.28) / 0.55)
        for (let j = 0; j < count; j++) {
          const z = (l + r) / 2 + (j - (count - 1) / 2) * 0.55
          if (z < zA + 0.74 || z > zB - 0.74) continue
          const color = side < 0 ? (z < midAisle ? '#c45540' : '#408457') : z > midAisle ? '#2662a5' : '#dba932'
          k.steel.push([x, floor + y + 0.064, z, 0.26, 0.128, 0.34, '#444b4c'])
          k.boxes.push([x, floor + y + 0.167, z, 0.43, 0.083, 0.49, color, 0, 0, 0.055])
          k.boxes.push([x - 0.202, floor + y + 0.325, z, 0.073, 0.38, 0.49, color, 0, 0, 0.14])
          k.cylinders.push([x - 0.228, floor + y + 0.507, z, 0.075, 0.47, 0.075, color, 0, Math.PI / 2])
        }
      })
    }
    // The original rear entrance approach stays usable from the continuous
    // west colonnade (x=503.15). The genuine open flight now enters at the
    // central bay, so the former side well has no remaining exposed guard.
    // Close the rear facade above the arcade doorway, including the strip
    // between the uppermost row and the sign. No daylight through the rows.
    k.boxes.push([502.12, floor + 1.75, oldRear, 0.32, 3.5, 2.95, cream])
    k.boxes.push([502.31, floor + 0.32, oldRear, 0.075, 0.55, 2.95, graniteDark])
    k.boxes.push([502.3, floor + 2.73, oldRear, 0.09, 0.095, 1.48, '#fff7de'])
    k.slab([505.39, mid, 0.23, len], '#d0cbbe', floor + 6.49, 2.95)
    k.slab([505.15, rear, 0.45, 2.18], '#c6c1b7', floor + 3.62, 0.34)
    k.slab([(crossWalk.back + crossWalk.front) / 2, mid, crossWalk.front - crossWalk.back, len],
      '#888983', floor + crossWalk.y, crossWalk.y + 0.04)
    k.slab([514.25, stage, 2.3, 2.2], '#adaea7', floor + crossWalk.y, crossWalk.y + 0.04)
    // Return wall on the stage side. The opening starts beyond the return.
    k.boxes.push([514.35, floor + 3.875, stage - side * 1.14, 2.9, 2.79, 0.14, cream])
    k.boxes.push([510.53, floor + 5.68, stage - side * 1.14, 10.5, 0.86, 0.17, cream])
    const cheek = stage + side * aisleHalf
    addSlopedNavyRailX(cheek, 513.1, floor + crossWalk.y, 515.4, floor + crossWalk.y, 0.87)
    bands([stage], (l, r) => {
      k.slab([514.95, (l+r)/2, 0.9, r-l], '#9e9e97', floor + frontWalk.y, frontWalk.y + 0.04)
    })
    // Photo reference image: tall grey side walls rise beside the
    // yellow rear staircase, open to the sky; dense dark vertical bars top
    // their entire incline, seen between the two seat colours from the field.
    const wellBack = tiers[9].back, wellFront = crossWalk.back
    const sideSegments = 48
    for (const sign of [-1, 1]) {
      const z = rear + sign * (wellHalfZ + 0.085)
      const dx = (wellFront - rearDoor.x) / sideSegments
      for (let i = 0; i < sideSegments; i++) {
        const x = rearDoor.x + (i + 0.5) * dx
        const top = rearWellCopingTop(x)
        k.slab([x, z, dx + 0.008, 0.16], '#828480', floor + top, top + 0.035)
      }
      const y0 = floor + rearWellCopingTop(wellBack), y1 = floor + rearWellCopingTop(wellFront)
      const run = wellFront - wellBack, rise = y1 - y0
      k.boxes.push([(wellBack+wellFront)/2, (y0+y1)/2, z, 0.17, 0.12,
        Math.hypot(run,rise), '#777b79', Math.PI/2, -Math.atan2(rise,run)])
      addSlopedNavyRailX(z, wellBack, y0 + 0.055, wellFront, y1 + 0.055,
        0.94, 0.145, '#222930')
    }
    bands(gaps, (l, r) => {
      k.slab([515.6, (l+r)/2, 0.4, r-l], weathered, floor + frontWalk.y, frontWalk.y + 0.05)
      addNavyRailZ(515.6, l, r, floor + frontWalk.y, 0.94)
    })
    for (const z of gaps) {
      const h = z === stage ? crossWalk.y : frontWalk.y
      for (const sign of [-1, 1]) {
        const rz = z + sign * (aisleHalf + 0.12)
        for (let i = 0; i < 12; i++) {
          const height = h * (1 - i / 12) + 0.18
          k.slab([515.525 + 0.25 * i, rz, 0.25, 0.22], weathered, floor + height, height + 0.05)
        }
        addSlopedNavyRailX(rz, 515.4, floor + h + 0.25, 518.4, floor + 0.25, 0.93)
      }
    }
    // Grey dual-compartment trash bin tucked neatly beside each mid-stair foot
    const binZ = midAisle + (side < 0 ? 2.15 : -2.15)
    k.boxes.push([516.3, floor + 0.52, binZ, 0.52, 1.04, 1.1, '#484c50'])
    k.boxes.push([516.58, floor + 0.55, binZ, 0.04, 0.82, 0.94, '#b0b3b0'])
    // Deep-red slogan backwall strictly along North/South seating wing (NO bleed behind west rostrum!)
    // Backed on west side by clean cream-stucco upper facade (reference image / 145244)
    const wallZA = zA
    const wallZB = zB
    const wallLen = wallZB - wallZA,
      wallMid = (wallZA + wallZB) / 2
    k.boxes.push([504.55, floor + 7.15, wallMid, 0.32, 1.35, wallLen, bannerRed])
    k.slab([503.35, wallMid, 3.15, wallLen + 0.25], '#3a3e42', floor + 7.85, 0.18)

    // Sloped cream-stucco gable end walls at outer ends (z=-43.0 & z=+31.0) + blue vending machines
    const gableZ = side < 0 ? zA + 0.2 : zB - 0.2
    k.boxes.push([510.2, floor + 2.4, gableZ, 12.2, 4.8, 0.45, weathered])
    k.boxes.push([507.2, floor + 4.9, gableZ, 6.2, 1.4, 0.48, weathered])
    k.slab([510.2, gableZ, 12.4, 0.58], graniteDark, floor + 4.85, 0.24)
    for (const wxOff of [506.2, 507.8])
      k.glass.push([wxOff, floor + 2.1, gableZ + side * 0.24, 0.95, 1.15, 0.08, '#2d3b46'])
    for (const vxOff of [510.2, 511.55]) {
      const vmZ = gableZ + side * 0.72
      k.boxes.push([vxOff, floor + 1.05, vmZ, 1.1, 2.1, 0.85, '#2b78c2'])
      k.glass.push([vxOff, floor + 1.28, vmZ + side * 0.44, 0.86, 0.95, 0.04, '#b8d7f0'])
      k.boxes.push([vxOff, floor + 2.2, vmZ + side * 0.12, 1.24, 0.16, 1.12, '#3a88cf'])
    }
  }

  // Blue-and-white 温馨提示 signboard backing plate mounted cleanly on the gate header frame
  k.boxes.push([529, floor + 3.15, -77.12, 1.88, 0.76, 0.08, '#f0f1ec'])
  k.boxes.push([529, floor + 3.39, -77.17, 1.88, 0.24, 0.04, '#174e91'])

  // Stadium floodlights and the south court poles
  for (const [i, [u, v]] of [
    [523, -46],
    [525, 37],
    [597, -43],
    [597, 29],
    [499, 68],
    [514.5, 68],
    [529.5, 68],
    [544.5, 68],
    [499, 95],
    [514.5, 95],
    [529.5, 95],
    [544.5, 95],
  ].entries()) {
    const isMain = i < 4
    const h = isMain ? 22.0 : 6.6
    if (isMain) {
      // Tapered concrete/steel base collar & angled cross-arm headframe on main 22m towers
      k.slab([u, v, 0.72, 0.72], '#6c7075', floor + 0.65, 0.65)
      k.slab([u, v, 0.42, 0.42], '#252a30', floor + 4.8, 4.2)
      k.boxes.push([u, floor + h - 0.15, v, 2.15, 0.14, 0.18, '#30363c'])
      k.boxes.push([u, floor + h + 0.28, v, 2.15, 0.14, 0.18, '#30363c'])
    }
    k.slab([u, v, isMain ? 0.24 : 0.154, isMain ? 0.24 : 0.154], isMain ? '#2a2f34' : white, floor + h, h)
    for (let j = 0; j < (isMain ? 6 : 2); j++) {
      const dx = ((j % 3) - (isMain ? 1 : 0.5)) * (isMain ? 0.64 : 0.53)
      ;(night ? k.lit : k.boxes).push([
        u + dx,
        floor + h + Math.floor(j / 3) * 0.44,
        v,
        isMain ? 0.56 : 0.5,
        isMain ? 0.39 : 0.37,
        0.26,
        night ? '#fff4d4' : isMain ? '#3b4249' : '#9fa7ac',
        0,
        -0.35,
      ])
    }
  }
  return k
}

// A single stone-and-paint surface avoids flicker from overlapping line meshes.
const northTileStart = -41.8
const northTileDepth = standBank.stairs - northTileStart
function northTileTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 3072
  const c = canvas.getContext('2d')!
  c.fillStyle = '#85847e'
  c.fillRect(0, 0, canvas.width, canvas.height)
  for (let col = 0; col < 24; col++) {
    for (let row = -1; row < 48; row++) {
      const value = 103 + Math.round(Math.sin(col * 78.13 + row * 511.43) * 6 + Math.cos(row * col) * 4)
      const x = col * 32, y = row * 64 + (col % 2) * 32
      c.fillStyle = 'rgb(' + (value + 3) + ',' + (value + 1) + ',' + value + ')'
      c.fillRect(x + 0.6, y + 0.6, 31, 63)
      c.fillStyle = 'rgba(45,43,40,.45)'
      c.fillRect(x, y, 0.7, 64)
      c.fillRect(x, y, 32, 0.7)
    }
  }
  c.scale(canvas.width / 9.15, canvas.height / northTileDepth)
  c.translate(9.15 / 2 - 497.5, -northTileStart)
  c.strokeStyle = '#ebe8dd'
  c.lineWidth = local(0.05)
  for (const z of northCourtsZ) {
    const length = local(6.7), service = local(1.98)
    c.strokeRect(courtX - halfCourt, z - length, halfCourt * 2, length * 2)
    c.beginPath()
    for (const s of [-1, 1]) {
      const single = courtX + s * local(2.59)
      c.moveTo(single, z - length)
      c.lineTo(single, z + length)
      for (const offset of [local(5.94), service]) {
        c.moveTo(courtX - halfCourt, z + s * offset)
        c.lineTo(courtX + halfCourt, z + s * offset)
      }
      c.moveTo(courtX, z + s * service)
      c.lineTo(courtX, z + s * length)
    }
    c.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function promenadeTileTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const c = canvas.getContext('2d')!
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const shade = 88 + ((row * 3 + col * 5) % 7) * 4
      c.fillStyle = `rgb(${shade + 3},${shade + 4},${shade + 1})`
      c.fillRect(col * 64 + 2, row * 64 + 2, 60, 60)
    }
  }
  c.strokeStyle = '#4f524f'
  c.lineWidth = 3.5
  for (let i = 0; i <= 4; i++) {
    c.beginPath()
    c.moveTo(i * 64, 0)
    c.lineTo(i * 64, 256)
    c.stroke()
    c.beginPath()
    c.moveTo(0, i * 64)
    c.lineTo(256, i * 64)
    c.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(9.2 / 1.15, (73.6 - northTileDepth) / 1.15)
  tex.anisotropy = 4
  return tex
}

export function Stadium() {
  const night = false
  useMemo(() => makeStadium(night), [night])
  const texture = useMemo(fieldPaint, [])
  const northSurface = useMemo(() => fieldPaint(true), [])
  const southSurface=useMemo(()=>fieldPaint(false,true),[])
  const tiles = useMemo(promenadeTileTexture, [])
  const northTiles = useMemo(northTileTexture, [])
  const meshMap = useMemo(chainLinkTexture, [])
  const netMap = useMemo(badmintonNetTexture, [])
  useEffect(
    () => () => {
      texture.dispose()
      northSurface.dispose()
      southSurface.dispose()
      meshMap.dispose()
      tiles.dispose()
      northTiles.dispose()
      netMap.dispose()
    },
    [texture, northSurface,southSurface, meshMap, tiles, northTiles, netMap],
  )
  const [x, z, w, d] = paintArea
  const [nx, nz, nw, nd] = northPaintArea
  const [sx,sz,sw,sd]=southPaintArea
  return (
    <>
      <StreetParking layout={sportsParking} />
      <NorthCourtDetails />
      {retainedHighPads.map(([geometry,color],i)=><mesh key={i} geometry={geometry} receiveShadow><meshStandardMaterial color={color} roughness={.87}/></mesh>)}
      <mesh geometry={southLowDeck} receiveShadow><meshStandardMaterial color="#367c70" roughness={.91}/></mesh>
      <mesh receiveShadow position={[sx+sw/2,southCourtFloor,sz+sd/2]} rotation={[-Math.PI/2,0,0]}>
        <planeGeometry args={[sw,sd]}/>
        <meshStandardMaterial map={southSurface} alphaTest={.52} roughness={.83}/>
      </mesh>
      <mesh receiveShadow position={[nx + nw / 2, floor - 0.006, nz + nd / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[nw, nd]} />
        <meshStandardMaterial map={northSurface} alphaTest={0.5} roughness={0.38} />
      </mesh>
      <mesh geometry={tennisCage}>
        <meshStandardMaterial
          color="#121815"
          transparent
          opacity={0.46}
          side={DoubleSide}
          roughness={0.9}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={chainMesh}>
        <meshStandardMaterial
          map={meshMap}
          transparent
          alphaTest={0.28}
          side={DoubleSide}
          roughness={0.55}
          metalness={0.35}
          depthWrite={false}
        />
      </mesh>
      <NorthStandLawn />
      <mesh position={[504.895, floor + 1.72, -22.43]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[7.0, 3.34]} />
        <CampusSurface id="red_brick" repeat={[3.3, 1.36]} color="#904c3a" />
      </mesh>
      <mesh geometry={northNets.net}>
        <meshStandardMaterial map={netMap} color="#77736b" transparent opacity={0.6} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={northNets.binding}>
        <meshStandardMaterial color="#faf8ee" />
      </mesh>
      <mesh geometry={badmintonNetMesh}>
        <meshStandardMaterial
          map={netMap}
          transparent
          opacity={0.86}
          alphaTest={0.06}
          side={DoubleSide}
          roughness={0.86}
          color="#f1f0e7"
          depthWrite={false}
        />
      </mesh>
      <EastSportsHall />
      <mesh geometry={eastNorthPad} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#416b50" repeat={[.65,.65]} />
      </mesh>
      <mesh geometry={winterWhiteMesh} castShadow>
        <meshStandardMaterial color="#e9e8df" roughness={0.84} />
      </mesh>
      <mesh geometry={winterBarkMesh} castShadow>
        <meshStandardMaterial color="#4a3e34" roughness={0.92} />
      </mesh>
      <mesh geometry={westWallMesh} castShadow receiveShadow>
        <CampusSurface id="concrete_pavement" color="#8c9194" repeat={[0.65, 0.65]} double />
      </mesh>
      <mesh geometry={grandstandSlopeMesh} receiveShadow>
        <CampusSurface id="leafy_grass" color="#6c8244" repeat={[0.5, 0.5]} double />
      </mesh>
      <mesh geometry={scooterBayMesh} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#9a9e9a" repeat={[0.52, 0.52]} double />
      </mesh>
      <mesh geometry={bayPaint} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} side={DoubleSide} />
      </mesh>
      <mesh geometry={rainHoods} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.7} side={DoubleSide} />
      </mesh>
      <WestStadiumCorridor />
      <SouthStadiumCorridor />
      <mesh receiveShadow position={[497.5, floor - 0.001, northTileStart + northTileDepth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.15, northTileDepth]} />
        <meshStandardMaterial map={northTiles} roughness={0.47} metalness={0.025} />
      </mesh>
      <mesh receiveShadow position={[497.5, floor - 0.001, -5 + northTileDepth / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.15, 73.6 - northTileDepth]} />
        <meshStandardMaterial map={tiles} roughness={0.86} metalness={0.02} />
      </mesh>
      <mesh receiveShadow position={[x + w / 2, floor, z + d / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, d]} />
        <meshLambertMaterial map={texture} alphaTest={0.52} />
      </mesh>
      {/* West Grandstand Red Backwall Slogan Banners (mounted strictly on north & south wings!) */}
      <CampusSign
        position={[504.718, floor + 1.81, -25.51]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.16}
        color="#174e91"
      >
        温馨提示
      </CampusSign>
      <CampusSign
        position={[504.72, floor + 7.15, -28.0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.86}
        color="#f8f6f0"
      >
        成为最以学生为中心的百年大学
      </CampusSign>
      <CampusSign
        position={[504.72, floor + 7.15, 18.2]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.78}
        color="#f8f6f0"
      >
        以父母之心育人 帮助学生成就梦想
      </CampusSign>
      {/* South grandstand wing 体能狮 signboard (video 2 00:02–00:07) */}
      <CampusSign
        position={[502.0, floor + 4.42, 28.0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.34}
        color="#e6c84a"
      >
        {'体能狮\n湖北恩施学院青少年运动训练中心'}
      </CampusSign>
      {/* Blue-and-white 温馨提示 signboard mounted on the North Stadium Gate header frame (reference image / 144922) */}
      <CampusSign
        position={[529, floor + 3.15, -77.18]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.28}
        color="#174e91"
      >
        温馨提示
      </CampusSign>
    </>
  )
}
