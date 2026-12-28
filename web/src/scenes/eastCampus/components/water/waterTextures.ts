import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three'
import { islet, northTip, section, southTip } from '../../../../config/lakePlan'

let wavePackCache: DataTexture | null = null
let shoreFieldCache: DataTexture | null = null
let bedTextureCache: Texture | null = null
const loader = new TextureLoader()

/**
 * Pre-baked 512x512 seamless flowing water atlas (computed once; zero runtime simulation):
 * - R, G: multi-train crossing swell + capillary wave slopes (normal XY)
 * - B: normalized wave elevation for specular crest highlights
 * - A: tileable caustic web intensity for shallow pebble-shelf shimmer
 */
export function getWaterWavePack(): DataTexture {
  if (wavePackCache) return wavePackCache
  const n = 512
  const pixels = new Uint8Array(n * n * 4)
  const twoPi = Math.PI * 2

  for (let j = 0; j < n; j++) {
    const b = (j / n) * twoPi
    for (let i = 0; i < n; i++) {
      const a = (i / n) * twoPi
      const k = (j * n + i) * 4

      // Broad flowing swell trains + crossing wind ripples (exact integer harmonics -> 100% seamless)
      const w1 = Math.sin(3 * a + 5 * b + 0.65 * Math.sin(2 * b - a))
      const w2 = Math.sin(7 * a - 4 * b + 0.55 * Math.cos(3 * a + 2 * b))
      const w3 = Math.sin(13 * a + 11 * b + 0.4 * Math.sin(5 * b))
      const w4 = Math.cos(19 * a - 17 * b)
      const height = 0.5 + 0.22 * w1 + 0.14 * w2 + 0.09 * w3 + 0.05 * w4

      // Analytical wave slopes (dx, dz) tuned for crisp visible flow without harsh aliasing
      const dx =
        Math.cos(3 * a + 5 * b + 0.65 * Math.sin(2 * b - a)) * 0.22 +
        Math.cos(7 * a - 4 * b + 0.55 * Math.cos(3 * a + 2 * b)) * 0.18 +
        Math.cos(13 * a + 11 * b + 0.4 * Math.sin(5 * b)) * 0.14 -
        Math.sin(19 * a - 17 * b) * 0.09
      const dz =
        Math.cos(3 * a + 5 * b + 0.65 * Math.sin(2 * b - a)) * 0.26 -
        Math.cos(7 * a - 4 * b + 0.55 * Math.cos(3 * a + 2 * b)) * 0.15 +
        Math.cos(13 * a + 11 * b + 0.4 * Math.sin(5 * b)) * 0.16 +
        Math.sin(19 * a - 17 * b) * 0.1

      // Pre-baked sharp-ridged underwater caustic filaments
      const cA = Math.abs(Math.sin(5 * a + 3 * b + 0.85 * Math.sin(4 * b - 2 * a)))
      const cB = Math.abs(Math.sin(4 * a - 6 * b + 0.8 * Math.cos(3 * a + 5 * b)))
      const caustic = Math.pow(Math.max(0, 1 - Math.min(cA, cB)), 3.2)

      pixels[k] = Math.max(0, Math.min(255, Math.round(128 + dx * 127)))
      pixels[k + 1] = Math.max(0, Math.min(255, Math.round(128 + dz * 127)))
      pixels[k + 2] = Math.max(0, Math.min(255, Math.round(height * 255)))
      pixels[k + 3] = Math.max(0, Math.min(255, Math.round(caustic * 255)))
    }
  }

  const tex = new DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 8
  tex.needsUpdate = true
  return (wavePackCache = tex)
}

/**
 * Pre-baked Ruqin Lake shoreline distance & channel flow map:
 * - R: normalized depth (0 at bank/islet -> 1 at 4.2m offshore)
 * - G: shoreline lapping foam mask
 * - B, A: gentle flow tangent vector curving naturally around the banks and islet
 */
export function getLakeShoreField(): DataTexture {
  if (shoreFieldCache) return shoreFieldCache
  const w = 512
  const h = 1536
  const data = new Uint8Array(w * h * 4)

  for (let j = 0; j < h; j++) {
    const z = -76 + (114 * (j + 0.5)) / h
    const left = section(z, 1)
    const right = section(z, 2)
    const leftN = section(Math.min(southTip - 0.1, z + 0.5), 1)
    const rightN = section(Math.min(southTip - 0.1, z + 0.5), 2)
    const centerSlopeX = (leftN + rightN - (left + right)) * 0.5

    for (let i = 0; i < w; i++) {
      const x = 296 + (32 * (i + 0.5)) / w
      const shoreDist = Math.min(x - left, right - x, z - northTip, southTip - z)
      const dz = (z - islet.z) / islet.rz
      const dxIso = (x - islet.x - 0.6 * dz) / islet.rx
      const isoR = Math.hypot(dxIso, dz)
      const islandDist = (isoR - 1) * islet.rx
      const minDist = Math.max(0, Math.min(shoreDist, islandDist))

      const depth = Math.min(1, minDist / 4.2)
      const foam = Math.exp(-minDist * 1.95)

      // Smooth channel current flowing north-to-south and deflecting gently around the islet
      let fx = centerSlopeX * 0.6
      let fz = 1.0
      if (isoR < 2.2) {
        const push = (1 - isoR / 2.2) * 0.85
        fx += (dxIso >= 0 ? 1 : -1) * push
      }
      const flen = Math.hypot(fx, fz) || 1
      fx /= flen
      fz /= flen

      const idx = (j * w + i) * 4
      data[idx] = Math.round(depth * 255)
      data[idx + 1] = Math.round(foam * 255)
      data[idx + 2] = Math.round((fx * 0.5 + 0.5) * 255)
      data[idx + 3] = Math.round((fz * 0.5 + 0.5) * 255)
    }
  }

  const tex = new DataTexture(data, w, h)
  tex.magFilter = LinearFilter
  tex.minFilter = LinearFilter
  tex.needsUpdate = true
  return (shoreFieldCache = tex)
}

export function getLakeBedTexture(): Texture {
  if (!bedTextureCache) {
    bedTextureCache = loader.load('/assets/pbr/pebble_ground/diffuse.jpg')
    bedTextureCache.wrapS = bedTextureCache.wrapT = RepeatWrapping
    bedTextureCache.colorSpace = SRGBColorSpace
    bedTextureCache.anisotropy = 8
  }
  return bedTextureCache
}
