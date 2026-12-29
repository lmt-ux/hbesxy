import { ZhishanEast } from './SouthCourt'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { windowBays } from '../../../engine/components/WindowBays'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { SchoolCornice, SchoolWingDressing } from '../../../engine/schoolKit'
import { bermHeight, zhijingEastRoad } from '../../../config/zhijingOuter'
import { classroomWings } from '../../../config/sitePlan'
import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import { SelectedLandmark } from '../../../domain/campus'

// The lower lab corridor sits below the sundial square. Leave a physical
// opening through both the main shell and the projecting stone facade.
const portalZ = zhijingEastRoad.stairZ + 56
const portalHead = 0.15 + zhijingEastRoad.sunkenDrop + 3.25
// North courtyard corner passage portals (z = -67.65 => local z = -11.65)
const northPortalMinZ = -13.8
const northPortalMaxZ = -9.5
const northPortalHead = 3.72
const northPortalDepth = 4.6
function eastEntrance(k: Kit, night: boolean) {
  const start = portalZ - zhijingEastRoad.corridorWidth / 2,
    end = portalZ + zhijingEastRoad.corridorWidth / 2
  const frame = '#283638',
    limestone = '#e1ceb1'
  for (const [a, b] of [
    [-26, northPortalMinZ],
    [northPortalMaxZ, start],
    [end, 26],
  ]) {
    k.walls.push([28, portalHead / 2, (a + b) / 2, 20, portalHead, b - a, '#e2d4bc'])
    // Continue the plinth around the sunken side, below the window sills.
    k.walls.push([37.88, -0.82, (a + b) / 2, 0.24, 1.65, b - a, '#cfc2aa'])
  }
  // Back wall behind the recessed East-wing north courtyard portal + sunken east plinth
  const eastBackW = 20 - northPortalDepth
  k.walls.push([
    18 + northPortalDepth + eastBackW / 2,
    portalHead / 2,
    (northPortalMinZ + northPortalMaxZ) / 2,
    eastBackW,
    portalHead,
    northPortalMaxZ - northPortalMinZ,
    '#e2d4bc',
  ])
  k.walls.push([
    37.88,
    -0.82,
    (northPortalMinZ + northPortalMaxZ) / 2,
    0.24,
    1.65,
    northPortalMaxZ - northPortalMinZ,
    '#cfc2aa',
  ])
  // The last pier projects past the corner into the sloping lawn. Return
  // the plinth beneath it to close the cut on the avenue-facing side.
  k.walls.push([37.42, -0.65, -26.19, 1.26, 1.42, 0.51, '#b4a895'])
  k.slab([37.41, -26.24, 1.38, 0.55], '#948a78', 0.096, 0.097)
  const back = zhijingEastRoad.corridorBack - 137
  k.walls.push([
    (18 + back) / 2,
    portalHead / 2,
    portalZ,
    back - 18,
    portalHead,
    zhijingEastRoad.corridorWidth,
    '#e2d4bc',
  ])
  for (const s of [-1, 1]) k.slab([28, 26.045 * s, 20.17, 0.09], '#978f82', 0.72, 0.72)
  for (const [a, b] of [[-26, northPortalMinZ], [northPortalMaxZ, 26]])
    k.slab([17.95, (a + b) / 2, 0.1, b - a], '#978f82', 0.72, 0.72)
  // The flank above the stair landing, and the jambs on either side.
  const face = (a: number, b: number, bottom: number, top: number) => {
    k.walls.push([38.22, (bottom + top) / 2, (a + b) / 2, 0.44, top - bottom, b - a, limestone])
  }
  face(8.6, 25.8, 3.25, 15.9)
  face(8.6, start, -1.6, 3.25)
  face(start, end, portalHead, 3.25)
  const sill = -0.87,
    head = 2.45
  face(end, 25.8, -1.6, sill)
  face(end, 25.8, head, 3.25)
  let prev = end
  for (const z of [21.62, 24.34]) {
    face(prev, z - 0.728, sill, head)
    prev = z + 0.728
    // Recessed glazing, high vents, frosted safety film and interior guards.
    k.steel.push([38.244, 0.79, z, 0.054, head - sill, 1.45, frame])
    for (const [low, top, col, lit] of [
      [sill, -0.32, '#253e42', '#2e4848'],
      [-0.32, 0.37, '#446568', '#557b78'],
      [0.37, 1.17, '#608587', '#87a7a0'],
      [1.17, 1.73, '#8daab0', '#dbefed'],
      [1.73, head, '#54676b', '#abb9ae'],
    ] as const) {
      const bright = night && low >= 0.37
      ;(bright ? k.lit : k.steel).push([
        38.29,
        (low + top) / 2,
        z,
        0.044,
        top - low,
        1.39,
        bright ? lit : col,
      ])
    }
    for (const y of [sill, -0.32, 0.37, 1.74, head]) k.boxes.push([38.344, y, z, 0.105, 0.052, 1.44, frame])
    for (const d of [-0.702, 0.702, -0.129, -0.06]) {
      k.lit.push([
        38.346,
        Math.abs(d) < 0.3 ? 1.05 : 0.79,
        z + d,
        0.102,
        Math.abs(d) < 0.3 ? 1.37 : head - sill,
        0.045,
        frame,
      ])
    }
    for (let j = 0; j < 6; j++)
      k.lit.push([38.382, 1.814 + j * 0.11, z, 0.123, 0.046, 1.36, '#343c3f', 0, 0, -0.39])
    for (let j = -5; j <= 5; j++) k.lit.push([38.383, 0.026, z + j * 0.116, 0.022, 0.64, 0.021, frame])
    k.boxes.push([38.403, 1.04, z - 0.087, 0.033, 0.156, 0.024, '#888f88'])
    k.slab([38.354, z, 0.258, 1.49], '#a89e8d', sill, 0.065)
  }
  face(prev, 25.8, sill, head)
  k.slab([38.47, 23, 0.13, 5.74], '#c9bca6', -1.24, 0.26)
  // Continue the window reveals around the corner facing Sundial Plaza.
  for (let floor = 0; floor < 5; floor++) {
    const y = 2 + floor * 3.61,
      x = 36.19
    k.steel.push([x, y, 26.572, 1.005, 2.0, 0.066, '#405c6c'])
    for (const side of [-1, 1]) {
      k.boxes.push([x + side * 0.503, y, 26.61, 0.054, 2.04, 0.09, frame])
      k.boxes.push([x, y + side * 0.99, 26.61, 1.06, 0.052, 0.09, frame])
    }
    k.boxes.push([x, y - 0.23, 26.61, 1, 0.052, 0.08, frame], [x, y + 0.384, 26.61, 0.045, 1.2, 0.075, frame])
    for (let j = 0; j < 4; j++) k.boxes.push([x, y + 0.63 + 0.093 * j, 26.64, 1, 0.043, 0.11, frame, 0, 0.34])
    k.slab([x, 26.61, 1.17, 0.23], '#bcb4a7', y - 1, 0.068)
  }
}

// The verge hides the lower part of the classroom windows from the road.
// Set sill and condenser levels from the actual apron, including the north rise.
function classroomPair(k: Kit, z: number, recessed: boolean, night: boolean, bay: number) {
  const face = recessed ? 38.024 : 38.44
  const foot = bermHeight(zhijingEastRoad.bermWestX, z - 56)
  const sill = foot + 0.48
  const head = 2.52
  const frame = '#374044'
  const glass = night && bay !== 7
  const half = 0.358
  for (const dir of [-1, 1]) {
    const centre = z + dir * 0.419
    const h = head - sill
    const mid = (sill + head) / 2
    k.steel.push([face + 0.029, mid, centre, 0.052, h, half * 2, frame])
    const rails = [sill, sill + h * 0.355, sill + h * 0.67, head]
    for (let i = 0; i < 3; i++) {
      const y = (rails[i] + rails[i + 1]) / 2
      ;(glass ? k.lit : k.glass).push([face + 0.065, y, centre, 0.028,
        rails[i + 1] - rails[i] - 0.049, half * 2 - 0.059, glass ? '#ffedcb' : '#455f68'])
    }
    for (const y of rails)
      k.steel.push([face + 0.103, y, centre, 0.085, 0.054, half * 2, frame])
    for (const side of [-1, 1])
      k.steel.push([face + 0.104, mid, centre + side * (half - 0.015), 0.088, h, 0.036, frame])
    k.slab([face + 0.117, centre, 0.273, 0.76], '#b8ab96', sill - 0.015, 0.069)
  }
  // Deep jambs and a narrow limestone mullion give each pair its own reveal.
  for (const u of [-0.86, 0, 0.86])
    k.walls.push([face + 0.082, (foot + 3.22) / 2, z + u, 0.174, 3.22 - foot, 0.118, '#d7c4a9'])
  k.walls.push([face + 0.08, 2.862, z, 0.174, 0.64, 1.64, '#d8c8b1'],
    [face + 0.08, foot + 0.19, z, 0.174, 0.48, 1.64, '#cdbda4'])

  // Fan grille, service panel and triangular support brackets.
  const condenser = (y: number, offset: number) => {
    const x = face + 0.355, u = z + offset
    k.boxes.push([x, y, u, 0.322, 0.604, 0.796, '#e4dfcf'])
    for (const [d, depth, color] of [[0.49, 0.164, '#b5b5ad'], [0.443, 0.178, '#323d40'],
      [0.124, 0.193, '#767b79']] as const)
      k.cylinders.push([x + depth, y, u - 0.092, d, 0.021, d / 1.2, color, 0, 0, Math.PI / 2])
    for (let i = -3; i <= 3; i++)
      k.steel.push([x + 0.206, y + i * 0.052, u - 0.092, 0.009, 0.009,
        Math.sqrt(0.214 ** 2 - (i * 0.052) ** 2) * 2 / 1.2, '#8a9391'])
    k.steel.push([x + 0.168, y, u + 0.177, 0.012, 0.573, 0.014, '#a4a8a2'],
      [x + 0.173, y + 0.197, u + 0.282, 0.015, 0.049, 0.125, '#45738c'])
    for (const side of [-1, 1]) {
      const v = u + side * 0.255
      k.steel.push([x - 0.078, y - 0.327, v, 0.573, 0.049, 0.044, frame])
      if (y > 1)
        k.steel.push([x - 0.12, y - 0.47, v, 0.47, 0.036, 0.034, frame, 0, 0, 0.61])
    }
  }
  if (bay % 3 !== 0 || bay === 0) {
    k.slab([face + 0.35, z - 0.42, 0.45, 0.94], '#aba496', foot + 0.105, 0.135)
    condenser(foot + 0.45, -0.42)
  }
  if (bay % 2 === 1 || bay === 4 || bay === 0) condenser(3.023, 0.35)
}

interface HShapedBuildingProps {
  landmark: SelectedLandmark
  position: [number, number, number]
  label: string
  isSelected: boolean
  showLabels: boolean
  isNight: boolean
  onSelect: () => void
}

// Mirrored teaching blocks with the linking wing facing the sundial.
const mullionsNorthOnly = new Kit()
for (const x of [-28, 28]) {
  for (const side of [-1, 1]) {
    mullionsNorthOnly.boxes.push([x + side * 6.12, 9.37, -26.28, 0.56, 18.7, 0.67, '#ded2bb'])
    mullionsNorthOnly.boxes.push([x + side * 8.19, 9.4, -26.28, 2.97, 18.74, 0.4, '#e1d5bd'])
    for (let i = 0; i < 5; i++)
      mullionsNorthOnly.boxes.push([x + side * 8.19, 2 + i * 3.61, -26.51, 1.03, 2.03, 0.07, '#435666'])
  }
  // Real north-facing curtain-wall atrium: narrow charcoal mullions and
  // two glazed bands per storey, full height to the stone sill.
  const w=10.72,h=15.55,bottom=.48,nx=8,ny=10,dx=w/nx,dy=h/ny
  mullionsNorthOnly.boxes.push([x,bottom+h/2,-26.09,w+.30,h+.31,.20,'#414946'])
  for(let row=0;row<ny;row++)for(let j=0;j<nx;j++){
   const xx=x-w/2+(j+.5)*dx, yy=bottom+(row+.5)*dy
   const tile=['#637d86','#80979d','#4e6c78','#738b92','#90a1a2'][((j*13+row*7+Math.round(x))%5+5)%5]
   mullionsNorthOnly.glass.push([xx,yy,-26.24,dx-.068,dy-.068,.075,tile])
   if((j*11+row*7+Math.abs(x))%17===3&&row>1&&row<9){
    mullionsNorthOnly.boxes.push([xx,yy+.24,-26.35,dx-.13,.70,.045,'#42565b',0,.22])
    mullionsNorthOnly.glass.push([xx,yy+.24,-26.39,dx-.25,.58,.045,'#8ba1a5',0,.22])
   }
  }
  for(let j=0;j<=nx;j++)mullionsNorthOnly.boxes.push([x-w/2+j*dx,bottom+h/2,-26.29,.068,h+.13,.11,'#445157'])
  for(let row=0;row<=ny;row++)mullionsNorthOnly.boxes.push([x,bottom+dy*row,-26.29,w+.10,.067,.105,'#48565b'])
  // Match the shallow dark clerestory beneath the original overhanging roof.
  for(let j=-7;j<=7;j++){
   mullionsNorthOnly.glass.push([x+j*1.27,17.65,-26.15,1.22,1.20,.10,'#4f656d'])
   mullionsNorthOnly.boxes.push([x+(j+.5)*1.27,17.65,-26.24,.061,1.28,.08,'#3f4d50'])
  }

  mullionsNorthOnly.slab([x, 0, 24.1, 55.8], '#b9af9b', 20.08, 0.17)
  mullionsNorthOnly.slab([x, 0, 22.3, 53.3], '#6e7473', 19.21, 0.22)
}
const mullionsSouthOnly = new Kit()
for (const x of [-28, 28]) {
  for (const side of [-1, 1]) {
    mullionsSouthOnly.boxes.push([x + side * 6.12, 9.37, 26.28, 0.56, 18.7, 0.67, '#ded2bb'])
    mullionsSouthOnly.boxes.push([x + side * 8.19, 9.4, 26.28, 2.97, 18.74, 0.4, '#e1d5bd'])
    for (let i = 0; i < 5; i++)
      mullionsSouthOnly.boxes.push([x + side * 8.19, 2 + i * 3.61, 26.51, 1.03, 2.03, 0.07, '#435666'])
  }
  for (let i = -3; i <= 3; i++)
    mullionsSouthOnly.boxes.push([x + 1.94 * i, 9.5, 26.26, 0.11, 16, 0.16, '#869ba4'])
  for (let i = -2; i <= 2; i++)
    mullionsSouthOnly.boxes.push([x, 9.5 + i * 3.2, 26.26, 12, 0.14, 0.18, '#a7b0ad'])
  mullionsSouthOnly.slab([x, 0, 24.1, 55.8], '#b9af9b', 20.08, 0.17)
  mullionsSouthOnly.slab([x, 0, 22.3, 53.3], '#6e7473', 19.21, 0.22)
}
const entrance = new Kit()
for (let i = -8; i <= 8; i++) {
  entrance.boxes.push([i * 2, 9, 0, 0.41, 17.95, 0.53, '#e9dfcb'])
  for (let f = 0; f < 5; f++)
    entrance.boxes.push([i * 2 + 0.91, 1.9 + 3.51 * f, 0, 1.33, 2.33, 0.32, '#516479'])
}
entrance.slab([0, 0, 11.8, 4.2], '#394954', 4.16, 0.39)
for (const s of [-1, 1]) entrance.boxes.push([s * 5.13, 2, 0, 0.51, 4, 2.61, '#d9c9ae'])

// Refine only the front linking facade of Zhishan that the video pans
// across. Preserve the shell, main entrance and the north block's detailing.
const zhishanSundialLink=new Kit()
for(let i=-8;i<=8;i++){
 const x=i*2.0, col='#d6c7ac'
 zhishanSundialLink.boxes.push([x,8.1,-.09,.36,16.2,.32,col])
 for(let f=0;f<4;f++){
  const y=2.06+3.8*f
  if(f===0&&Math.abs(i)<2)continue
  for(const dx of [.47,1.14]){
   const xx=x+dx
   zhishanSundialLink.boxes.push([xx,y,-.12,.60,3.07,.20,'#34474e'])
   zhishanSundialLink.glass.push([xx,y,-.24,.49,2.91,.07,(i+f)%3===0?'#81979b':'#56747f'])
   zhishanSundialLink.boxes.push([xx,y+.52,-.29,.56,.06,.075,'#3e4b50'])
  }
 }
 if(i<8)zhishanSundialLink.glass.push([x+1,16.82,-.17,1.57,1.66,.11,'#4b616b'])
}
for(const y of [3.85,7.66,11.44,15.66])zhishanSundialLink.boxes.push([0,y,-.14,35.5,.13,.17,'#c4baa4'])
zhishanSundialLink.boxes.push([0,1.84,-.10,7.0,3.53,.13,'#4c5d61'])
for(const x of [-2.4,-1.2,0,1.2,2.4])zhishanSundialLink.glass.push([x,1.83,-.20,1.10,3.35,.10,'#546e77'])
zhishanSundialLink.slab([0,-.49,11.7,3.65],'#666967',4.16,.27)
for(const s of [-1,1])zhishanSundialLink.boxes.push([s*5.13,1.99,-.44,.53,4.0,2.24,'#d9c9ae'])

export function HShapedBuilding({
  position,
  label,
  isSelected,
  showLabels,
  isNight,
  onSelect,
}: HShapedBuildingProps) {
  const [hovered, setHovered] = useState(false)
  // 学校风格素材库：按工字形三翼尺寸自动挂石材勒脚、空调外机与落水管（与场景逻辑解耦）。
  const dressingWings = useMemo(
    () =>
      classroomWings(Math.sign(position[2])).map(([x, z, w, d], i) => ({
        x: x - position[0],
        z: z - position[2],
        w,
        d,
        height: i === 2 ? 18 : 19,
        floors: 5,
        plinth: i !== 2 && position[2] > 0,
        ac: i !== 2,
        allowAc:
          position[2] < 0
            ? (face: number, _floor: number, along: number) =>
                i === 1 ? face < 0 && along > 3 : face < 0 || along > 3
            : undefined,
        pipes: true,
        bands: true,
        pilasters: i !== 2,
        seed: i + (position[2] > 0 ? 3 : 0),
      })),
    [position],
  )
  const bays = useMemo(() => {
    const k = new Kit()
    const isZhishan = position[2] > 0
    classroomWings(Math.sign(position[2])).forEach(([x, z, w, d], i) => {
      if (i === 2) {
        // Central link outer face is detailed in ZhijingNorth.tsx (north) & ZhishanSouth.tsx (south)
        return
      }
      const offset = x - position[0]
      if (!isZhishan && offset < 0) {
        // Four stone storeys and the continuous glazed clerestory below the eaves.
        for (let j = -12; j <= 12; j++) {
          const u = j * 2.02
          k.boxes.push([-38.06, 8.04, u, 0.09, 16.08, 0.025, '#ae9d83'])
          const glow = isNight && j % 4 !== 0
          ;(glow ? k.lit : k.glass).push([-38.08, 17.56, u, 0.17, 2.72, 2, glow ? '#a4d2ca' : '#455963'])
          k.boxes.push([-38.21, 17.56, u + 1, 0.17, 2.86, 0.08, '#424744'])
        }
        for (let f = 0; f < 4; f++)
          for (const side of [-1, 1]) {
            for (const [i, u] of [1.12, 3.36, 5.6, 7.84, 11.25, 13.92, 16.59, 19.26, 21.93].entries()) {
              const z = u * side,
                y = 2.08 + f * 4
              const door = side === 1 && i === 6 && !f
              const h = door ? 3.82 : 3.15,
                cy = door ? 1.88 : y
              const lit = isNight && (door || (i * 7 + f * 5 + side + 1) % 9 < 3)
              k.boxes.push([-38.1, cy, z, 0.21, h, 1.51, '#354049'])
              ;(lit ? k.lit : k.glass).push([
                -38.22,
                cy,
                z,
                0.06,
                h - 0.13,
                1.38,
                lit ? (f % 2 ? '#ffe1ad' : '#c1e4ef') : '#405463',
              ])
              k.boxes.push([-38.27, cy + 0.47, z, 0.06, 0.067, 1.45, '#363d41'])
              k.boxes.push([-38.27, cy, z, 0.065, h, 0.049, '#424849'])
              if (i < 4) k.walls.push([-38.28, y, u * side - side * 1.1, 0.56, 4, 0.34, '#e3d0ac'])
            }
          }
        for (const y of [16.02, 18.94]) k.slab([-38.42, 0, 1.17, 52.8], '#666963', y, 0.19)
        k.slab([-38.83, 16.59, 1.83, 3.28], '#5f6460', 3.91, 0.16)
      } else if (!isZhishan && offset > 0) {
        // Zhijing East Wing facade facing the outer garden & Library West Plaza (Photo 1):
        // 4 dry-hung stone storeys + recessed middle window bay + bright ground-floor
        // glazed corridor + continuous 5th-floor glazed clerestory under louvered eave.
        for (let j = -12; j <= 12; j++) {
          const u = j * 2.02
          // 5th-floor continuous clerestory glazing
          const glow = isNight && (j >= -3 && j <= 4 ? j % 2 !== 0 : j % 5 === 0)
          ;(glow ? k.lit : k.glass).push([38.08, 17.45, u, 0.18, 2.75, 1.98, glow ? '#ffe6b8' : '#3d515e'])
          k.boxes.push([38.22, 17.45, u + 1, 0.18, 2.86, 0.085, '#3b4144'])
        }
        // Horizontal stone string courses & dark-slate 5th-floor sill / eave bands
        for (const y of [15.92, 18.92]) k.slab([38.42, 0, 1.24, 52.8], '#575c5b', y, 0.22)
        // Wide eave horizontal louver slats visible under the overhanging roof (Photo 1)
        for (let s = 0; s < 5; s++) {
          k.boxes.push([38.35 + s * 0.28, 19.04, 0, 0.07, 0.06, 54.4, '#2d3740'])
        }
        // Projecting north & south stone flank bays vs slightly recessed center section
        // Extend sunken lower stone plinth down to y=-1.6m to ground solidly into the sunken east apron (Photos 10–15)
        eastEntrance(k, isNight)
        for (const side of [-1, 1]) {
          if (side < 0) k.walls.push([38.22, 7.15, side * 17.2, 0.44, 17.5, 17.2, '#e2d2b5'])
          for (let f = 0; f < 4; f++) {
            const y = 2.05 + f * 3.95
            for (const [bi, u] of [1.15, 3.45, 5.75, 8.05, 11.4, 14.1, 16.8, 19.5, 22.2].entries()) {
              const wz = u * side
              // Leave open sunken ground-floor entrance corridor at world z = -37.5 (local wz = +18.5)
              if (f === 0 && wz > portalZ - 2.1) continue
              const recessed = bi < 4
              const wx = recessed ? 38.08 : 38.46
              if (f === 0) {
                classroomPair(k, wz, recessed, isNight, bi)
                if (recessed)
                  k.walls.push([38.225, 1.24, wz - side * 1.12, 0.45, 5.57, 0.34, '#dfceae'])
                continue
              }
              const h = 3.02
              const lit = isNight && ((f === 3 && bi < 4) || (bi * 5 + f * 7 + side + 2) % 8 < 2)
              k.boxes.push([wx, y, wz, 0.2, h, 1.56, '#323c45'])
              ;(lit ? k.lit : k.glass).push([
                wx + 0.11,
                y,
                wz,
                0.06,
                h - 0.14,
                1.42,
                lit ? (f === 3 ? '#ffe0a8' : '#d6ecf7') : '#384c5b',
              ])
              // Window mullions (vertical center + upper transom)
              k.boxes.push([wx + 0.16, y + 0.45, wz, 0.06, 0.065, 1.48, '#363e44'])
              k.boxes.push([wx + 0.16, y, wz, 0.06, h, 0.052, '#3d454a'])
              // Vertical recessed stone piers between center bays
              if (recessed) k.walls.push([38.26, y, wz - side * 1.12, 0.52, 3.95, 0.38, '#dfceae'])
            }
          }
        }
      } else if (offset < 0 || position[2] < 0)
        windowBays(k, [offset, 0, w, d], 19, 5, isNight, [offset < 0 ? 1 : 0])
      // Inner U-courtyard faces are detailed in ZhijingNorth.tsx (north) & ZhishanSouth.tsx (south)
      // Split-wing dark-slate eave gutter fascia & periodic soffit rafters (ZERO courtyard overhang!)
      const wh = i === 2 ? 18 : 19
      const ew = w + 3.2,
        ed = d + 3.2,
        ez = z - position[2]
      for (const s of [-1, 1]) {
        k.boxes.push([offset, wh + 0.06, ez + (s * ed) / 2, ew + 0.16, 0.18, 0.16, '#1f2933'])
        k.boxes.push([offset + (s * ew) / 2, wh + 0.06, ez, 0.16, 0.18, ed + 0.16, '#1f2933'])
      }
      for (let rx = -ew / 2 + 1.5; rx <= ew / 2 - 1.5; rx += 2.6) {
        for (const s of [-1, 1]) {
          k.boxes.push([offset + rx, wh - 0.08, ez + s * (d / 2 + 0.78), 0.11, 0.14, 1.48, '#2b3642'])
        }
      }
      for (let rz = -ed / 2 + 1.5; rz <= ed / 2 - 1.5; rz += 2.6) {
        for (const s of [-1, 1]) {
          k.boxes.push([offset + s * (w / 2 + 0.78), wh - 0.08, ez + rz, 1.48, 0.14, 0.11, '#2b3642'])
        }
      }
    })
    // Entrance canopy steel tension tie-rods, warm underside LED strip & lobby door pull handles
    const entSign = Math.sign(position[2])
    const entZ = -21.15 * entSign
    const outZ = entSign > 0 ? -1 : 1
    for (const tx of [-4.2, -1.6, 1.6, 4.2]) {
      k.boxes.push([tx, 5.38, entZ + outZ * 0.95, 0.055, 0.055, 2.95, '#d6dce0', 0, -outZ * 0.85])
    }
    ;(isNight ? k.lit : k.boxes).push([
      0,
      3.74,
      entZ + outZ * 1.45,
      9.2,
      0.045,
      0.16,
      isNight ? '#ffe2a6' : '#e4dac4',
    ])
    for (const hx of [-0.95, -0.75, 0.75, 0.95]) {
      k.boxes.push([hx, 1.25, entZ + outZ * 0.24, 0.04, 0.82, 0.06, '#d8dee2'])
    }
    return k
  }, [isNight, position[0], position[2]])
  const emissiveColor = isSelected ? '#3b82f6' : hovered ? '#1d4ed8' : isNight ? '#ed8842' : '#000000'
  const emissiveIntensity = isSelected ? 0.25 : hovered ? 0.08 : isNight ? 0.18 : 0

  const renderWing = (px: number, pz: number, w: number, h: number, d: number) => {
    const base = position[2] < 0 && px > 0 ? portalHead : 0
    const hasNorthPortal = position[2] < 0 && Math.abs(px) > 10
    const upperBase = hasNorthPortal ? northPortalHead : base
    const portalMidZ = (northPortalMinZ + northPortalMaxZ) / 2
    const portalSpanZ = northPortalMaxZ - northPortalMinZ
    const northLen = northPortalMinZ - -d / 2
    const southLen = d / 2 - northPortalMaxZ
    const backW = w - northPortalDepth
    const backX = px < 0 ? -northPortalDepth / 2 : northPortalDepth / 2
    const lowerH = upperBase - base
    return (
      <group position={[px, 0, pz]}>
        <mesh position={[0, (h + upperBase) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h - upperBase, d]} />
          <CampusSurface
            id="beige_wall_001"
            color="#e2d4bc"
            repeat={[w / 4, 4.8]}
            emissive={emissiveColor}
            intensity={emissiveIntensity}
          />
        </mesh>
        {hasNorthPortal && lowerH > 0.05 && (
          <>
            <mesh position={[0, base + lowerH / 2, -d / 2 + northLen / 2]} castShadow receiveShadow>
              <boxGeometry args={[w, lowerH, northLen]} />
              <CampusSurface
                id="beige_wall_001"
                color="#e2d4bc"
                repeat={[w / 4, 1.2]}
                emissive={emissiveColor}
                intensity={emissiveIntensity}
              />
            </mesh>
            <mesh position={[0, base + lowerH / 2, northPortalMaxZ + southLen / 2]} castShadow receiveShadow>
              <boxGeometry args={[w, lowerH, southLen]} />
              <CampusSurface
                id="beige_wall_001"
                color="#e2d4bc"
                repeat={[w / 4, 1.2]}
                emissive={emissiveColor}
                intensity={emissiveIntensity}
              />
            </mesh>
            <mesh position={[backX, base + lowerH / 2, portalMidZ]} castShadow receiveShadow>
              <boxGeometry args={[backW, lowerH, portalSpanZ]} />
              <CampusSurface
                id="beige_wall_001"
                color="#e2d4bc"
                repeat={[backW / 4, 1.2]}
                emissive={emissiveColor}
                intensity={emissiveIntensity}
              />
            </mesh>
          </>
        )}
        {/* Overhanging eave & sloped dark slate roof cap */}
        <mesh position={[0, h + 0.5, 0]}>
          <boxGeometry args={[w + 3.2, 1.0, d + 3.2]} />
          <meshLambertMaterial color="#2a3644" />
        </mesh>
        <PitchedRoof x={0} z={0} w={w + 3.2} d={d + 3.2} y={h + 1} rise={2.6} />
        {/* 带倒角的双层次檐口线脚，替代直角墙面收边 */}
        <SchoolCornice x={0} z={0} y={h - 0.5} w={w} d={d} />
      </group>
    )
  }

  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {classroomWings(Math.sign(position[2])).map(([x, z, w, d], i) => (
        <group key={i}>{renderWing(x - position[0], z - position[2], w, i === 2 ? 18 : 19, d)}</group>
      ))}

      {/* Tall vertical glass curtain-wall atrium sections only on Sundial-facing wing end faces.
          Outer gable ends (Zhijing north z=-82 & Zhishan south z=82) are stone facades detailed in
          ZhijingNorth.tsx & ZhishanSouth.tsx. */}
      {[-28, 28].map((wx) =>
        (position[2] > 0 ? [] : [26.1]).map((wz) => (
          <mesh key={`${wx}_${wz}`} position={[wx, 9.5, wz]}>
            <boxGeometry args={[12, 16, 0.2]} />
            <meshBasicMaterial color={isNight ? '#ffd98a' : '#355470'} />
          </mesh>
        )),
      )}

      <SiteKit kit={bays} />
      <SchoolWingDressing wings={dressingWings} />
      {position[2] > 0 && <ZhishanEast night={isNight} />}
      <SiteKit kit={position[2] > 0 ? mullionsNorthOnly : mullionsSouthOnly} />
      <group position={[0, 0, -21.15 * Math.sign(position[2])]}>
        <SiteKit kit={position[2] > 0 ? zhishanSundialLink : entrance} />
      </group>
      {showLabels && (
        <Html zIndexRange={[12, 1]} position={[0, 24, 0]} center style={{ pointerEvents: 'none' }}>
          <div className={`landmark-tag ${isSelected ? 'active' : ''}`}>{label}</div>
        </Html>
      )}
    </group>
  )
}
