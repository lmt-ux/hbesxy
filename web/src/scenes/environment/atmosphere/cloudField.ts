import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

/** Campus footprint in world metres — the valley cloud sea stays clear of it. */
export const CLOUD_CAMPUS = [-90, -420, 792, 366] as const
/** Terrain extent; the valley cloud sea thins out cleanly before the terrain ends. */
export const CLOUD_TERRAIN = [-685, -940, 1215, 860] as const

/** Metres covered by one repeat of the pre-baked cloud field. */
export const CLOUD_TILE = 1350
/** Steady breeze drift in UV per second (~3.4 m/s, zero simulation cost). */
export const CLOUD_WIND = [0.0024, 0.0009] as const

export const CLOUD_LAYERS = {
  /** Low Enshi mountain-valley cloud sea framing the outer ridges in aerial views. */
  sea: { base: 68, top: 128, slices: 7, cover: 0.46 },
  /** Main summer cumulus volumetric deck visible from both ground and aerial views. */
  ceiling: { base: 290, top: 385, slices: 10, cover: 0.44 },
} as const

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Tileable fractal value noise normalized to [0, 1]. */
function fractal(size: number, seed: number, periods: number[]) {
  const out = new Float32Array(size * size)
  let total = 0
  let amp = 1
  for (const period of periods) {
    const rand = mulberry32(seed + period * 7919)
    const lattice = new Float32Array(period * period)
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand()
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * period
      const y0 = Math.floor(fy) % period
      const y1 = (y0 + 1) % period
      const ty = fy - Math.floor(fy)
      const sy = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * period
        const x0 = Math.floor(fx) % period
        const x1 = (x0 + 1) % period
        const tx = fx - Math.floor(fx)
        const sx = tx * tx * (3 - 2 * tx)
        const a = lattice[y0 * period + x0]
        const b = lattice[y0 * period + x1]
        const c = lattice[y1 * period + x0]
        const d = lattice[y1 * period + x1]
        out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy)
      }
    }
    total += amp
    amp *= 0.5
  }
  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i < out.length; i++) {
    out[i] /= total
    if (out[i] < lo) lo = out[i]
    if (out[i] > hi) hi = out[i]
  }
  const span = Math.max(hi - lo, 1e-5)
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / span
  return out
}

/** Tileable inverted cellular (Worley-style) billows for puffy 3D cumulus domes. */
function worleyBillows(size: number, seed: number, cells: number) {
  const rand = mulberry32(seed)
  const px = new Float32Array(cells * cells)
  const py = new Float32Array(cells * cells)
  for (let i = 0; i < cells * cells; i++) {
    px[i] = rand()
    py[i] = rand()
  }
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * cells
    const cy = Math.floor(gy)
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells
      const cx = Math.floor(gx)
      let minD2 = 9
      for (let dy = -1; dy <= 1; dy++) {
        const ny = (cy + dy + cells) % cells
        for (let dx = -1; dx <= 1; dx++) {
          const nx = (cx + dx + cells) % cells
          const idx = ny * cells + nx
          const fx = cx + dx + px[idx] - gx
          const fy = cy + dy + py[idx] - gy
          const d2 = fx * fx + fy * fy
          if (d2 < minD2) minD2 = d2
        }
      }
      out[y * size + x] = Math.max(0, 1 - Math.sqrt(minD2) * 0.92)
    }
  }
  return out
}

let field: DataTexture | null = null
let fieldData: Uint8Array<ArrayBuffer> | null = null
let skyField: DataTexture | null = null

/**
 * Pre-baked 4-channel volumetric cloud atlas (computed once on startup; zero
 * real-time noise simulation per frame):
 * - R: cumulus billow macro density (fBM modulated by Worley domes)
 * - G: fine wisp erosion detail
 * - B: height/anvil dome variation across puffs
 * - A: baked core thickness for soft cloud-belly occlusion
 */
export function getCloudField(): DataTexture {
  if (field) return field
  const size = 512
  const macro = fractal(size, 20261225, [3, 6, 12, 24])
  const billowA = worleyBillows(size, 41927, 6)
  const billowB = worleyBillows(size, 88213, 12)
  const detail = fractal(size, 90717, [8, 16, 32, 64])
  const anvil = fractal(size, 55109, [4, 8, 16])

  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const billows = billowA[i] * 0.65 + billowB[i] * 0.35
    const shape = Math.min(1, Math.max(0, macro[i] * 0.62 + billows * 0.46 - 0.04))
    const core = Math.pow(shape, 1.35)
    data[i * 4] = Math.round(shape * 255)
    data[i * 4 + 1] = Math.round(detail[i] * 255)
    data[i * 4 + 2] = Math.round(anvil[i] * 255)
    data[i * 4 + 3] = Math.round(core * 255)
  }

  fieldData = data
  const tex = new DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return (field = tex)
}

/**
 * Non-mipmapped module singleton of the pre-baked cloud atlas for 3D raymarching
 * inside `SummerSky`: immune to per-pixel raymarch dFdx/dFdy mipmap collapse AND
 * never disposed by React StrictMode double-mount cleanup.
 */
export function getSkyCloudField(): DataTexture {
  if (skyField) return skyField
  const base = getCloudField()
  const tex = new DataTexture(fieldData, base.image.width, base.image.height)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return (skyField = tex)
}

/** Pre-baked density + height-profile + footprint mask shared by clouds and shadows. */
export const CLOUD_GLSL = /* glsl */ `
uniform sampler2D uCloudField;
uniform vec4 uCampusRect;
uniform vec4 uTerrainRect;
uniform vec2 uCloudWind;
uniform float uCloudTime;
uniform float uCover;

float cloudMask(vec2 p) {
  vec2 d = max(uCampusRect.xy - p, p - uCampusRect.zw);
  float clear = smoothstep(35.0, 210.0, length(max(d, 0.0)));
  vec2 e = max(uTerrainRect.xy - p, p - uTerrainRect.zw);
  return clear * (1.0 - smoothstep(-190.0, -20.0, max(e.x, e.y)));
}

vec2 cloudUv(vec2 p, float layer) {
  return p / ${CLOUD_TILE.toFixed(1)} + uCloudWind * uCloudTime + layer * vec2(0.014, 0.006);
}

float cloudDensity(vec2 p, float layer) {
  vec2 uv = cloudUv(p, layer);
  vec4 tex = texture2D(uCloudField, uv);
  float wisp = texture2D(uCloudField, uv * 3.1 + vec2(0.37, 0.19) - uCloudWind * uCloudTime * 0.35).g;
  // Asymmetric cumulus vertical profile: flat soft base, rounded billowing crown.
  float topLimit = 0.72 + 0.28 * tex.b;
  float bottomFade = smoothstep(0.0, 0.22, layer);
  float topFade = 1.0 - smoothstep(topLimit * 0.58, topLimit, layer);
  float profile = bottomFade * topFade;
  float eroded = tex.r * 0.78 + wisp * 0.22 - (1.0 - profile) * 0.24;
  return smoothstep(uCover, uCover + 0.22, eroded) * profile;
}
`
