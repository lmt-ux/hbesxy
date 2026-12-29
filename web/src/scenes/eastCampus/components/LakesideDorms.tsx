import { useMemo } from 'react'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { dorms, dormLink } from '../../../config/sitePlan'
import { dormCoveredBikeSolid, dormRodSolids } from '../../../config/dormCollisionPlan'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { CourtyardCars, scooterHoods } from './CourtyardVehicles'
import { DormEntryConcrete, dormCourtConcrete } from './DormEntryParking'
import type { Vehicle } from '../../../engine/components/ParkedCar'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'

const sandstone = '#e5d1ae',
  reveal = '#c7ae8b',
  trim = '#ebebe3',
  iron = '#343637'
const wings = [12, 13] as const
const level = 3.42

// The same bay centres drive the stone reveals, transoms, projecting AC
// shelves and top-storey ribbon windows, so none of the units cross a jamb.
function wing(k: Kit, id: 12 | 13) {
  const [x, z, w, d] = dorms[id]
  const court = id === 12 ? 1 : -1
  const n = id === 12 ? 22 : 26
  const pitch = (w - 1.3) / n
  const stair = id === 12 ? 7 : 6
  const bayX = (i: number) => x + (i + 0.5 - n / 2) * pitch
  const core = bayX(stair)
  k.walls.push([x, 10.52, z, w, 21.04, d, sandstone])
  k.slab([x, z, w + 0.18, d + 0.18], '#938371', 0.56, 0.56)
  k.slab([x, z, w + 1.36, d + 1.5], '#665f56', 21.19, 0.22)
  k.slab([x, z, w + 1.05, d + 1.15], '#c3b396', 21.01, 0.13)
  for (const s of [-1, 1]) {
    const face = z + (s * d) / 2
    const front = s === court
    const bikeSide = id === 12 && s === -1
    const out = (distance: number) => face + s * distance
    const box = (u: number, y: number, offset: number, a: number, b: number, depth: number, tint: string) =>
      k.boxes.push([u, y, out(offset), a, b, depth, tint])
    for (const h of [3.58, 17.29]) {
      box(x, h, 0.21, w + 0.48, 0.33, 0.49, '#82786b')
      box(x, h + 0.21, 0.26, w + 0.61, 0.095, 0.63, '#bbb099')
      box(x, h - 0.2, 0.14, w + 0.32, 0.077, 0.36, '#584f47')
    }
    for (let i = 0; i <= n; i++) {
      const u = bayX(i) - pitch / 2
      box(u, 10.77, 0.09, 0.26, 20.5, 0.27, '#ecd9b6')
      if (i % 4 === 0 || i === n) {
        k.cylinders.push([u + 0.18, 10.65, out(0.25), 0.074, 20.78, 0.074, '#c9ba9f'])
        for (let f = 0; f < 6; f++) box(u + 0.18, 1.06 + level * f, 0.23, 0.114, 0.065, 0.13, '#9b9183')
      }
    }
    for (let i = 0; i < n; i++) {
      if ((front && i === stair) || (bikeSide && i === 3)) continue
      const u = bayX(i)
      const direction = i % 2 ? 1 : -1
      for (let f = 0; f < 6; f++) {
        const y = f * level + 1.86
        const seed = Math.floor(10000 * Math.abs(Math.sin(i * 37 + f * 17 + i * f * 3 + id * 7 + s)))
        const color = ['#597382', '#496575', '#516774', '#75898f'][seed % 4]
        const window = (cx: number, width: number, panes: number) => {
          const h = f === 0 ? 2.04 : 1.86
          box(cx, y, 0.025, width + 0.14, h + 0.12, 0.064, trim)
          k.glass.push([cx, y, out(0.066), width, h, 0.035, color])
          box(cx, y + h * 0.244, 0.106, width, 0.061, 0.053, trim)
          for (let j = 1; j < panes; j++) box(cx + width * (j / panes - 0.5), y, 0.107, 0.04, h, 0.044, trim)
          box(cx, y - h * 0.5 - 0.086, 0.111, width + 0.27, 0.086, 0.245, '#cfbb9c')
        }
        if (f === 5) {
          window(u, pitch - 0.64, 4)
          continue
        }
        if (bikeSide && !f) {
          window(u, 1.53, 2)
          continue
        }
        const wide = u + direction * 0.43
        window(wide, 1.21, 2)
        window(u - direction * 0.86, 0.43, 1)
        box(u - direction * 0.39, y, 0.08, 0.19, 2.88, 0.19, '#ddc6a3')
        if (!f) {
          if (id === 13 && !front && u > 366 && i % 2 === 0) {
            box(wide, 0.52, 0.25, 0.79, 0.53, 0.37, '#d7d5cc')
            for (const [diameter, offset, tint] of [[0.43, 0.44, '#65696a'], [0.35, 0.46, '#939795'],
              [0.12, 0.48, '#c0c2bd']] as const)
              k.cylinders.push([wide - 0.1, 0.52, out(offset), diameter, 0.023, diameter, tint, 0, Math.PI / 2])
            for (const dx of [-0.28, 0.28]) box(wide + dx, 0.217, 0.22, 0.057, 0.071, 0.47, iron)
          }
          continue
        }
        const tray = y + 1.03
        box(wide, tray, 0.31, 1.33, 0.093, 0.67, reveal)
        box(wide + 0.035, tray + 0.34, 0.31, 0.86, 0.55, 0.36, '#b3b2a8')
        box(wide, tray + 0.36, 0.502, 0.72, 0.41, 0.024, '#777c79')
        // Narrow iron cages stand free of the glazing. Return both ends to the wall.
        for (const h of [0.08, 0.69]) {
          box(wide, tray + h, 0.623, 1.3, 0.047, 0.047, iron)
          for (const a of [-0.625, 0.625]) box(wide + a, tray + h, 0.33, 0.041, 0.045, 0.58, iron)
        }
        for (let j = 0; j <= 8; j++)
          box(wide - 0.625 + j * 0.15625, tray + 0.38, 0.623, 0.027, 0.61, 0.029, iron)
        if (front) {
          const pipe = wide - direction * 0.56
          k.cylinders.push([pipe, tray - 0.16, out(0.19), 0.038, 0.92, 0.038, '#a79378'])
          box(pipe - direction * 0.12, tray - 0.61, 0.19, 0.26, 0.041, 0.043, '#a79378')
        }
      }
    }
    // Break the long wall at the stair landing and the glazed ground-floor entrance.
    if (front) {
      k.walls.push([core, 11.88, out(-0.65), pitch + 0.24, 23.76, 3.35, '#d9c4a4'])
      k.slab([core, out(-0.65), pitch + 0.54, 3.66], '#6c6760', 23.91, 0.18)
      for (const du of [-1.38, 1.38]) box(core + du, 11.86, 1.08, 0.32, 23.5, 0.33, '#ebdabc')
      for (let f = 1; f <= 5; f++) {
        const cy = f * level + 1.58
        box(core, cy, 1.049, 1.47, 2.78, 0.07, trim)
        k.glass.push([core, cy, out(1.1), 1.34, 2.67, 0.05, '#627784'])
        for (const dx of [-0.23, 0.23]) box(core + dx, cy, 1.14, 0.046, 2.69, 0.04, trim)
        box(core, cy + 0.44, 1.14, 1.37, 0.056, 0.04, trim)
      }
      box(core, 1.63, 1.053, 2.46, 3.13, 0.09, '#484b48')
      for (const du of [-0.57, 0.57]) k.glass.push([core + du, 1.63, out(1.12), 1.08, 2.87, 0.04, '#466575'])
      box(core, 3.34, 1.6, 3.48, 0.16, 1.57, '#776e62')
      k.pave([core, out(2.44), 3.5, 3.05], '#b4afa1', 0.16, 0.17)
    }
    const end = x + (s * w) / 2
    // Narrow stair windows divided by storey, with a recessed central panel.
    for (const a of [-1, 1]) {
      k.walls.push([end + s * 0.105, 10.59, z + a * 4.38, 0.25, 20.88, 5.14, sandstone])
      for (let f = 0; f < 6; f++) {
        const cy = 1.98 + f * level
        k.boxes.push([end + s * 0.05, cy, z + a * 0.86, 0.12, 2.26, 0.91, trim])
        k.glass.push([end + s * 0.119, cy, z + a * 0.86, 0.038, 2.14, 0.8, '#405c6b'])
        k.boxes.push([end + s * 0.15, cy + 0.43, z + a * 0.86, 0.045, 0.06, 0.86, trim])
      }
    }
    for (const h of [3.58, 17.29]) k.boxes.push([end + s * 0.13, h, z, 0.44, 0.37, d + 0.82, '#877c6b'])
  }
}

// The link's other face and its lakeside storefront remain in the lake scene.
function linkFront(k: Kit) {
  const [x, z, w] = dormLink
  const face = x + w / 2
  for (let i = -7; i <= 7; i++) {
    const u = z + i * 1.3
    for (const f of [0, 1]) {
      if (!f && Math.abs(i) <= 1) continue
      const y = 2.11 + 3.7 * f
      k.boxes.push([face + 0.034, y, u, 0.085, 2.82, 0.68, iron])
      k.glass.push([face + 0.098, y, u, 0.049, 2.69, 0.6, '#556d72'])
      for (const dy of [-0.61, 0.53]) k.boxes.push([face + 0.136, y + dy, u, 0.046, 0.053, 0.65, iron])
    }
  }
  k.boxes.push([face + 0.06, 1.75, z, 0.15, 3.36, 4.28, iron])
  for (let i = 0; i < 4; i++) {
    const u = z + (i - 1.5) * 1.03
    k.glass.push([face + 0.17, 1.77, u, 0.11, 3.1, 0.98, '#55787d'])
  }
  for (const side of [-1, 1]) {
    k.cylinders.push([face + 0.298, 1.37, z + side * 0.127, 0.036, 0.76, 0.036, '#abaeaa'])
    for (const y of [1.06, 1.68]) k.boxes.push([face + 0.25, y, z + side * 0.127, 0.104, 0.036, 0.032, iron])
  }
  k.boxes.push([face + 0.25, 2.65, z, 0.08, 0.083, 4.21, iron])
  k.boxes.push([face + 0.79, 3.64, z, 1.78, 0.14, 4.95, '#625f58'])
  k.pave([face + 1.1, z, 2.22, 5.45], '#afa897', 0.188, 0.2)
}

// A continuous through lane with a dark permeable parking strip to the north.
// Maintain open sight lines from the stadium road to the link's entrance.
const court = new Kit()
export const lakesideDormCourtKit=court
const bikes = new Parking()
const cars: Vehicle[] = []
const trees: Plant[] = []
const details = new Streetscape(court)
court.pave([355.3, -57, 4.6, 19.92], '#b9b09e', 0.132, 0.14)
// The through lane joins the identical brushed-concrete apron at x=417.6.
court.pave([387.7, -62.37, 60.6, 4.74], '#656965', 0.119, 0.122)
court.pave([387.7, -52.88, 60.6, 3.36], '#96928a', 0.119, 0.122)
for (const z of [-64.78, -51.15]) court.slab([387.7, z, 60.6, 0.17], '#beb6a6', 0.182, 0.2)
for (const z of [-59.98, -54.58]) court.slab([387.7, z, 60.6, 0.1], '#625d53', 0.129, 0.046)
for (let i = 0; i <= 11; i++) court.slab([357.7 + i * 5.35, -57.28, 0.009, 5.32], '#a5a9a2', 0.126, 0.012)
for (const x of [361.2, 369, 377.3, 385.5, 394.6, 403, 411.45, 419, 427.48]) {
  for (const s of [-1, 1]) {
    const z = s < 0 ? -65.57 : -49.44
    if ((x > 414 && s < 0) || (x < 377 && x > 365)) continue
    trees.push([x, 0, z, 4.7 + 0.55 * Math.sin(x), 3.66, x])
    for (let j = -2; j <= 2; j++)
      court.foliage.push([x + j * 0.57, 0.31, z, 0.82, 0.65, 0.91, j % 2 ? '#466633' : '#36562f'])
  }
}
for (let j = 0; j < 22; j++) {
  const x = 358.8 + 2.68 * j
  if (x > 365 && x < 388) continue
  court.slab([x - 1.32, -62.35, 0.045, 4.35], '#b3ac90', 0.127, 0.015)
  if (j === 12 || j === 16 || j === 19) continue
  cars.push({
    x,
    y: 0.121,
    z: -62.32 + 0.12 * Math.sin(j),
    yaw: (j === 1 ? Math.PI : 0) + 0.024 * Math.sin(x),
    color: ['#22687b', '#dadbd7', '#575c65', '#99adbb', '#e5e4dc', '#465765'][j % 6],
  })
}
// Folding drying racks beyond the last row of cars.
for (let j = 0; j < 6; j++) {
  const x = 374.6 + j * 2.09
  for (const dx of [-0.79, 0.79]) {
    for (const side of [-1, 1]) {
      const a: [number,number,number]=[x + dx, 0.12, -61.02 + side * 0.48]
      const b: [number,number,number]=[x + dx, 1.53, -61.02 - side * 0.38]
      details.stem(a,b,0.019,0.019,'#c3c9cb')
      court.solids.push(...dormRodSolids({x:a[0],y:a[1],z:a[2]},{x:b[0],y:b[1],z:b[2]},.019))
    }
  }
  for (const s of [-1, 1])
    details.stem(
      [x - 0.9, 1.53, -61.02 + s * 0.38],
      [x + 0.9, 1.53, -61.02 + s * 0.38],
      0.024,
      0.024,
      '#bdc3c4',
    )
}

// Sewn covers taper at the seat, swell at the mirrors and drape below the footboard.
const canopies: Parameters<typeof scooterHoods>[0] = []
function coveredBikes() {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const rings = [
    [0.14, 0.395, 0.89, 0],
    [0.45, 0.38, 0.86, 0],
    [0.83, 0.345, 0.77, 0.07],
    [1, 0.34, 0.54, 0.19],
    [1.27, 0.351, 0.19, 0.36],
    [1.33, 0.216, 0.08, 0.36],
    [1.34, 0, 0, 0.36],
  ]
  const count = 18
  for (let i = 0; i < 70; i++) {
    const x = 358 + 0.98 * i
    if (Math.abs(x - 371.3) < 2.3 || i % 17 === 4 || i % 23 === 8) continue
    const z = -53.29 + 0.17 * Math.cos(i * 2.4)
    const yaw = 0.13 * Math.sin(i * 3.7) + 0.12
    const seed = 3 * (2 * i + 1)
    if (i % 5 !== 0 && i % 7 !== 1) {
      bikes.scooter(x, 0.124, z, yaw, seed)
      if (i % 4 === 3 || i % 11 === 2) canopies.push({ x, y: 0.124, z, yaw, seed })
      continue
    }
    bikes.wheels.push([x, 0.341, z - 0.55, 0.22, 0.106, 0.188, '#222528', yaw])
    const first=positions.length/3
    const color = new Color(['#b9baba', '#dcdcd8', '#9da9b0', '#c7bfac'][i % 4])
    rings.forEach(([h, w, d, off], j) => {
      for (let a = 0; a < count; a++) {
        const t = (a * Math.PI * 2) / count
        const fold = 1 + 0.075 * Math.sin(t * 7 + i + h * 1.4) + 0.045 * Math.sin(t * 4 - i)
        const u = w * Math.cos(t) * fold,
          v = d * Math.sin(t) * fold + off
        const b = positions.length / 3
        positions.push(
          x + u * Math.cos(yaw) + v * Math.sin(yaw),
          0.12 + h + (j === 0 ? 0.05 * Math.cos(t * 3 + i) : 0),
          z + v * Math.cos(yaw) - u * Math.sin(yaw),
        )
        colors.push(color.r, color.g, color.b)
        const next = a === count - 1 ? b + 1 - count : b + 1
        if (j) indices.push(b - count, b, next, b - count, next, next - count)
      }
    })
    court.solids.push(dormCoveredBikeSolid(x,z,.12,yaw,positions,first))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const covers = coveredBikes()
const hoods = scooterHoods(canopies)
const rackMesh = details.geometry()
const postLights = [358, 367, 377, 387, 397, 407, 416].flatMap((x) => [-50.42, -65.09].map((z) => ({ x, z })))
for (const { x, z } of postLights) {
  court.cylinders.push([x, 1.15, z, 0.093, 2.3, 0.093, iron])
  for (let j = 0; j < 9; j++) court.cylinders.push([x, 1.55 + j * 0.097, z, 0.172, 0.027, 0.172, iron])
}

export function LakesideDorms() {
  const facade = useMemo(() => {
    const k = new Kit()
    for (const id of wings) wing(k, id)
    linkFront(k)
    for (const { x, z } of postLights)
      k.boxes.push([x, 1.92, z, 0.127, 0.81, 0.127, '#e6e3ce'])
    return k
  }, [])
  return (
    <group name="lakeside-dorms-12-13">
      <SiteKit kit={facade} />
      <SiteKit kit={court} />
      <mesh geometry={dormCourtConcrete} receiveShadow><DormEntryConcrete /></mesh>
      <TreeStand plants={trees} limewash />
      <StreetParking layout={bikes} />
      <CourtyardCars cars={cars} />
      <mesh geometry={hoods} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.73} side={DoubleSide} />
      </mesh>
      <mesh geometry={rackMesh} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.42} metalness={0.34} />
      </mesh>
      <mesh geometry={covers} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.78} side={DoubleSide} />
      </mesh>
      {wings.map((id) => {
        const [x, z, w, d] = dorms[id]
        return (
          <PitchedRoof
            key={id}
            x={x}
            z={z}
            y={21.19}
            w={w + 1.46}
            d={d + 1.65}
            rise={2.05}
            upturn={0.05}
            curve={1.08}
            color="#434954"
          />
        )
      })}
    </group>
  )
}
