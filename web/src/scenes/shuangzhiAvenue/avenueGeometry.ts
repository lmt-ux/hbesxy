import { BufferGeometry, Float32BufferAttribute } from 'three'
import {
  avenueHeight,
  westGrade,
  avenueStart as start,
  avenueEnd as end,
  walkLift,
} from '../../config/westGrade'

// Sample every pavement layer in world metres. UVs match the west bend,
// including the short transitions where the kerbs drop at intersections.
class Surface {
  private vertices: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  patch(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    lift: number | ((x: number, z: number) => number),
    step = 1,
  ) {
    const nx = Math.ceil((x1 - x0) / step),
      nz = Math.ceil((z1 - z0) / step)
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = x0 + ((x1 - x0) * i) / nx,
          z = z0 + ((z1 - z0) * j) / nz
        const base = this.vertices.length / 3
        const y = westGrade(x, z) + (typeof lift === 'number' ? lift : lift(x, z))
        this.vertices.push(x, y, z)
        this.uv.push(x, -z)
        if (i < nx && j < nz)
          this.indices.push(base, base + 1, base + nz + 1, base + 1, base + nz + 2, base + nz + 1)
      }
  }
  // Kerb profile with a pale coping, dark stone fascia and a dropped end.
  fascia(x0: number, x1: number, z: number, dir: number) {
    const n = Math.ceil(x1 - x0)
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        y = avenueHeight(x)
      const a = this.vertices.length / 3
      this.vertices.push(x, y - 0.018, z, x, y + walkLift(x, z < -100), z)
      this.uv.push(x, 0, x, 0.16)
      if (i < n)
        this.indices.push(
          ...(dir > 0 ? [a, a + 1, a + 2, a + 1, a + 3, a + 2] : [a, a + 2, a + 1, a + 1, a + 2, a + 3]),
        )
    }
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}
export function buildAvenue() {
  const asphalt = new Surface(),
    paving = new Surface(),
    blue = new Surface(),
    white = new Surface(),
    yellow = new Surface()
  const curb = new Surface(),
    face = new Surface(),
    grass = new Surface()
  asphalt.patch(start, end, -105.25, -94.75, 0.115)
  // Short cross streets leading to the lower court and the west plaza.
  for (const x of [91]) {
    asphalt.patch(x - 1.65, x + 1.65, -139, -105.25, 0.115, 0.35)
    for (const s of [-1, 1]) {
      const edge = x + s * 1.65
      white.patch(edge - s * 0.18 - 0.05, edge - s * 0.18 + 0.05, -139, -109, 0.13, 0.32)
      curb.patch(edge - 0.075, edge + 0.075, -139, -109, 0.222, 0.35)
      for (let j = 0; j < 30; j++) face.patch(edge - 0.073, edge + 0.073, -139 + j, -138.987 + j, 0.224)
    }
    for (const s of [-1, 1]) {
      const edge = x + s * 1.65
      asphalt.patch(Math.min(edge, x + 3.5 * s), Math.max(edge, x + 3.5 * s), -109, -105.25, 0.115, 0.35)
    }
  }
  asphalt.patch(87.5, 94.5, -94.75, -25, 0.115, 0.5)
  asphalt.patch(94.5, 98, -86, -54.5, 0.115, 0.5)
  for (let i = 0; i < 24; i++) {
    const d = (i + 0.5) / 16,
      edge = 96 - Math.sqrt(2.25 - d * d)
    asphalt.patch(94.5, edge, -53 - (i + 1) / 16, -53 - i / 16, 0.115)
    asphalt.patch(94.5, edge, -87.5 + i / 16, -87.5 + (i + 1) / 16, 0.115)
  }
  for (let z = -37; z >= -75; z -= 6) yellow.patch(90.93, 91.07, z, z + 3, 0.134)
  yellow.patch(90.93, 91.07, -87, -76, 0.134)
  yellow.patch(89.15, 89.23, -86, -31, 0.134)
  for (let z = -86; z <= -31; z++) yellow.patch(87.55, 89.2, z, z + 0.05, 0.134)
  for (let z = -86; z <= -54.49; z += 2.1) white.patch(94, 98, z, z + 0.069, 0.13)
  white.patch(93.77, 93.88, -86, -54.5, 0.132)
  white.patch(94.46, 94.55, -53, -30, 0.131)
  white.patch(97.89, 97.96, -86, -54.5, 0.131)
  paving.patch(87.5, 99, -30, -25, 0.153, 0.25)
  white.patch(87.6, 87.7, -87, -31, 0.13)
  asphalt.patch(88, 94, 25, 101, 0.115, 0.5)
  asphalt.patch(94, 105, 95, 101, 0.115, 0.5)
  // Stone pedestrian avenue between 15/17 dorm office and Box Plaza container street
  paving.patch(200.5, 207.5, -169, -105.25, (x) => walkLift(x, true), 0.5)
  grass.patch(start, 87.5, -91.5, -82, 0.084, 0.75)
  grass.patch(81.9, 87.5, -82, -25, 0.104, 0.35)
  for (const [a, b] of [
    [start, 87.5],
    [94.5, 200.5],
    [207.5, end],
  ]) {
    paving.patch(a, b, -109, -105.54, (x) => walkLift(x, true))
    curb.patch(a, b, -105.54, -105.25, (x) => walkLift(x, true))
    face.fascia(a, b, -105.25, -1)
    face.fascia(a, b, -109, 1)
    white.patch(a, b, -105.025, -104.875, 0.129)
  }
  for (const [a, b] of [
    [start, 87.5],
    [94.5, end],
  ]) {
    const lift = (x: number) => walkLift(x, false)
    blue.patch(a, b, -94.1, -91.5, lift)
    curb.patch(a, b, -94.75, -94.1, lift)
    face.fascia(a, b, -94.75, 1)
    face.fascia(a, b, -91.5, -1)
    white.patch(a, b, -95.125, -94.975, 0.129)
  }
  // Zhijing north forecourt & U-courtyard paving is now modeled with smooth grade,
  // curved shrub beds, grass-paver bays & Confucius lawn in ZhijingNorth.tsx.
  for (let x = 22; x < end - 4; x += 8) {
    if (Math.abs(x - 89) < 8 || Math.abs(x - 202) < 9) continue
    yellow.patch(x, x + 3.55, -100.09, -99.91, 0.13)
  }
  for (const x of [84.8, 197.8]) {
    for (let i = 0; i < 10; i++) white.patch(x - 1.5, x + 1.5, -104.76 + i, -104.23 + i, 0.132)
    white.patch(x - 2.7, x - 2.45, -99.6, -95.18, 0.132)
  }
  for (const z of [-88.4])
    for (let i = 0; i < 7; i++) white.patch(87.76 + i, 88.24 + i, z - 1.25, z + 1.25, 0.138, 0.4)
  return {
    asphalt: asphalt.geometry(),
    blue: blue.geometry(),
    paving: paving.geometry(),
    grass: grass.geometry(),
    white: white.geometry(),
    yellow: yellow.geometry(),
    curb: curb.geometry(),
    face: face.geometry(),
  }
}
