import * as THREE from 'three'
import { createNoise2D } from 'simplex-noise'

export interface BrickPbrMaps {
  map: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function buildNormalFromHeight(heightCanvas: HTMLCanvasElement, strength: number, repeat: number) {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')!
  const dst = ctx.createImageData(w, h)

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w
    const wy = ((y % h) + h) % h
    return src[(wy * w + wx) * 4] / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1)
      const t = sample(x, y - 1)
      const tr = sample(x + 1, y - 1)
      const l = sample(x - 1, y)
      const r = sample(x + 1, y)
      const bl = sample(x - 1, y + 1)
      const b = sample(x, y + 1)
      const br = sample(x + 1, y + 1)
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength
      const invLen = 1 / Math.hypot(dx, dy, 1)
      const idx = (y * w + x) * 4
      dst.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 3] = 255
    }
  }
  ctx.putImageData(dst, 0, 0)
  const tex = new THREE.CanvasTexture(out)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 16
  return tex
}

let cachedBrickPbr: BrickPbrMaps | null = null
let cachedPerforatedPbr: BrickPbrMaps | null = null

export function brickPbr(): BrickPbrMaps {
  if (cachedBrickPbr) return cachedBrickPbr
  const size = 512
  const c = document.createElement('canvas')
  const hc = document.createElement('canvas')
  const rc = document.createElement('canvas')
  c.width = c.height = hc.width = hc.height = rc.width = rc.height = size
  const ctx = c.getContext('2d')!
  const hCtx = hc.getContext('2d')!
  const rCtx = rc.getContext('2d')!
  const noise = createNoise2D(seeded(20261224))
  const grain = createNoise2D(seeded(77319))

  ctx.fillStyle = '#c8bfb5'
  ctx.fillRect(0, 0, size, size)
  hCtx.fillStyle = '#282828'
  hCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#f2f2f2'
  rCtx.fillRect(0, 0, size, size)

  const basePalette: [number, number, number][] = [
    [138, 66, 51],
    [152, 75, 58],
    [126, 59, 46],
    [160, 82, 63],
    [132, 64, 49],
  ]
  const rows = 24
  const cols = 8
  const rowH = size / rows
  const colW = size / cols
  for (let i = 0; i < rows; i++) {
    for (let j = -1; j <= cols; j++) {
      const bx = colW * j + colW * 0.5 * (i % 2) + 2.2
      const by = i * rowH + 2.2
      const bw = colW - 4.4
      const bh = rowH - 4.2
      const [r, g, b] = basePalette[Math.abs(i * 19 + j * 7 + (i ^ j)) % basePalette.length]
      const n = noise(i * 0.55, j * 0.7) * 14
      ctx.fillStyle = `rgb(${Math.round(r + n)},${Math.round(g + n * 0.7)},${Math.round(b + n * 0.5)})`
      ctx.fillRect(bx, by, bw, bh)

      const hBase = Math.round(205 + noise(i * 1.1, j * 1.3) * 28)
      hCtx.fillStyle = `rgb(${hBase},${hBase},${hBase})`
      hCtx.fillRect(bx + 1, by + 1, bw - 2, bh - 2)

      const rBase = Math.round(186 + grain(i * 0.9, j * 1.2) * 32)
      rCtx.fillStyle = `rgb(${rBase},${rBase},${rBase})`
      rCtx.fillRect(bx, by, bw, bh)

      ctx.fillStyle = 'rgba(255,228,205,0.12)'
      ctx.fillRect(bx, by, bw, 2.0)
      ctx.fillStyle = 'rgba(42,18,12,0.22)'
      ctx.fillRect(bx, by + bh - 2.2, bw, 2.2)
    }
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(0.75, 0.75)
  map.anisotropy = 16

  const roughnessMap = new THREE.CanvasTexture(rc)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(0.75, 0.75)
  roughnessMap.anisotropy = 16

  const normalMap = buildNormalFromHeight(hc, 2.8, 0.75)
  return (cachedBrickPbr = { map, normalMap, roughnessMap })
}

export function brick() {
  return brickPbr().map
}

export function perforatedBrickPbr(): BrickPbrMaps {
  if (cachedPerforatedPbr) return cachedPerforatedPbr
  const size = 512
  const c = document.createElement('canvas')
  const hc = document.createElement('canvas')
  const rc = document.createElement('canvas')
  c.width = c.height = hc.width = hc.height = rc.width = rc.height = size
  const ctx = c.getContext('2d')!
  const hCtx = hc.getContext('2d')!
  const rCtx = rc.getContext('2d')!
  const noise = createNoise2D(seeded(99812))

  ctx.clearRect(0, 0, size, size)
  hCtx.fillStyle = '#181818'
  hCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#ebebeb'
  rCtx.fillRect(0, 0, size, size)

  const palette: [number, number, number][] = [
    [136, 65, 50],
    [149, 73, 56],
    [122, 57, 44],
    [143, 69, 53],
  ]
  const rows = 28
  const cols = 14
  const rowH = size / rows
  const colW = size / cols
  for (let i = 0; i < rows; i++) {
    const y = i * rowH
    const offset = (i % 2) * (colW * 0.5)
    for (let j = -1; j <= cols; j++) {
      const x = j * colW + offset
      const bw = colW * 0.72
      const bh = rowH * 0.92
      const [r, g, b] = palette[Math.abs(i * 13 + j * 5) % palette.length]
      const n = noise(i * 0.45, j * 0.65) * 12
      ctx.fillStyle = `rgb(${Math.round(r + n)},${Math.round(g + n * 0.7)},${Math.round(b + n * 0.5)})`
      ctx.fillRect(x, y, bw, bh)

      const hVal = Math.round(212 + noise(i * 0.8, j * 0.9) * 24)
      hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`
      hCtx.fillRect(x + 1, y + 1, bw - 2, bh - 2)
      rCtx.fillStyle = `rgb(${Math.round(192 + n * 1.4)},${Math.round(192 + n * 1.4)},${Math.round(192 + n * 1.4)})`
      rCtx.fillRect(x, y, bw, bh)

      ctx.fillStyle = 'rgba(206,196,184,0.65)'
      ctx.fillRect(x, y, bw, 1.5)
      ctx.fillStyle = 'rgba(52,22,16,0.58)'
      ctx.fillRect(x, y + bh - 2.4, bw, 2.4)
      ctx.fillRect(x + bw - 2.0, y, 2.0, bh)
    }
  }

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(0.58, 0.58)
  map.anisotropy = 16

  const roughnessMap = new THREE.CanvasTexture(rc)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(0.58, 0.58)
  roughnessMap.anisotropy = 16

  const normalMap = buildNormalFromHeight(hc, 3.0, 0.58)
  return (cachedPerforatedPbr = { map, normalMap, roughnessMap })
}

export function perforatedBrick() {
  return perforatedBrickPbr().map
}
