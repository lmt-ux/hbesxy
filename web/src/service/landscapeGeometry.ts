import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, ShapeGeometry, Vector3 } from 'three'
import type { MultiPolygon, Polygon } from 'polygon-clipping'
import { clipPolygons2D as clip, multiPolygonToGroundShapes } from './planarGeometry'
import type { Point } from '../config/sitePlan'

export function strip(a: Point[], b: Point[]): Polygon {
  return [[...a, ...b.slice().reverse(), a[0]]]
}
export function curveStrip(points: Point[], width: number, spacing = 0.5): Polygon {
  const c = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const n = Math.ceil(c.getLength() / spacing),
    a: Point[] = [],
    b: Point[] = []
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n),
      d = c.getTangentAt(i / n)
    a.push([p.x - (d.z * width) / 2, p.z + (d.x * width) / 2])
    b.push([p.x + (d.z * width) / 2, p.z - (d.x * width) / 2])
  }
  return strip(a, b)
}

export function clearance([x, z]: Point, plan: MultiPolygon) {
  let min = Infinity
  for (const poly of plan) {
    let inside = false
    for (const ring of poly)
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = ring[i],
          [c, d] = ring[(i + 1) % ring.length]
        if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
        const u = c - a,
          v = d - b,
          t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
        min = Math.min(min, (x - a - u * t) ** 2 + (z - b - v * t) ** 2)
      }
    if (inside) return -1
  }
  return Math.sqrt(min)
}

// Subdivide in plan space before lifting vertices. A shared edge receives
// identical midpoints even when the neighbouring face belongs to another finish.
export function surface(plan: MultiPolygon, height: (x: number, z: number) => number, spacing = 1.65) {
  const base = new ShapeGeometry(multiPolygonToGroundShapes(plan))
  const p = base.attributes.position,
    idx = base.index!
  const v: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    map = new Map<string, number>()
  function add(x: number, z: number) {
    const key = x.toFixed(5) + ',' + z.toFixed(5)
    const hit = map.get(key)
    if (hit !== undefined) return hit
    const n = v.length / 3
    map.set(key, n)
    v.push(x, height(x, z), z)
    uv.push(x, -z)
    return n
  }
  const len = (a: number, b: number) => (v[a * 3] - v[b * 3]) ** 2 + (v[a * 3 + 2] - v[b * 3 + 2]) ** 2
  // Keep every sampled bend and every boundary midpoint. Flat interior
  // subdivisions can be folded without changing UVs, grade or shared edges.
  // A split belongs to both triangles touching the same midpoint.
  const splits: number[] = [],
    parents: number[] = [],
    uses: number[] = []
  const required: boolean[] = []
  function sample(a: number, b: number, c: number, parent: number) {
    if (a === b || a === c || b === c) return
    const ab = len(a, b),
      bc = len(b, c),
      ca = len(c, a)
    if (Math.max(ab, bc, ca) <= spacing * spacing) return
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const m = add((v[a * 3] + v[b * 3]) / 2, (v[a * 3 + 2] + v[b * 3 + 2]) / 2)
    if (m === a || m === b) return
    if (Math.abs(2 * v[m * 3 + 1] - v[a * 3 + 1] - v[b * 3 + 1]) > 1e-6) required[m] = true
    uses[m] = (uses[m] ?? 0) + 1
    parents.push(parent)
    splits.push(m)
    sample(a, m, c, m)
    sample(m, b, c, m)
  }
  const at = (i: number) => add(p.getX(idx.getX(i)), -p.getY(idx.getX(i)))
  const roots = Array.from({ length: idx.count }, (_, i) => at(i))
  for (const i of roots) required[i] = true
  for (let i = 0; i < roots.length; i += 3) sample(roots[i], roots[i + 1], roots[i + 2], -1)
  for (const m of splits) if (uses[m] !== 2) required[m] = true
  let changed = true
  while (changed) {
    changed = false
    for (let i = splits.length - 1; i >= 0; i--) {
      const parent = parents[i]
      if (parent >= 0 && required[splits[i]] && !required[parent]) {
        required[parent] = true
        changed = true
      }
    }
  }
  function face(a: number, b: number, c: number) {
    if (a === b || a === c || b === c) return
    const ab = len(a, b),
      bc = len(b, c),
      ca = len(c, a)
    if (Math.max(ab, bc, ca) > spacing * spacing) {
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
      else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
      const m = add((v[a * 3] + v[b * 3]) / 2, (v[a * 3 + 2] + v[b * 3 + 2]) / 2)
      if (required[m] && m !== a && m !== b) {
        face(a, m, c)
        face(m, b, c)
        return
      }
    }
    faces.push(a, b, c)
  }
  for (let i = 0; i < roots.length; i += 3) face(roots[i], roots[i + 1], roots[i + 2])
  base.dispose()
  // Compact unused vertices before upload. The original 2D sample keys
  // stay unchanged while emitting faces.
  const remap = new Int32Array(v.length / 3).fill(-1)
  for (const index of faces) remap[index] = 0
  let count = 0
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] < 0) continue
    remap[i] = count
    v[count * 3] = v[i * 3]
    v[count * 3 + 1] = v[i * 3 + 1]
    v[count * 3 + 2] = v[i * 3 + 2]
    uv[count * 2] = uv[i * 2]
    uv[count * 2 + 1] = uv[i * 2 + 1]
    count++
  }
  for (let i = 0; i < faces.length; i++) faces[i] = remap[faces[i]]
  v.length = count * 3
  uv.length = count * 2
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export interface Route {
  points: Point[]
  width: number
  color: string
  lift: number
}
export function routeShapes({ points, width }: Route) {
  const r = width / 2,
    polygons: Polygon[] = []
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [u, w] = points[i],
      len = Math.hypot(u - x, w - z)
    if (!len) continue
    const dx = (r * (w - z)) / len,
      dz = (r * (x - u)) / len
    polygons.push(
      strip(
        [
          [x + dx, z + dz],
          [u + dx, w + dz],
        ],
        [
          [x - dx, z - dz],
          [u - dx, w - dz],
        ],
      ),
    )
    if (i < points.length - 1)
      polygons.push([
        Array.from({ length: 24 }, (_, j): Point => [
          u + r * Math.cos((j * Math.PI) / 12),
          w + r * Math.sin((j * Math.PI) / 12),
        ]),
      ])
  }
  return polygons
}
export function routeNetwork(routes: Route[], height: (x: number, z: number) => number) {
  const groups = new Map<string, { shapes: Polygon[]; route: Route }>()
  for (const r of routes) {
    const key = r.color + '_' + r.lift
    if (!groups.has(key)) groups.set(key, { shapes: [], route: r })
    groups.get(key)!.shapes.push(...routeShapes(r))
  }
  let occupied: MultiPolygon = []
  const all = Array.from(groups.values()).sort((a, b) => b.route.lift - a.route.lift)
  return all.flatMap(({ shapes, route }) => {
    if (!shapes.length) return []
    const joined = clip('union', shapes[0], ...shapes.slice(1))
    const plan = occupied.length ? clip('difference', joined, occupied) : joined
    occupied = occupied.length ? clip('union', joined, occupied) : joined
    return plan.length
      ? [{ ...route, plan, geometry: surface(plan, (x, z) => height(x, z) + route.lift) }]
      : []
  })
}
