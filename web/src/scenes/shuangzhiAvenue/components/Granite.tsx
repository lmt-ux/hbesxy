import {finish} from '../../../engine/components/SurfaceFinish'
import {Vector2, DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, MeshStandardMaterial } from 'three'
import { metresPerUnit } from '../../../config/planScale'

// Eight courses, half bond. Bake the joint, bevel and stone grain into one repeating map.
function stone(half: boolean) {
  const n = 768,
    data = new Uint8Array(n * n * 4)
  let seed = 5689
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tones = Array.from({ length: 64 }, () => noise() * 14 - 7)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const row = Math.floor(y / 96),
        u = (x + (half && row % 2 ? 48 : 0)) % n
      const edge = Math.min(u % 96, y % 96)
      const v =
        159 +
        tones[row * 8 + Math.floor(u / 96)] +
        (noise() - 0.5) * 32 +
        (edge === 0 ? -96 : edge === 1 ? 23 : 0)
      data.set([v + 1, v, v - 3, 255], 4 * (y * n + x))
    }
  const map = new DataTexture(data, n, n)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
const bond = stone(true),
  grid = stone(false)

// Stable per-span identities: React Three Fiber re-applies any prop whose
// identity changed, and re-assigning onBeforeCompile would drop the cascaded
// shadow hook chained onto it.
type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]
const variants = new Map<string, { onBeforeCompile: (s: Shader) => void; customProgramCacheKey: () => string }>()
function variantFor(w: number, d: number) {
  const key = w + ':' + d
  let entry = variants.get(key)
  if (!entry) {
    const span = new Vector2(w * metresPerUnit, d * metresPerUnit)
    entry = {
      onBeforeCompile: (s: Shader) => finish(s, 'granite', span),
      customProgramCacheKey: () => 'granite',
    }
    variants.set(key, entry)
  }
  return entry
}
export function Granite({
  area,
  y = 0.12,
  color = '#ffffff',
  tile = [0.64, 0.32],
  straight = false,
}: {
  area: number[]
  y?: number
  color?: string
  tile?: number[]
  straight?: boolean
}) {
  const [x, z, w, d] = area
  const variant = variantFor(w, d)
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry
        args={[w, d]}
        onUpdate={(g) => {
          const uv = g.getAttribute('uv')
          for (let i = 0; i < 4; i++)
            uv.setXY(
              i,
              ((i % 2) * w * metresPerUnit) / (8 * tile[0]),
              ((i < 2 ? 1 : 0) * d * metresPerUnit) / (8 * tile[1]),
            )
          uv.needsUpdate = true
        }}
      />
      <meshStandardMaterial map={straight ? grid : bond} color={color} roughness={.76} onBeforeCompile={variant.onBeforeCompile} customProgramCacheKey={variant.customProgramCacheKey} />
    </mesh>
  )
}
