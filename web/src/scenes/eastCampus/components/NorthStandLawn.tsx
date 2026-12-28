import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { bankHeight, bankWallX, courtEdgeX, standBank, westSideline } from '../../../config/sportsPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'

// Use the same cross sections for the turf, root collars and walking surface.
// Keep the return underneath the volleyball pad so its two edges meet without a crack.
function lawnGeometry() {
  const xyz: number[] = [], uv: number[] = [], indices: number[] = []
  const cols = 112
  const rows = [
    ...westSideline.map(([, z]) => z),
    -36.5, -28.8, -24, -21.8, -19.5, -15.6, -10, -6.75, standBank.stairs,
  ]
  let row = 0
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    const count = b <= standBank.fence ? 1 : Math.ceil((b - a) / 0.26)
    for (let j = i === 1 ? 0 : 1; j <= count; j++, row++) {
      const z = a + (b - a) * j / count
      const start = bankWallX(z)
      const end = z < standBank.fence ? courtEdgeX(z) + 0.25 : standBank.curb
      for (let col = 0; col <= cols; col++) {
        const x = start + (end - start) * col / cols
        const p = xyz.length / 3
        xyz.push(x, bankHeight(x, z), z)
        uv.push(x, -z)
        if (col && row) indices.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function groveGeometry() {
  const xyz: number[] = [], rgb: number[] = [], indices: number[] = []
  const vertex = (x: number, y: number, z: number, color: Color, light: number) => {
    xyz.push(x, y, z)
    rgb.push(color.r * light, color.g * light, color.b * light)
  }
  // Rising, tapered shoots with a common ring at each bend. All trees share one mesh.
  function branch(points: Vector3[], radii: number[], color: Color, sides: number) {
    const first = xyz.length / 3
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      for (let j = 0; j < sides; j++) {
        const a = 2 * Math.PI * j / sides
        const next = first + i * sides + (j + 1) % sides
        const here = xyz.length / 3
        vertex(p.x + radii[i] * Math.cos(a), p.y, p.z + radii[i] * Math.sin(a), color,
          0.95 + 0.18 * Math.sin(15 * a + first + i * 0.4))
        if (i) indices.push(here - sides, here, next, here - sides, next, next - sides)
      }
    }
  }
  const lime = new Color('#eeeae1'), soil = new Color('#77563c')
  function tree(x: number, z: number, seed: number) {
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const y = bankHeight(x, z)
    const root = new Vector3(x, y, z)
    const radius = 0.38 + random() * 0.18
    const first = xyz.length / 3
    vertex(x, y + 0.026, z, soil, 0.58)
    for (let i = 0; i < 22; i++) {
      const a = i * Math.PI / 11
      const r = radius * (0.91 + random() * 0.17)
      const u = x + r * Math.cos(a), v = z + r * Math.sin(a)
      vertex(u, bankHeight(u, v) + 0.016, v, soil, 0.75 + 0.6 * random())
      indices.push(first, first + 1 + (i + 1) % 22, first + 1 + i)
    }
    const bark = new Color('#755a48').multiplyScalar(0.68 + 0.65 * random())
    const size = 0.72 + random() * 0.52
    const h = 0.9 + random() * 0.25
    const offset = (p: Vector3, a: number, r: number, dy: number) =>
      new Vector3(p.x + Math.cos(a) * r, p.y + dy, p.z + Math.sin(a) * r)
    const angle = random() * 2 * Math.PI
    const bend = offset(root, angle, 0.035, 0.48)
    const white = offset(bend, angle + 0.25, random() * 0.075, h - 0.48)
    const fork = offset(white, angle - 0.52, 0.04 + random() * 0.12, 0.45 + random() * 0.62)
    const crown = offset(fork, angle + 2, 0.15, size)
    branch([offset(root, 0, 0, -0.055), bend, white], [0.112 * size, 0.077 * size, 0.069 * size], lime, 9)
    branch([white, fork, crown], [0.069 * size, 0.062 * size, 0.033 * size], bark, 9)
    for (let j = 0; j < 7; j++) {
      const a = angle + j * 2.4 + random() * 0.52
      const start = fork.clone().lerp(crown, j / 6)
      const spread = (0.68 + random() * 0.73) * size
      const length = (2.35 + random() * 1.3 - j * 0.08) * size
      const elbow = offset(start, a, spread * 0.5, length * 0.33)
      const joint = offset(elbow, a + 0.4, spread * 0.38, length * 0.32)
      const tip = offset(joint, a - 0.48, spread * 0.14, length * 0.35)
      branch([start, elbow, joint, tip], [0.038 * size, 0.026, 0.014, 0.002], bark, 5)
      for (const side of [-1, 1]) {
        const base = side < 0 ? elbow : joint
        const dir = a + side * (0.65 + random())
        const node = offset(base, dir, 0.26 + random() * 0.28, length * 0.2)
        branch([base, node, offset(node, dir - 0.38, 0.18, length * 0.24)], [0.016, 0.009, 0.002], bark, 4)
        branch([node, offset(node, dir + 1.55, 0.35, length * 0.18)], [0.007, 0.0018], bark, 3)
      }
    }
  }
  // Slightly staggered rows with clear ground beside the curb and fence.
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 12; j++) {
      const x = 491.05 - i * 3.18 + 0.24 * Math.sin(i * 7 + j * 3.5)
      const z = -8.65 - j * 3.53 - (i % 2) * 1.2 + 0.27 * Math.cos(i * 3 + j * 8)
      if (z < -49 || x < bankWallX(z) + 1.6 || (z < standBank.fence + 1.1 && x > courtEdgeX(z) - 1.1)) continue
      tree(x, z, i * 1821 + j * 839 + 17)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const lawn = lawnGeometry()
const trees = groveGeometry()
export function NorthStandLawn() {
  return (
    <>
      <mesh geometry={lawn} receiveShadow>
        <CampusSurface id="grass_worn" repeat={[0.32, 0.32]} color="#929953" />
      </mesh>
      <mesh geometry={trees} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.94} />
      </mesh>
    </>
  )
}
