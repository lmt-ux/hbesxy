import { useMemo } from 'react'
import { library as f, forecourt as p, plazaLevel } from '../../../config/axisLevels'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { PathLighting } from '../../../engine/components/PathLighting'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import type { XYZ } from '../../../config/planScale'
import { Courses, LibraryStone } from './LibraryStone'
import { LibraryPaving } from './LibraryPaving'

const steps = new Courses(),
  beds = new Courses()
const site = new Detail(),
  k = site.pieces
const trees: Plant[] = [],
  lamps: XYZ[] = []
const width = p.end - p.start,
  center = (p.start + p.end) / 2
const lip = f.base + p.count * p.rise * 2 + 0.25
const inner = p.planter - p.depth / 2,
  outer = inner + p.depth
const lanes = [
  [0, 2 * inner],
  [(p.half + outer) / 2, p.half - outer],
  [-(p.half + outer) / 2, p.half - outer],
]
for (const [z, w] of lanes) {
  const flight = p.count * p.run
  k.slab([center, z, width - 2 * flight, w], '#93918d', f.base + p.rise * p.count, f.base + p.rise * p.count)
  for (let i = 0; i < 2 * p.count; i++) {
    const x = (i < p.count ? p.start : p.end - flight) + ((i % p.count) + 0.5) * p.run
    const y = f.base + (i + 1) * p.rise
    k.slab([x + 0.009, z, p.run - 0.018, w - 0.004], '#535755', y - 0.023, y)
    const n = Math.ceil(w / 1.19)
    for (let j = 0; j < n; j++) {
      const mid = z - w * 0.5 + (w * (j + 0.5)) / n
      steps.blocks.push([x, y - p.rise * 0.5, mid, w / n - 0.008, p.rise, p.run, Math.PI / 2, '#95948e'])
    }
    k.slab([x - 0.096, z, 0.024, w], '#545454', y + 0.0015, 0.012)
  }
}
for (const side of [-1, 1]) {
  const z = side * p.planter
  k.slab([center, z, width - 0.1, p.depth - 0.1], '#726e62', lip - 0.064, lip)
  beds.face(p.start, z, -Math.PI / 2)(-p.depth / 2, p.depth / 2, f.base, lip, 5, 4, 0.15)
  for (const t of [-1, 1]) {
    beds.face(center, z + (t * p.depth) / 2, t < 0 ? Math.PI : 0)(
      -width / 2,
      width / 2,
      f.base,
      lip,
      5,
      4,
      0.16,
    )
    k.slab([center, z + t * (p.depth / 2 - 0.081), width + 0.046, 0.217], '#d9d2c0', lip + 0.06, 0.085)
    k.slab([center + t * (width / 2 - 0.08), z, 0.21, p.depth - 0.34], '#d9d2c0', lip + 0.06, 0.085)
  }
  k.slab([center, z, width - 0.37, p.depth - 0.38], '#524732', lip, 0.081)
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36
    const x = center + Math.min(1.74, Math.max(-1.74, Math.cos(a) * 2.28))
    const v = z + Math.min(1.47, Math.max(-1.47, Math.sin(a) * 2.02))
    k.foliage.push([
      x,
      lip + 0.245,
      v,
      0.78,
      0.65 + 0.05 * Math.sin(i * 2.7),
      0.72,
      i % 3 ? '#375729' : '#476735',
      a,
    ])
  }
  trees.push([center, lip, z, 6.45, 4.7, side * 0.9])
  site.bin(p.end + 0.83, plazaLevel(p.end + 0.83, z), z)
  // Recessed guide lights on the inside edge of the scooter bays.
  for (let j = 0; j <= 10; j++) {
    const x = 188 + 3.06 * j,
      v = side * 18.21,
      y = plazaLevel(x, v)
    k.disk(x, v, 0.138, y + 0.014, '#62676a')
    lamps.push([x, y + 0.022, v])
  }
}

function scooterCourt() {
  // L-shaped row on the southern side in IMG_214617. The west return
  // meets the path to the labs and the east return stops short of the steps.
  const bedY = f.base + 0.39
  k.slab([205.5, 24.6, 21, 3.6], '#575b58', bedY, 0.44)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 8; j++) {
      const x = (i ? 202.95 : 194.14) + 0.83 * j
      k.slab([x, 28.25, 0.047, 1.44], '#c4a13f', 0.131, 0.012)
    }
    k.slab([(i ? 202.95 : 194.14) + 0.83 * 3.5, 27.55, 0.83 * 7, 0.05], '#c4a13f', 0.131, 0.012)
  }
  for (let i = 0; i < 5; i++) {
    for (const v of [23.56, 25.61]) {
      const x = 196.42 + i * 4.38 + (v > 24 ? 0.63 : 0)
      trees.push([
        x,
        bedY,
        v,
        7.04 + 0.65 * Math.sin(i * 8 + v),
        3.68 + 0.44 * Math.sin(i * 3 + v),
        v + i * 1.7,
      ])
      k.disk(x, v, 0.54, bedY + 0.03, '#342b24')
      k.cylinders.push([x + 0.44, bedY + 0.09, v - 0.22, 0.176, 0.124, 0.176, '#2a3032'])
    }
  }
  const yellow = '#c5a044',
    span = 0.895
  function line(x: number, z: number, x2: number, z2: number) {
    const y = plazaLevel(x, z) + 0.016,
      y2 = plazaLevel(x2, z2) + 0.016
    const len = Math.hypot(x2 - x, z2 - z)
    k.boxes.push([
      (x + x2) / 2,
      (y + y2) / 2,
      (z + z2) / 2,
      0.053,
      0.012,
      Math.hypot(len, y2 - y),
      yellow,
      Math.atan2(x2 - x, z2 - z),
      -Math.atan2(y2 - y, len),
    ])
  }
  for (let i = 0; i <= 23; i++) {
    const x = 195.2 + span * i
    line(x, 21.03, x, 22.77)
    if (i === 23) break
    line(x, 21.03, x + span, 21.03)
    if (![3, 9, 10, 16, 22].includes(i)) site.scooter(x + 0.46, plazaLevel(x, 21.9), 21.91, 0, 3 * i + 2)
  }
  for (let i = 0; i <= 4; i++) {
    const z = 22.79 + i * span
    line(216, z, 217.88, z)
    if (i === 4) break
    line(217.88, z, 217.88, z + span)
    if (i % 2 === 0) site.scooter(216.98, f.base, z + 0.48, -Math.PI / 2, i + 7)
  }
  for (const x of [195.18, 215.82]) site.bollard(x, f.base, 26.73)
}
scooterCourt()

function luminaires(night: boolean) {
  const l = new Detail(night),
    batch = night ? l.pieces.lit : l.pieces.boxes
  for (const [x, y, z] of lamps) batch.push([x, y, z, 0.126, 0.018, 0.092, night ? '#ffe5a7' : '#bdbaa8'])
  const heads: XYZ[] = []
  for (const s of [-1, 1]) {
    const x = 210,
      z = 19.62 * s,
      y = plazaLevel(x, z)
    l.poles.stem([x, y, z], [x, y + 8.53, z], 0.121, 0.073, '#49535b', 12)
    l.poles.stem([x, y, z], [x, y + 0.72, z], 0.187, 0.156, '#3f464b', 12)
    l.pieces.steel.push([x, y + 8.51, z, 1.04, 0.072, 0.083, '#474e55'])
    for (const dx of [-0.32, 0.32]) {
      l.pieces.steel.push([x + dx, y + 8.68, z, 0.51, 0.32, 0.18, '#42494f', 0, s * 0.62])
      batch.push([
        x + dx,
        y + 8.62,
        z - s * 0.081,
        0.44,
        0.248,
        0.034,
        night ? '#f3faff' : '#d7dce2',
        0,
        -s * 0.62,
      ])
    }
    heads.push([x, y + 8.63, z - s * 0.17])
  }
  for (const [x, y, z] of trees.slice(2))
    batch.push([x + 0.44, y + 0.156, z - 0.22, 0.118, 0.022, 0.116, '#ffe7bc'])
  return { l, heads }
}
export function LibraryForecourt({ night }: { night: boolean }) {
  const { l, heads } = useMemo(() => luminaires(night), [night])
  return (
    <>
      <LibraryPaving night={night} />
      <mesh receiveShadow position={[205.5, f.base + 0.401, 24.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20.66, 3.26]} />
        <CampusSurface id="flower_mulch" color="#493a2e" repeat={[8, 1.25]} />
      </mesh>
      <LibraryStone courses={steps} night={night} stairs />
      <LibraryStone courses={beds} night={night} />
      <DetailMesh layout={site} />
      <DetailMesh layout={l} />
      <TreeStand plants={trees} limewash />
      {night && <PathLighting heads={heads} radius={10.5} strength={1.82} cool />}
    </>
  )
}
