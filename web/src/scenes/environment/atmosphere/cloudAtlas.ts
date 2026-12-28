import { DataTexture, LinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three'

const SIZE = 256

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177)
  n = (n ^ (n >>> 13)) >>> 0
  n = Math.imul(n, 1274126177) >>> 0
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

let cachedNoise: DataTexture | null = null

/**
 * Compact 256x256 seamless hardware-filtered RGBA noise kernel (256 KB, L1-cached on GPU)
 * used by the 7-octave analytical fractal cloud shader (Inigo Quilez technique):
 * - R/G: two independent white-noise lattices for smooth hardware bilinear value noise & curl warp
 * - B: smooth periodic Worley billow ridge lattice (freq 8) for sculpted cumulus cauliflower crowns
 * - A: fine periodic Worley lattice (freq 16) for crisp sunlit cloud rims
 * Automatically survives WebGL context loss/restore via CPU Uint8Array backing store.
 */
export function getSkyNoiseTexture(): DataTexture {
  if (cachedNoise) return cachedNoise

  // Precompute periodic Worley feature points for B (p=8) and A (p=16)
  const buildWorley = (period: number, seed: number) => {
    const px = new Float32Array(period * period)
    const py = new Float32Array(period * period)
    for (let y = 0; y < period; y++) {
      for (let x = 0; x < period; x++) {
        const i = y * period + x
        px[i] = hash2(x, y, seed)
        py[i] = hash2(x, y, seed + 31)
      }
    }
    const out = new Uint8Array(SIZE * SIZE)
    const scale = period / SIZE
    for (let y = 0; y < SIZE; y++) {
      const gy = y * scale
      const cy = Math.floor(gy)
      const fy = gy - cy
      for (let x = 0; x < SIZE; x++) {
        const gx = x * scale
        const cx = Math.floor(gx)
        const fx = gx - cx
        let minD2 = 8.0
        for (let dy = -1; dy <= 1; dy++) {
          const ny = ((cy + dy) % period + period) % period
          for (let dx = -1; dx <= 1; dx++) {
            const nx = ((cx + dx) % period + period) % period
            const ci = ny * period + nx
            const rx = dx + px[ci] - fx
            const ry = dy + py[ci] - fy
            const d2 = rx * rx + ry * ry
            if (d2 < minD2) minD2 = d2
          }
        }
        const billow = Math.max(0, Math.min(1, 1.0 - Math.sqrt(minD2)))
        out[y * SIZE + x] = Math.round(billow * 255)
      }
    }
    return out
  }

  const w8 = buildWorley(8, 307)
  const w16 = buildWorley(16, 619)
  const data = new Uint8Array(SIZE * SIZE * 4)

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x
      const o = i * 4
      data[o] = Math.round(hash2(x, y, 101) * 255)
      data[o + 1] = Math.round(hash2((x + 37) & 255, (y + 17) & 255, 211) * 255)
      data[o + 2] = w8[i]
      data[o + 3] = w16[i]
    }
  }

  const tex = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true

  cachedNoise = tex
  return tex
}
