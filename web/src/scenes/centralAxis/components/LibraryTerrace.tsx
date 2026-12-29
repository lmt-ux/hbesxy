import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { library as f } from '../../../config/axisLevels'
import { Courses, LibraryStone } from './LibraryStone'
import { LibraryForecourt } from './LibraryForecourt'

const site = new Detail(),
  k = site.pieces
const granite = new Courses()
const steel = '#b1b8bc'
const panels: number[] = [],
  indices: number[] = []

// Each panel spans a pair of clamps; its lower edge follows the rake of the rail.
function balustrade(x: number, z: number, y: number, x2: number, z2: number, y2: number) {
  const n = Math.ceil(Math.hypot(x2 - x, z2 - z) / 1.44)
  const at = (i: number, h: number): [number, number, number] => [
    x + ((x2 - x) * i) / n,
    y + ((y2 - y) * i) / n + h,
    z + ((z2 - z) * i) / n,
  ]
  site.poles.stem(at(0, 1.082), at(n, 1.082), 0.033, 0.033, steel, 10)
  // Each glass pane is a continuous guard, not merely the thin metal uprights.
  const segments=Math.max(1,Math.ceil(Math.abs(y2-y)/.18),n)
  for(let j=0;j<segments;j++){
    const u=j/segments,v=(j+1)/segments,t=(u+v)/2
    const h0=y+(y2-y)*u,h1=y+(y2-y)*v
    k.solid([x+(x2-x)*t,z+(z2-z)*t,Math.hypot(x2-x,z2-z)/segments,.07,Math.atan2(z-z2,x2-x)],Math.min(h0,h1)+.14,Math.abs(h1-h0)+.95)
  }
  for (let i = 0; i <= n; i++) {
    const [a, b, c] = at(i, 0)
    k.metal.push([a, b + 0.53, c, 0.047, 1.08, 0.047, steel])
    k.cylinders.push([a, b + 0.032, c, 0.114, 0.064, 0.114, steel])
    if (i === n) continue
    const start = panels.length / 3
    for (const j of [i + 0.026, i + 0.974]) {
      panels.push(...at(j, 0.167), ...at(j, 0.971))
      for (const h of [0.265, 0.88]) k.metal.push([...at(j, h), 0.064, 0.069, 0.064, '#596168'])
    }
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
}
function stair(from: number, to: number, west: boolean) {
  const run = (to - from) / f.steps,
    rise = (f.y - f.base) / f.steps
  for (let i = 0; i < f.steps; i++) {
    const m = from + (i + 0.5) * run,
      y = f.base + (i + 1) * rise
    const span = west && m >= 227 ? 48.8 : 56
    // A recessed bed under the staggered granite treads keeps all joints closed.
    k.slab([m + Math.sign(run) * 0.012, 0, Math.abs(run) - 0.025, span - 0.025], '#5d6160', y - 0.022, y)
    const step = 1.22
    for (let left = -span / 2; left < span / 2 - 0.001; ) {
      const right = Math.min(span / 2, left + (i % 2 && left === -span / 2 ? step * 0.5 : step))
      granite.blocks.push([
        m,
        y - rise / 2,
        (left + right) / 2,
        right - left - 0.011,
        rise,
        Math.abs(run),
        Math.PI / 2,
        west ? '#b7b6b1' : '#bbbcb6',
      ])
      left = right
    }
    const lip = m - run * 0.34
    for (const dx of [-0.014, 0.014]) k.slab([lip + dx, 0, 0.008, span], '#70716f', y + 0.002, 0.009)
    if (west && m < 227)
      for (const s of [-1, 1]) {
        k.boxes.push([m, y * 0.5, 27.905 * s, Math.abs(run), y - 0.016, 0.22, '#96938c'])
      }
  }
  for (const s of [-1, 1]) {
    if (west) {
      // At the upper treads a return platform takes the rail around the
      // outer edge, leaving both hall doorways accessible from the gallery.
      const edge = 227.08
      const altitude = f.base + ((f.y - f.base) * (edge - from)) / (to - from) + rise * 0.55
      balustrade(from + 0.095, s * 27.67, f.base + 0.12, edge, s * 27.67, altitude)
      balustrade(edge, s * 28.08, f.y, edge, s * 24.47, f.y)
      balustrade(edge, s * 24.47, f.y, to, s * 24.47, f.y)
      k.slab([(227 + to) / 2, s * 26.2, to - 227, 3.6], '#b6b1a8', f.y - 0.026, f.y)
      k.slab([231.5, s * 28.5, 9, 1], '#aeada4', f.y - 0.026, f.y)
      k.slab([227.06, 26.2 * s, 0.143, 3.6], '#c8c6bf', f.y + 0.04, 0.12)
      k.slab([227.79, s * 24.46, 1.58, 0.13], '#c8c6bf', f.y + 0.04, 0.12)
      balustrade(236.05, s * 27.65, f.y, 276, s * 27.65, f.y)
    } else balustrade(from - 0.09, s * 27.65, f.base + 0.12, to, s * 27.65, f.y)
  }
}
stair(f.west, f.landing, true)
// East side of the Library opens at lakeside ground level (shore.level) with NO exterior staircase.
k.slab([(276 + f.landing) / 2, 0, 276 - f.landing, 56], '#999895', f.y - 0.026, f.y)
k.pave([(236 + 276) / 2, 0, 276 - 236, 56], '#b9b7b1', f.y, 0.025)
// The service opening fits below the stair soffit, clear of the corner rail.
const doorX = f.landing - 1.24
k.boxes.push([doorX, f.base + 1.12, -28.025, 2.24, 2.16, 0.12, '#33383b'])
for (const side of [-1, 1]) {
  k.steel.push([doorX + side * 0.532, 1.18, -28.108, 1.04, 2.02, 0.065, '#7b8082'])
  k.metal.push([doorX + side * 0.09, 1.19, -28.17, 0.027, 0.28, 0.054, steel])
  for (let j = 0; j < 7; j++)
    k.steel.push([doorX + side * 0.53, 0.413 + 0.047 * j, -28.16, 0.64, 0.027, 0.042, '#424749', 0, -0.3])
}
k.boxes.push([doorX, 2.397, -28.07, 2.38, 0.16, 0.26, '#8b8881'])
const glass = new BufferGeometry()
glass.setAttribute('position', new Float32BufferAttribute(panels, 3))
glass.setIndex(indices)
glass.computeVertexNormals()

export function LibraryTerrace({ night }: { night: boolean }) {
  return (
    <>
      <LibraryForecourt night={night} />
      <DetailMesh layout={site} />
      <LibraryStone courses={granite} stairs night={night} />
      <mesh geometry={glass}>
        <meshPhysicalMaterial
          color="#79b1ba"
          roughness={0.12}
          clearcoat={0.45}
          transparent
          opacity={0.24}
          depthWrite={false}
          side={DoubleSide}
          forceSinglePass
        />
      </mesh>
    </>
  )
}
