import { BufferGeometry, Color, Float32BufferAttribute, type MeshStandardMaterial } from 'three'
import { sundialCorner as c } from '../../../config/sundialCorner'
import { entranceRisers, entranceRun, zhijingEastRoad as road } from '../../../config/zhijingOuter'
import { mineralGrainTexture } from '../../../engine/components/SurfaceFinish'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'

type Point = [number, number, number]
const kit = new Kit()
class Stone {
  vertices: number[] = []
  colors: number[] = []
  uv: number[] = []
  triangles: number[] = []
  vertex([x, y, z]: Point, u: number, v: number, shade: Color) {
    this.vertices.push(x, y, z)
    this.colors.push(shade.r, shade.g, shade.b)
    this.uv.push(u, v)
  }
  rect(x0: number, x1: number, z0: number, z1: number) {
    const base = this.vertices.length / 3
    // Preserve the paving module and the positions of all joints beyond the cut.
    for (const x of [x0, x1])
      for (const z of [z0, z1])
        this.vertex([x, c.top, z], (x - 96) / 88, (29 - z) / 58, new Color(0xffffff))
    this.triangles.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
  }
  finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    return g
  }
}
function plaza() {
  const p = new Stone()
  // Carry the same paving joints straight through the gap between
  // the hedge and the last parking bay, all the way to the building.
  p.rect(96, 184, c.south, 29)
  p.rect(96, c.east, -29, c.south)
  p.rect(c.east, 184, -29, c.planterNorth)
  p.rect(c.west, 175, -30, -29)
  p.rect(175, 188, c.wallZ, -29)
  return p.finish()
}

// At the 106 entrance, follow the section of each stone from its rear
// joint over the rounded arris and down the riser, with no overlaid strips.
function flight(mesh: Stone, edges: number[], top: number, rise: number, north: number, south: number, run: number) {
  const count = Math.ceil((south - north) / 1.12)
  const span = (south - north) / count
  const band = (x: number, y: number, end: number, low: number, color: string, row: number) => {
    const tint = new Color(color)
    for (let j = 0; j < count; j++) {
      const value = 0.985 + 0.052 * Math.cos(row * 5.34 + j * 1.83)
      const a = north + j * span
      for (const dz of [0, 0.008, span - 0.008, span]) {
        const b = mesh.vertices.length / 3
        const shade = tint.clone().multiplyScalar(value * (dz === 0 || dz === span ? 0.55 : 1))
        const z = a + dz
        mesh.vertex([x, y, z], x, z, shade)
        mesh.vertex([end, low, z], end, z, shade)
        if (dz) mesh.triangles.push(b - 2, b - 1, b, b, b - 1, b + 1)
      }
    }
  }
  edges.forEach((x, i) => {
    const y = top - i * rise
    const back = i ? edges[i - 1] : x + run
    // Close the ends at both sloping grass edges.
    for (const side of [north, south]) {
      const base = top - rise * edges.length - 0.08
      const b = mesh.vertices.length / 3
      const shade = new Color('#938e84')
      for (const u of side === north ? [x, back] : [back, x]) {
        mesh.vertex([u, base, side], u, base, shade)
        mesh.vertex([u, y - 0.012, side], u, y - 0.012, shade)
      }
      mesh.triangles.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
      mesh.vertex([x + 0.012, y, side], x, y, shade)
      mesh.vertex([back, y, side], back, y, shade)
      if (side === north) mesh.triangles.push(b + 1, b + 4, b + 3, b + 3, b + 4, b + 5)
      else mesh.triangles.push(b + 1, b + 5, b + 3, b + 3, b + 5, b + 4)
    }
    const n = Math.max(1, Math.round((back - x) / 0.53))
    const width = (back - x - 0.066) / n
    for (let j = 0; j < n; j++) {
      const start = back - j * width
      band(start, y, start - 0.007, y, '#736f67', i)
      band(start - 0.007, y, start - width, y, n > 1 ? '#a29f97' : '#bcb9b0', i + j)
    }
    band(x + 0.066, y, x + 0.046, y, '#928f87', i)
    band(x + 0.046, y, x + 0.012, y, '#cecac0', i)
    band(x + 0.012, y, x + 0.003, y - 0.003, '#dedacf', i)
    band(x + 0.003, y - 0.003, x, y - 0.012, '#bcb9af', i)
    band(x, y - 0.012, x, y - 0.027, '#77746c', i)
    band(x, y - 0.027, x, y - rise, '#a19d94', i)
  })
}
const base = plaza()
const masonry = new Stone()
flight(masonry, entranceRisers, 0.15, -road.sunkenDrop / road.stairSteps,
  road.stairZ - road.stairWidth / 2, road.stairZ + road.stairWidth / 2, entranceRun)
// Only a shallow stone edging rises above the walk on the lawn side.
const plinth = c.top - 0.18
function lawnEdge(x: number, z: number, length: number, alongX: boolean, top: number) {
  const n = Math.ceil(length / 1.15)
  for (let i = 0; i < n; i++) {
    const u = (length * (i + 0.5)) / n
    const px = x + (alongX ? u : 0),
      pz = z + (alongX ? 0 : u)
    const span = length / n
    kit.walls.push([
      px,
      (top + plinth) / 2,
      pz,
      alongX ? span : 0.2,
      top - plinth,
      alongX ? 0.2 : span,
      '#ab9f8c',
    ])
    kit.slab(
      [px, pz, alongX ? span - 0.007 : 0.27, alongX ? 0.27 : span - 0.007],
      '#bcb7ac',
      top + 0.078,
      0.091,
    )
  }
}
lawnEdge(c.west, c.lawnZ + 0.1, c.lawnX - c.west, true, 0.203)
lawnEdge(c.lawnX - 0.1, c.lawnZ + 0.2, c.south - c.lawnZ - 0.2, false, 0.203)
// Rounded return on the hedge opposite the parking bays.
const radius = (c.lawnZ - c.planterNorth) / 2
const endX = c.planterWest + radius
const midZ = c.planterNorth + radius
const length = c.east - endX
const midX = (endX + c.east) / 2
const rim = 0.58
for (const [top, bottom, r, color] of [
  [rim, plinth, radius, '#afa28d'],
  [rim + 0.027, rim, radius + 0.018, '#897f6d'],
  [rim + 0.107, rim + 0.027, radius + 0.045, '#cabfab'],
  [rim + 0.119, rim + 0.107, radius - 0.142, '#554838'],
] as const) {
  const y = (top + bottom) / 2
  kit.cylinders.push([endX, y, midZ, 2 * r, top - bottom, 2 * r, color])
  kit.boxes.push([midX, y - 0.002, midZ, length, top - bottom, r * 2, color])
}
// Keep the stone courses continuous around the half-round end. The joint
// colour is part of the surface, avoiding coplanar lines in the aerial view.
for (let row = 0; row < 2; row++) {
  const high = rim - row * 0.31
  const perimeter = 2 * length + Math.PI * radius
  const at = (d: number): [number, number] => {
    const r = radius + 0.008
    if (d <= length) return [c.east - d, midZ - r]
    if (d >= perimeter - length) return [c.east + d - perimeter, midZ + r]
    const angle = (d - length) / radius
    return [endX - r * Math.sin(angle), midZ - r * Math.cos(angle)]
  }
  const span = perimeter / 14
  const joint = new Color('#847967')
  for (let i = 0; i < 14; i++) {
    const stone = new Color('#b9ac95').multiplyScalar(0.94 + 0.07 * Math.sin(i * 4 + row))
    for (let j = 0; j <= 14; j++) {
      const t = j === 0 ? 0 : j === 14 ? 1 : 0.012 + (j - 1) * 0.976 / 12
      const [x, z] = at((i + t) * span)
      const b = masonry.vertices.length / 3
      for (const dy of [0, 0.011, 0.299, 0.31])
        masonry.vertex([x, high - dy, z], x, z, dy === 0 || dy === 0.31 || j === 0 || j === 14 ? joint : stone)
      if (j) for (let n = b; n < b + 3; n++)
        masonry.triangles.push(n - 4, n - 3, n, n - 3, n + 1, n)
    }
  }
}
const steps = masonry.finish()
for (let i = 0; i < 15; i++) {
  const x = endX - 0.35 + i * 0.32
  for (const side of [-1, 1])
    kit.foliage.push([x, rim + 0.37, midZ + side * 0.37, 0.83, 0.72 + 0.06 * Math.sin(i),
      0.89, side < 0 ? '#37522a' : '#56392e', i * 2.37])
}

// A continuous flamed finish across the nosing and vertical riser. World
// coordinates on the sweep keep the mineral grain at a constant scale.
function flamedGranite(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  shader.uniforms.uMineral = { value: mineralGrainTexture }
  shader.vertexShader =
    'varying vec3 vStone;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;')
  shader.fragmentShader =
    'uniform sampler2D uMineral; varying vec3 vStone;\n' +
    shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      vec2 slab = vStone.xz + vStone.y * vec2(-0.82, 0.94);
      vec3 aggregate = texture2D(uMineral, slab * 1.84).rgb - 0.5;
      vec3 vein = texture2D(uMineral, slab * vec2(0.27, 0.11)).rgb - 0.5;
      float fleck = aggregate.r * 0.61 + aggregate.g * 0.28 + vein.g * 0.21;
      diffuseColor.rgb *= 1.0 + fleck + vec3(0.11, 0.04, -0.04) * vein.b;
      roughnessFactor = clamp(0.67 + fleck * 0.22 + vein.r * 0.16, 0.5, 0.91);
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    normal = normalize(normal + mat3(viewMatrix) * (aggregate * 0.09));
  `,
      )
}
const stoneKey = () => 'sundial-flamed-granite-v1'
export function SundialPaving({ night }: { night: boolean }) {
  return (
    <>
      <mesh geometry={base} receiveShadow>
        <CampusSurface id="large_square_paving" repeat={[29, 19]} color="#d9d5c9" />
      </mesh>
      <mesh geometry={steps} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.73}
          onBeforeCompile={flamedGranite}
          customProgramCacheKey={stoneKey}
          emissive="#e1c8a9"
          emissiveIntensity={night ? 0.018 : 0}
        />
      </mesh>
      <SiteKit kit={kit} />
    </>
  )
}
