import { useMemo } from 'react'
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { Detail, DetailMesh, stone, steel, tile } from '../../../engine/components/CampusDetail'
import { Kit } from '../../../engine/components/SiteKit'
import { parkingGrade } from '../../../config/westGrade'

const wallBeige = '#ded1b8'
const wallJoint = '#bfb299'
const darkEave = '#2d333b'
const voidDark = '#23282e'
const concrete = '#b7bab7'
const curb = '#a6a8a4'
const yellow = '#e8be3a'

// Twisted Corten-steel ribbon sculpture in Zhishan south courtyard (reference image/150146/150148)
function cortenSculptureGeometry() {
  const verts: number[] = []
  const idx: number[] = []
  const ribbons = 2
  const segs = 28
  for (let r = 0; r < ribbons; r++) {
    const baseAngle = r * Math.PI
    const baseIdx = verts.length / 3
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const y = 0.2 + t * 4.05
      const twist = baseAngle + t * 2.35
      const spread = 0.22 + 0.34 * Math.sin(t * Math.PI)
      const w = 0.36 * (1 - 0.35 * t)
      const cx = Math.cos(twist) * spread
      const cz = Math.sin(twist) * spread
      const nx = -Math.sin(twist) * w
      const nz = Math.cos(twist) * w
      verts.push(cx - nx, y, cz - nz, cx + nx, y, cz + nz)
      if (i > 0) {
        const a = baseIdx + (i - 1) * 2
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Multi-tiered evergreen Deodar cedar (雪松) with whitewashed lower trunk
function addCedar(l: Detail, x: number, y: number, z: number, height: number) {
  const k = l.pieces
  l.poles.stem([x, y - 0.08, z], [x, y + 1.55, z], 0.16, 0.13, '#eeeade', 9)
  l.poles.stem([x, y + 1.55, z], [x, y + height - 0.6, z], 0.125, 0.03, '#4a3d31', 7)
  const tiers = 7
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const ty = y + 1.9 + t * (height - 2.3)
    const rad = (height * 0.24) * (1 - t * 0.78)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3 + i * 0.52
      k.foliage.push([
        x + Math.cos(a) * rad * 0.58,
        ty + 0.12 * Math.sin(j * 2),
        z + Math.sin(a) * rad * 0.58,
        rad * 0.62,
        0.52 - t * 0.16,
        rad * 0.52,
        j % 2 ? '#3f5732' : '#4d653c',
        a,
      ])
    }
  }
  k.foliage.push([x, y + height - 0.15, z, 0.65, 1.05, 0.65, '#465d37', 0])
  // Three green tubular tree support stakes
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3
    l.poles.stem([x + Math.cos(a) * 1.1, y - 0.06, z + Math.sin(a) * 1.1], [x, y + 1.35, z], 0.032, 0.032, '#196e55')
  }
}

// Ornamental deciduous/osmanthus tree with whitewashed trunk, yellow pest-tape band, 3-leg green stake
function addCourtyardTree(l: Detail, x: number, y: number, z: number, height: number, evergreen = true) {
  l.poles.tree(x, y, z, height, true, '#d4c236', false)
  if (!evergreen) return
  const k = l.pieces
  const crownY = y + height * 0.54
  const r = height * 0.27
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9 + x * 0.3
    const elev = Math.sin(i * 1.7) * r * 0.45
    const dist = r * (0.45 + 0.28 * Math.cos(i * 2.3))
    k.foliage.push([
      x + Math.cos(a) * dist,
      crownY + elev,
      z + Math.sin(a) * dist,
      r * 0.62,
      r * 0.56,
      r * 0.62,
      i % 3 === 0 ? '#4d6134' : i % 3 === 1 ? '#3c522d' : '#5e6b3d',
      a,
    ])
  }
}

// Slatted Adirondack-style wooden lounge chair (reference image/150134/150149)
function addLoungeChair(l: Detail, x: number, y: number, z: number, yaw: number, color: string) {
  const { box } = l.facade(x, z, yaw)
  // Legs & armrests
  for (const s of [-0.31, 0.31]) {
    box(s, y + 0.24, 0.2, 0.06, 0.48, 0.08, color)
    box(s, y + 0.19, -0.26, 0.06, 0.38, 0.08, color)
    box(s, y + 0.52, -0.02, 0.11, 0.05, 0.68, color)
  }
  // Slatted seat
  for (let i = 0; i < 5; i++) box(0, y + 0.32 - i * 0.015, 0.22 - i * 0.11, 0.58, 0.035, 0.09, color, l.pieces.boxes, 0, -0.18)
  // Reclined slatted backrest
  for (let i = -2; i <= 2; i++) box(i * 0.115, y + 0.68, -0.27, 0.09, 0.72, 0.035, color, l.pieces.boxes, 0, -0.34)
}

// Rectangular twin-post courtyard lamp column (reference image/150130/150148)
function addFrameLamp(l: Detail, x: number, y: number, z: number, night: boolean) {
  const k = l.pieces
  k.boxes.push(
    [x, y + 0.42, z, 0.24, 0.84, 0.14, '#929697'],
    [x, y + 1.82, z, 0.055, 2.04, 0.11, '#2f3439'],
    [x - 0.11, y + 1.82, z, 0.045, 2.04, 0.11, '#2f3439'],
    [x + 0.11, y + 1.82, z, 0.045, 2.04, 0.11, '#2f3439'],
    [x, y + 2.86, z, 0.29, 0.07, 0.14, '#2f3439'],
    [x, y + 1.8, z, 0.16, 1.9, 0.07, night ? '#ffe49c' : '#d8d2b2', 0, 0],
  )
  if (night) k.lit.push([x, y + 1.8, z, 0.165, 1.9, 0.075, '#ffe8a8'])
}

// Modern inverted-cone top grey pole lamp (reference image/150125/150130)
function addConeLamp(l: Detail, x: number, y: number, z: number, night: boolean) {
  l.poles.stem([x, y - 0.06, z], [x, y + 3.25, z], 0.085, 0.065, '#9ea4a5', 10)
  for (let i = 0; i < 3; i++)
    l.poles.stem([x, y + 2.55 + i * 0.14, z], [x, y + 2.6 + i * 0.14, z], 0.095, 0.095, '#6d7375', 10)
  l.poles.stem([x, y + 3.25, z], [x, y + 3.45, z], 0.13, 0.28, night ? '#ffeaad' : '#d4d3cb', 12)
  l.poles.stem([x, y + 3.45, z], [x, y + 3.65, z], 0.42, 0.34, '#8d9294', 12)
}

function addSouthWingEnd(l: Detail, cx: number) {
  const f = l.facade(cx, 82.06, 0)
  // Clean stone panel joints across the wing end (no blue curtain wall)
  for (let row = 0; row < 12; row++) f.box(0, 1.2 + row * 1.48, 0, 20.05, 0.02, 0.03, wallJoint)
  for (let col = -5; col <= 5; col++) f.box(col * 1.95, 9.5, 0, 0.02, 18.8, 0.03, wallJoint)
  // Deep overhanging dark charcoal soffit fascia
  f.box(0, 18.92, 0.72, 22.8, 0.45, 1.75, darkEave)
  // 3 vertical columns of 5-storey recessed dark-mullioned windows (reference image/150146/150154)
  for (const u of [-5.8, 0, 5.8]) {
    for (let fl = 0; fl < 5; fl++) {
      const fy = fl === 4 ? 16.85 : 2.15 + fl * 3.62
      const fh = fl === 4 ? 2.55 : 2.38
      f.pane(u, fy, 0.04, 2.35, fh, 3, fl < 4)
      f.box(u, fy - fh / 2 - 0.1, 0.11, 2.65, 0.16, 0.24, stone)
      if (fl === 4) f.ac(u + 1.55, 15.85, 0.32)
    }
  }
}

function addInnerCorridorWing(l: Detail, x: number, facing: number) {
  const f = l.facade(x, 67.5, facing > 0 ? Math.PI / 2 : -Math.PI / 2)
  // Continuous dark shadowed open-corridor recess for floors 1-4
  f.box(0, 7.6, -0.02, 28.4, 14.8, 0.35, voidDark)
  // 5 vertical structural cream stone piers dividing 4 wide open bays (proud of shadow void)
  for (let i = 0; i <= 4; i++) {
    const u = -13.6 + i * 6.8
    f.box(u, 9.5, 0.44, 0.92, 18.9, 1.05, wallBeige)
  }
  // Spandrel parapet beams + top railings for open balcony corridors on floors 2-4
  for (let fl = 1; fl < 4; fl++) {
    const floorY = fl * 3.65
    f.box(0, floorY + 0.64, 0.46, 28.4, 1.28, 0.34, wallBeige)
    f.box(0, floorY + 1.32, 0.46, 28.4, 0.06, 0.08, steel)
    // Subtle light concrete corridor ceiling soffit visible inside open bay
    f.box(0, floorY + 3.42, 0.16, 28.2, 0.12, 0.36, '#9da09d')
    for (let b = 0; b < 4; b++) f.box(-10.2 + b * 6.8, floorY + 3.34, 0.2, 1.5, 0.05, 0.16, l.night ? '#ffeab0' : '#d8dad4')
  }
  // Ground floor open passage header beam & recess doorway
  f.box(0, 3.6, 0.42, 28.4, 0.55, 0.32, wallBeige)
  // 5th floor continuous dark clerestory ribbon windows with narrow mullions & AC units
  f.box(0, 15.15, 0.42, 28.4, 0.95, 0.38, wallBeige)
  for (let i = -5; i <= 5; i++) {
    const u = i * 2.55
    f.pane(u, 16.95, 0.16, 2.25, 2.45, 2)
    if (i % 2 === 0 && Math.abs(i) <= 4) f.ac(u + 0.9, 15.88, 0.48)
  }
  // Overhanging dark charcoal soffit eave
  f.box(0, 18.92, 0.85, 29.8, 0.48, 2.2, darkEave)
}

function addCentralLinkSouth(l: Detail) {
  const f = l.facade(137, 53.06, 0)
  // Stone panel grid & vertical pilasters dividing 9 bays across central link south face
  for (let i = -4; i <= 4; i++) {
    const u = i * 3.8
    f.box(u, 8.95, 0.32, 0.62, 17.9, 0.68, wallBeige)
    if (i < 4) {
      const bu = u + 1.9
      for (let fl = 0; fl < 4; fl++) {
        const fy = 2.05 + fl * 3.62
        f.pane(bu, fy, 0.1, 2.7, 2.38, 3, fl > 0)
        f.box(bu, fy - 1.32, 0.18, 3.15, 0.22, 0.32, stone)
        if ((i + fl) % 3 === 0 && fl >= 1) f.ac(bu + 1.05, fy - 0.85, 0.45)
        if (fl === 0 && Math.abs(i + 0.5) < 1.2) f.ac(bu - 0.95, 1.1, 0.45)
      }
      // 5th floor continuous dark clerestory glazing
      f.pane(bu, 16.2, 0.14, 3.0, 2.2, 3)
      if (i % 2 === 0) f.ac(bu + 0.9, 15.15, 0.46)
    }
  }
  // Deep overhanging dark charcoal soffit eave
  f.box(0, 17.95, 0.8, 37.5, 0.46, 2.1, darkEave)
}

function buildZhishanSouth(night: boolean) {
  const l = new Detail(night)
  const k: Kit = l.pieces

  // 1) Detailed Zhishan south facades
  addSouthWingEnd(l, 109)
  addSouthWingEnd(l, 165)
  addInnerCorridorWing(l, 119.04, 1)
  addInnerCorridorWing(l, 154.96, -1)
  addCentralLinkSouth(l)

  // West wing outer west facade extra stone joints & deep eave (reference image)
  const west = l.facade(98.96, 56, -Math.PI / 2)
  for (let row = 0; row < 12; row++) west.box(0, 1.2 + row * 1.48, 0, 52.0, 0.02, 0.03, wallJoint)
  west.box(0, 18.92, 0.72, 54.6, 0.46, 1.75, darkEave)

  // 2) South U-courtyard hardscape (x=119..155, z=53..84, y=0.12)
  k.pave([137, 54.9, 36.2, 3.8], tile, 0.135, 0.14)
  k.pave([120.7, 68.5, 3.4, 27], tile, 0.132, 0.135)
  k.pave([153.3, 68.5, 3.4, 27], tile, 0.132, 0.135)
  // Two north-south granite paths leading to the rear concrete road
  for (const px of [131.5, 142.5]) {
    k.pave([px, 70.5, 2.2, 29], tile, 0.14, 0.145)
    for (const side of [-1, 1]) k.slab([px + side * 1.18, 70.5, 0.16, 29], curb, 0.165, 0.08)
  }
  // Cross path north of grass paver grid
  k.pave([137, 57.5, 13, 2.0], tile, 0.138, 0.14)
  // Central concrete grass-paver grid (reference image/150148)
  l.grid(137, 63.5, 7.6, 10.5)
  // Courtyard sculpture plinth at [137, 63.5]
  k.slab([137, 63.5, 1.9, 1.9], '#8e8c85', 0.24, 0.22)
  k.slab([137, 63.5, 1.5, 1.5], '#a9a69f', 0.31, 0.08)

  // Low trimmed dark-green hedges along south ends of both wings
  for (const hx of [109, 165]) {
    for (let i = -8; i <= 8; i++)
      k.foliage.push([hx + i * 1.1, 0.56, 82.85, 0.65, 0.48, 0.52, i % 2 ? '#3d522c' : '#4a6035', i])
  }

  // Double-bin campus trash cans along inner apron
  l.bin(121.4, 0.13, 56.5)
  l.bin(152.6, 0.13, 56.5)
  l.bin(137, 0.13, 54.6)

  // 4 rectangular-frame courtyard light columns
  for (const [lx, lz] of [
    [129.8, 63.5],
    [144.2, 63.5],
    [129.8, 74.5],
    [144.2, 74.5],
  ])
    addFrameLamp(l, lx, 0.12, lz, night)

  // 3 conical-top grey pole lamps
  for (const [lx, lz] of [
    [124, 78],
    [137, 79.5],
    [153, 76.5],
  ])
    addConeLamp(l, lx, 0.12, lz, night)

  // 2 slatted Adirondack lounge chairs (charcoal in courtyard, bright red on west lawn)
  addLoungeChair(l, 144.8, 0.12, 75.2, -2.3, '#33383e')
  addLoungeChair(l, 114.5, 0.12, 78.5, 2.35, '#b32e2a')

  // Two signature tall evergreen Deodar cedars (雪松)
  addCedar(l, 148.5, 0.12, 73.5, 10.6)
  addCedar(l, 112.5, 0.12, 76.5, 9.6)

  // Ornamental deciduous/osmanthus trees with whitewashed trunks & 3-leg green stakes
  for (const [tx, tz, th, ev] of [
    [124.2, 66.2, 6.2, true],
    [126.5, 72.5, 5.8, true],
    [149.2, 62.5, 6.0, true],
    [126.8, 61.5, 5.5, true],
    [104.5, 84.5, 6.8, false],
    [116.5, 84.5, 6.6, false],
    [128.0, 84.5, 6.9, false],
    [145.5, 84.5, 6.8, false],
    [158.0, 84.5, 6.7, false],
    [172.0, 84.5, 6.6, false],
  ] as const) {
    addCourtyardTree(l, tx, 0.12, tz, th, ev)
  }

  // 3) Zhishan south rear concrete road (x=95.2..196, z=86.2..92.2, y=0.12)
  k.pave([145.6, 89.2, 100.8, 6.0], concrete, 0.12, 0.16)
  // Transverse brushed-concrete expansion joints
  for (let x = 98; x <= 194; x += 4.5) k.slab([x, 89.2, 0.04, 6.0], '#919490', 0.126, 0.02)
  // Raised granite curbs north & south
  k.slab([145.6, 86.05, 100.8, 0.3], curb, 0.23, 0.22)
  k.slab([145.6, 92.35, 100.8, 0.3], curb, 0.23, 0.22)

  // Continuous yellow non-motorized scooter stall striping along north side (z=86.3..88.3)
  k.slab([143, 88.3, 82, 0.11], yellow, 0.132, 0.02)
  for (let x = 102; x <= 184; x += 1.35) k.slab([x, 87.3, 0.085, 2.0], yellow, 0.132, 0.02)

  // Rectangular cast-iron drain grates along north curb
  for (let x = 108; x <= 180; x += 18) {
    k.slab([x, 86.45, 0.65, 0.42], '#4b4f52', 0.134, 0.022)
    for (let j = -2; j <= 2; j++) k.slab([x + j * 0.1, 86.45, 0.03, 0.36], '#1f2326', 0.141, 0.02)
  }

  // Clustered electric scooters along north lane (reference image/150115/150125)
  const scooterXs = [118.2, 119.5, 121.0, 122.4, 123.7, 125.1, 126.5, 129.2, 130.6, 132.0, 133.4, 136.1, 137.5, 139.0, 140.4, 141.9]
  scooterXs.forEach((sx, idx) => l.scooter(sx, 0.125, 87.32, Math.PI * 0.08, idx * 3 + 2))

  // Plowed red-brown earth field south of rear road (x=96..188, z=92.5..108.5)
  k.slab([142, 100.5, 92, 16.0], '#8b512c', 0.07, 0.16)
  for (let i = 0; i < 8; i++) {
    const rz = 93.8 + i * 1.9
    k.boxes.push([142, 0.07, rz, 91.5, 0.11, 1.15, i % 2 ? '#804825' : '#965a33'])
  }
  // Green wire-mesh fence & pale-gold pampas grass reeds along south edge (z=108.5)
  for (let x = 98; x <= 186; x += 4.5) {
    l.poles.stem([x, 0.0, 108.5], [x, 1.9, 108.5], 0.04, 0.04, '#3e6d48')
    k.boxes.push([x + 2.25, 1.0, 108.5, 4.4, 0.05, 0.05, '#3e6d48'])
    k.boxes.push([x + 2.25, 1.75, 108.5, 4.4, 0.05, 0.05, '#3e6d48'])
    // Pampas / reed tufts behind fence
    if (x < 176) {
      k.foliage.push([x + 1.1, 1.25, 109.7, 0.85, 1.25, 0.65, '#9e976c', x])
      k.foliage.push([x + 3.0, 1.4, 110.2, 0.95, 1.4, 0.75, '#8c8a5e', x + 1])
    }
  }

  // 4) Southwest corner transition (x=85.5..96.5, z=76..93)
  // Concrete apron at west foot of the 6 steps (y = -0.72)
  const apronY = parkingGrade(89) + 0.12
  k.pave([89.0, 88.2, 6.8, 12.2], '#c3c5c0', apronY, 0.16)
  // 6 concrete steps descending from Zhishan rear road (x=95.2, y=0.12) to apron (x=92.4, y=-0.72)
  for (let i = 0; i < 6; i++) {
    const sx = 92.4 + (i + 0.5) * (2.8 / 6)
    const top = -0.72 + (i + 1) * 0.14
    k.pave([sx, 89.2, 2.8 / 6 + 0.03, 6.0], i % 2 ? '#bfc1bc' : '#c7c8c3', top, top + 0.9)
  }
  // Hollow-concrete-block retaining wall along north edge of steps/apron (reference image)
  for (let bx = 87.6; bx <= 93.4; bx += 0.48) {
    const wy = bx < 92.4 ? apronY + 0.62 : 0.12 + 0.25
    const base = bx < 92.4 ? apronY - 0.15 : apronY - 0.15
    const bh = wy - base
    k.boxes.push([bx, base + bh / 2, 85.75, 0.47, bh, 0.36, '#9c9e99'])
    // Hollow cell dark openings on top
    k.boxes.push([bx - 0.1, wy + 0.01, 85.75, 0.14, 0.04, 0.2, '#4a4a44'])
    k.boxes.push([bx + 0.1, wy + 0.01, 85.75, 0.14, 0.04, 0.2, '#4a4a44'])
  }
  // Square cast-iron utility manhole cover on grass mound north of retaining wall (reference image)
  k.slab([90.2, 84.3, 0.92, 0.92], '#8c8f8a', apronY + 0.32, 0.08)
  k.slab([90.2, 84.3, 0.76, 0.76], '#3a3e42', apronY + 0.36, 0.04)
  // Large round-canopy evergreen tree with dark-green 3-leg stake on the mound
  addCourtyardTree(l, 91.0, apronY + 0.35, 80.0, 6.9, true)
  // Red fire hydrant (reference image)
  l.poles.hydrant(90.5, apronY + 0.22, 78.6)
  // Two grey stone bollards (防车石球)
  l.bollard(95.6, 0.12, 86.5)
  l.bollard(86.2, apronY, 83.6)

  return { layout: l, sculpture: cortenSculptureGeometry() }
}

export function ZhishanSouth({ night }: { night: boolean }) {
  const { layout, sculpture } = useMemo(() => buildZhishanSouth(night), [night])
  return (
    <group name="至善楼南侧中庭与后路">
      <DetailMesh layout={layout} />
      <mesh geometry={sculpture} position={[137, 0.31, 63.5]} castShadow receiveShadow>
        <meshStandardMaterial color="#833c24" roughness={0.86} metalness={0.22} side={DoubleSide} />
      </mesh>
    </group>
  )
}
