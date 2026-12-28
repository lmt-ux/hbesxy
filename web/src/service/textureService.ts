import * as THREE from 'three'
import { PBRTextureSet } from '../domain/scene'

const pbrCache = new Map<string, PBRTextureSet>()
const canvasTexCache = new Map<string, THREE.CanvasTexture>()

function heightToNormalMap(heightCanvas: HTMLCanvasElement, strength = 2.4): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const hCtx = heightCanvas.getContext('2d')!
  const src = hCtx.getImageData(0, 0, w, h).data

  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const outCtx = outCanvas.getContext('2d')!
  const dst = outCtx.createImageData(w, h)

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
      const dz = 1.0
      const invLen = 1 / Math.hypot(dx, dy, dz)

      const idx = (y * w + x) * 4
      dst.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255)
      dst.data[idx + 3] = 255
    }
  }

  outCtx.putImageData(dst, 0, 0)
  const tex = new THREE.CanvasTexture(outCanvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function finalizeSet(
  albedo: HTMLCanvasElement,
  height: HTMLCanvasElement | null,
  rough: HTMLCanvasElement | null,
  repeatX: number,
  repeatY: number,
  includePbr: boolean,
  normalStrength = 2.4
): PBRTextureSet {
  const map = new THREE.CanvasTexture(albedo)
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(repeatX, repeatY)
  map.anisotropy = 16
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.colorSpace = THREE.SRGBColorSpace

  if (!includePbr || !height || !rough) {
    return { map }
  }

  const normalMap = heightToNormalMap(height, normalStrength)
  normalMap.repeat.set(repeatX, repeatY)
  normalMap.anisotropy = 16

  const roughnessMap = new THREE.CanvasTexture(rough)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(repeatX, repeatY)
  roughnessMap.anisotropy = 16

  return { map, normalMap, roughnessMap }
}

/**
 * Cached procedural texture factory service.
 */
export const textureService = {
  getGlazedTile(repeatX = 6, repeatY = 3, includePbr = false): PBRTextureSet {
    const key = `tile_${repeatX}_${repeatY}_${includePbr}`
    const cached = pbrCache.get(key)
    if (cached) return cached

    const size = 256
    const albedo = document.createElement('canvas')
    albedo.width = albedo.height = size
    const aCtx = albedo.getContext('2d')!
    const aImg = aCtx.createImageData(size, size)

    const height = includePbr ? document.createElement('canvas') : null
    const rough = includePbr ? document.createElement('canvas') : null
    let hCtx: CanvasRenderingContext2D | null = null
    let rCtx: CanvasRenderingContext2D | null = null
    let hImg: ImageData | null = null
    let rImg: ImageData | null = null

    if (height && rough) {
      height.width = height.height = size
      rough.width = rough.height = size
      hCtx = height.getContext('2d')!
      rCtx = rough.getContext('2d')!
      hImg = hCtx.createImageData(size, size)
      rImg = rCtx.createImageData(size, size)
    }

    const cols = 12
    const rows = 8
    const colW = size / cols
    const rowH = size / rows

    for (let y = 0; y < size; y++) {
      const rowFrac = (y % rowH) / rowH
      const courseShadow = rowFrac < 0.14 ? 0.68 : 1.0 - rowFrac * 0.12
      for (let x = 0; x < size; x++) {
        const colFrac = (x % colW) / colW
        const rib = Math.sin(colFrac * Math.PI)
        const shade = (0.72 + rib * 0.35) * courseShadow

        const idx = (y * size + x) * 4
        aImg.data[idx] = Math.min(255, Math.round(44 * shade))
        aImg.data[idx + 1] = Math.min(255, Math.round(62 * shade))
        aImg.data[idx + 2] = Math.min(255, Math.round(86 * shade))
        aImg.data[idx + 3] = 255

        if (hImg && rImg) {
          const hVal = Math.round((rib * 0.72 + (1 - rowFrac) * 0.28) * 255)
          hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hVal
          hImg.data[idx + 3] = 255

          const rVal = Math.round((0.26 + (1 - rib) * 0.42) * 255)
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal
          rImg.data[idx + 3] = 255
        }
      }
    }

    aCtx.putImageData(aImg, 0, 0)
    if (hCtx && hImg) hCtx.putImageData(hImg, 0, 0)
    if (rCtx && rImg) rCtx.putImageData(rImg, 0, 0)

    const result = finalizeSet(albedo, height, rough, repeatX, repeatY, includePbr, 3.6)
    pbrCache.set(key, result)
    return result
  },

  getGraniteBlock(repeatX = 3, repeatY = 2, includePbr = false): PBRTextureSet {
    const key = `granite_${repeatX}_${repeatY}_${includePbr}`
    const cached = pbrCache.get(key)
    if (cached) return cached

    const size = 512
    const albedo = document.createElement('canvas')
    albedo.width = albedo.height = size
    const aCtx = albedo.getContext('2d')!

    aCtx.fillStyle = '#d3d7db'
    aCtx.fillRect(0, 0, size, size)

    // Smooth radial mineral flecks & subtle cloudy bands instead of 2px square noise
    for (let i = 0; i < 6500; i++) {
      const x = (i * 137 + Math.floor(i / 48) * 19) % size
      const y = (i * 251 + Math.floor(i / 64) * 13) % size
      const v = 198 + ((i * 29) % 30) - 15
      const a = 0.22 + ((i * 17) % 10) * 0.03
      aCtx.fillStyle = `rgba(${v},${v + 2},${v + 4},${a})`
      aCtx.beginPath()
      aCtx.arc(x, y, 1.2 + (i % 3) * 0.85, 0, Math.PI * 2)
      aCtx.fill()
    }

    const panelW = 128
    const panelH = 128
    aCtx.strokeStyle = 'rgba(72, 80, 88, 0.42)'
    aCtx.lineWidth = 3
    for (let x = 0; x <= size; x += panelW) {
      aCtx.beginPath(); aCtx.moveTo(x, 0); aCtx.lineTo(x, size); aCtx.stroke()
    }
    for (let y = 0; y <= size; y += panelH) {
      aCtx.beginPath(); aCtx.moveTo(0, y); aCtx.lineTo(size, y); aCtx.stroke()
    }

    if (!includePbr) {
      const result = finalizeSet(albedo, null, null, repeatX, repeatY, false)
      pbrCache.set(key, result)
      return result
    }

    const height = document.createElement('canvas')
    const rough = document.createElement('canvas')
    height.width = rough.width = size
    height.height = rough.height = size
    const hCtx = height.getContext('2d')!
    const rCtx = rough.getContext('2d')!

    hCtx.fillStyle = '#e8e8e8'
    hCtx.fillRect(0, 0, size, size)
    rCtx.fillStyle = '#9e9e9e'
    rCtx.fillRect(0, 0, size, size)

    hCtx.strokeStyle = '#383838'
    hCtx.lineWidth = 3
    rCtx.strokeStyle = '#f0f0f0'
    rCtx.lineWidth = 3
    for (let x = 0; x <= size; x += panelW) {
      hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x, size); hCtx.stroke()
      rCtx.beginPath(); rCtx.moveTo(x, 0); rCtx.lineTo(x, size); rCtx.stroke()
    }
    for (let y = 0; y <= size; y += panelH) {
      hCtx.beginPath(); hCtx.moveTo(0, y); hCtx.lineTo(size, y); hCtx.stroke()
      rCtx.beginPath(); rCtx.moveTo(0, y); rCtx.lineTo(size, y); rCtx.stroke()
    }

    const result = finalizeSet(albedo, height, rough, repeatX, repeatY, true, 2.2)
    pbrCache.set(key, result)
    return result
  },

  getStonePaver(repeatX = 12, repeatY = 24, includePbr = false): PBRTextureSet {
    const key = `paver_${repeatX}_${repeatY}_${includePbr}`
    const cached = pbrCache.get(key)
    if (cached) return cached

    const size = 256
    const albedo = document.createElement('canvas')
    albedo.width = albedo.height = size
    const aCtx = albedo.getContext('2d')!

    const height = includePbr ? document.createElement('canvas') : null
    const rough = includePbr ? document.createElement('canvas') : null
    let hCtx: CanvasRenderingContext2D | null = null
    let rCtx: CanvasRenderingContext2D | null = null
    if (height && rough) {
      height.width = rough.width = size
      height.height = rough.height = size
      hCtx = height.getContext('2d')!
      rCtx = rough.getContext('2d')!
    }

    const step = 32
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const shade = 172 + (((x * 11 + y * 17) / step) % 24)
        aCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`
        aCtx.fillRect(x, y, step, step)
        aCtx.strokeStyle = 'rgba(70,76,82,0.5)'
        aCtx.lineWidth = 2
        aCtx.strokeRect(x, y, step, step)

        if (hCtx && rCtx) {
          hCtx.fillStyle = '#dcdcdc'
          hCtx.fillRect(x, y, step, step)
          const rv = 170 + (((x + y) / step) % 28)
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`
          rCtx.fillRect(x, y, step, step)
          hCtx.strokeStyle = '#303030'
          hCtx.lineWidth = 2
          hCtx.strokeRect(x, y, step, step)
        }
      }
    }

    const result = finalizeSet(albedo, height, rough, repeatX, repeatY, includePbr, 2.4)
    pbrCache.set(key, result)
    return result
  },

  getAsphalt(repeatX = 4, repeatY = 14, includePbr = false): PBRTextureSet {
    const key = `asphalt_${repeatX}_${repeatY}_${includePbr}`
    const cached = pbrCache.get(key)
    if (cached) return cached

    const size = 256
    const albedo = document.createElement('canvas')
    albedo.width = albedo.height = size
    const aCtx = albedo.getContext('2d')!

    const height = includePbr ? document.createElement('canvas') : null
    const rough = includePbr ? document.createElement('canvas') : null
    let hCtx: CanvasRenderingContext2D | null = null
    let rCtx: CanvasRenderingContext2D | null = null
    if (height && rough) {
      height.width = rough.width = size
      height.height = rough.height = size
      hCtx = height.getContext('2d')!
      rCtx = rough.getContext('2d')!
      hCtx.fillStyle = '#808080'
      hCtx.fillRect(0, 0, size, size)
      rCtx.fillStyle = '#cfcfcf'
      rCtx.fillRect(0, 0, size, size)
    }

    aCtx.fillStyle = '#434a53'
    aCtx.fillRect(0, 0, size, size)

    const count = includePbr ? 7500 : 4000
    for (let i = 0; i < count; i++) {
      const x = (i * 53 + (i % 7) * 19) % size
      const y = (i * 97 + Math.floor(i / 35)) % size
      const d = ((i * 31) % 34) - 17
      const v = 67 + d
      aCtx.fillStyle = `rgb(${v},${v + 4},${v + 9})`
      aCtx.fillRect(x, y, 2, 2)
      if (hCtx) {
        const hv = 128 + d * 2
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`
        hCtx.fillRect(x, y, 2, 2)
      }
    }

    const result = finalizeSet(albedo, height, rough, repeatX, repeatY, includePbr, 1.8)
    pbrCache.set(key, result)
    return result
  },

  getGrass(repeatX = 14, repeatY = 24, includePbr = false): PBRTextureSet {
    const key = `grass_${repeatX}_${repeatY}_${includePbr}`
    const cached = pbrCache.get(key)
    if (cached) return cached

    const size = 256
    const albedo = document.createElement('canvas')
    albedo.width = albedo.height = size
    const aCtx = albedo.getContext('2d')!

    const height = includePbr ? document.createElement('canvas') : null
    const rough = includePbr ? document.createElement('canvas') : null
    let hCtx: CanvasRenderingContext2D | null = null
    let rCtx: CanvasRenderingContext2D | null = null
    if (height && rough) {
      height.width = rough.width = size
      height.height = rough.height = size
      hCtx = height.getContext('2d')!
      rCtx = rough.getContext('2d')!
      hCtx.fillStyle = '#808080'
      hCtx.fillRect(0, 0, size, size)
      rCtx.fillStyle = '#e0e0e0'
      rCtx.fillRect(0, 0, size, size)
    }

    aCtx.fillStyle = '#5a973c'
    aCtx.fillRect(0, 0, size, size)
    aCtx.fillStyle = 'rgba(255,255,255,0.045)'
    aCtx.fillRect(0, 0, size / 2, size)

    const count = includePbr ? 7000 : 3800
    for (let i = 0; i < count; i++) {
      const x = (i * 67 + (i % 11) * 13) % size
      const y = (i * 113 + Math.floor(i / 29)) % size
      const g = 132 + ((i * 23) % 44) - 18
      const r = Math.round(g * 0.62)
      const b = Math.round(g * 0.36)
      aCtx.fillStyle = `rgb(${r},${g},${b})`
      aCtx.fillRect(x, y, 2, 3)

      if (hCtx) {
        const hv = 110 + ((i * 17) % 50)
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`
        hCtx.fillRect(x, y, 2, 3)
      }
    }

    const result = finalizeSet(albedo, height, rough, repeatX, repeatY, includePbr, 1.5)
    pbrCache.set(key, result)
    return result
  },

  getAcademicFacade(baseColor: string, floors: number, isNight: boolean, repeat = 1): THREE.CanvasTexture {
    const key = `facade_${baseColor}_${floors}_${isNight}_${repeat}`
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')!

    ctx.fillStyle = baseColor
    ctx.fillRect(0, 0, 512, 512)

    ctx.fillStyle = '#9e978b'
    ctx.fillRect(0, 470, 512, 42)

    const rows = Math.max(3, floors)
    const cols = 8
    const rowH = 460 / rows
    const colW = 512 / cols

    for (let r = 0; r < rows; r++) {
      const y = 8 + r * rowH
      ctx.fillStyle = 'rgba(85, 76, 62, 0.25)'
      ctx.fillRect(0, y + rowH - 6, 512, 5)

      for (let c = 0; c < cols; c++) {
        const x = c * colW + 8
        const w = colW - 16
        const h = rowH * 0.58

        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.fillRect(c * colW, y, 6, rowH)

        const lit = isNight && (r * 7 + c * 11) % 4 !== 0
        ctx.fillStyle = lit ? '#ffd98a' : isNight ? '#172538' : '#31495e'
        ctx.fillRect(x, y + rowH * 0.16, w, h)

        ctx.strokeStyle = '#1f2937'
        ctx.lineWidth = 3
        ctx.strokeRect(x, y + rowH * 0.16, w, h)
        ctx.beginPath()
        ctx.moveTo(x + w / 2, y + rowH * 0.16)
        ctx.lineTo(x + w / 2, y + rowH * 0.16 + h)
        ctx.stroke()
      }
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat, repeat)
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },

  getSignBoard(text: string, width = 512, height = 128, fontSize = 36): THREE.CanvasTexture {
    const key = `sign_${text}_${width}_${height}_${fontSize}`
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!

    ctx.fillStyle = '#194a8d'
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = Math.max(4, Math.round(height * 0.04))
    ctx.strokeRect(6, 6, width - 12, height - 12)

    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${fontSize}px "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, width / 2, height / 2 + 2)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },

  getBlueTrack(repeatX = 1, repeatY = 16): THREE.CanvasTexture {
    const key = `bluetrack_${repeatX}_${repeatY}`
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#2e6b8a'
    ctx.fillRect(0, 0, size, size)

    for (let i = 0; i < 5200; i++) {
      const x = (i * 113 + (i % 7) * 29) % size
      const y = (i * 199 + Math.floor(i / 37) * 17) % size
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(12,44,66,0.08)'
      ctx.beginPath()
      ctx.arc(x, y, 1.4 + (i % 4) * 0.7, 0, Math.PI * 2)
      ctx.fill()
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 16
    tex.repeat.set(repeatX, repeatY)
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },

  getCortenSteel(): THREE.CanvasTexture {
    const key = 'corten_steel'
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#5e3226'
    ctx.fillRect(0, 0, size, size)

    // Vertical rainwater rust patina streaks + iron oxide mottling
    for (let i = 0; i < 180; i++) {
      const x = (i * 47 + (i % 11) * 19) % size
      const w = 2 + (i % 5) * 1.4
      const g = ctx.createLinearGradient(0, 0, 0, size)
      g.addColorStop(0, i % 2 === 0 ? 'rgba(148,74,40,0.22)' : 'rgba(56,24,16,0.20)')
      g.addColorStop(0.55, 'rgba(112,54,32,0.10)')
      g.addColorStop(1, 'rgba(38,16,12,0.24)')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, w, size)
    }
    for (let i = 0; i < 6000; i++) {
      const x = (i * 59 + (i % 13) * 7) % size
      const y = (i * 101 + Math.floor(i / 20)) % size
      ctx.fillStyle = i % 3 === 0 ? 'rgba(142,74,44,0.24)' : 'rgba(42,18,13,0.24)'
      ctx.fillRect(x, y, 3, 2)
    }

    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 16
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },

  getRoadMarking(type: 'diamond' | 'left-straight'): THREE.CanvasTexture {
    const key = `marking_${type}`
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 256, 512)
    ctx.strokeStyle = 'rgba(235, 240, 244, 0.9)'
    ctx.fillStyle = 'rgba(235, 240, 244, 0.9)'

    if (type === 'diamond') {
      ctx.lineWidth = 22
      ctx.beginPath()
      ctx.moveTo(128, 36)
      ctx.lineTo(222, 256)
      ctx.lineTo(128, 476)
      ctx.lineTo(34, 256)
      ctx.closePath()
      ctx.stroke()
    } else {
      // Straight + Left turn arrow (as seen on Shuangzhi Avenue north approach)
      ctx.fillRect(148, 120, 32, 340)
      ctx.beginPath()
      ctx.moveTo(164, 48)
      ctx.lineTo(224, 150)
      ctx.lineTo(104, 150)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(148, 250)
      ctx.lineTo(74, 250)
      ctx.lineTo(74, 282)
      ctx.lineTo(148, 282)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(24, 266)
      ctx.lineTo(94, 206)
      ctx.lineTo(94, 326)
      ctx.closePath()
      ctx.fill()
    }

    // Realistic weathered thermoplastic wear: tire scuffs & micro asphalt aggregate bleed-through
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73 + (i % 19) * 11) % 256
      const y = (i * 137 + Math.floor(i / 17) * 7) % 512
      const a = 0.08 + ((i * 29) % 10) * 0.025
      ctx.fillStyle = `rgba(0,0,0,${a})`
      ctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 4))
    }
    ctx.globalCompositeOperation = 'source-over'

    const tex = new THREE.CanvasTexture(canvas)
    tex.anisotropy = 16
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },

  getCulturalBanner(text: string, bgColor = '#9b2226'): THREE.CanvasTexture {
    const key = `banner_${text}_${bgColor}`
    const cached = canvasTexCache.get(key)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, 128, 512)
    ctx.strokeStyle = '#fde68a'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, 112, 496)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const chars = Array.from(text)
    const startY = 256 - ((chars.length - 1) * 52) / 2
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, 64, startY + idx * 52)
    })

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    canvasTexCache.set(key, tex)
    return tex
  },
}
