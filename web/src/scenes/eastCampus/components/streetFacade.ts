import type { Kit } from '../../../engine/components/SiteKit'
import type { Streetscape } from '../../../engine/components/Streetscape'
import type { XYZ } from '../../../config/planScale'

export type FacadeAxis = 'w' | 's' | 'n'
export interface Facade {
  axis: FacadeAxis
  plane: number
  start: number
}
export type PartKind = 'boxes' | 'glass' | 'lit' | 'metal' | 'steel' | 'foliage' | 'cylinders'

export interface SignItem {
  text: string
  position: XYZ
  rotation: XYZ
  fontSize: number
  color: string
  lineHeight?: number
  maxWidth?: number
}
export interface BadgeItem {
  position: XYZ
  yaw: number
  radius: number
  color: string
  ring: string
}
export interface FacadeOutput {
  signs: SignItem[]
  badges: BadgeItem[]
}

export const faceYaw = (f: Facade) => (f.axis === 'w' ? -Math.PI / 2 : f.axis === 'n' ? Math.PI : 0)
export const faceNormal = (f: Facade): XYZ =>
  f.axis === 'w' ? [-1, 0, 0] : f.axis === 'n' ? [0, 0, -1] : [0, 0, 1]
export function facePoint(f: Facade, u: number, y: number, out: number): XYZ {
  if (f.axis === 'w') return [f.plane - out, y, f.start + u]
  if (f.axis === 's') return [f.start + u, y, f.plane + out]
  return [f.start + u, y, f.plane - out]
}
export function put(
  k: Kit,
  kind: PartKind,
  f: Facade,
  u: number,
  y: number,
  out: number,
  su: number,
  sh: number,
  so: number,
  color: string,
  pitch = 0,
) {
  const c = f.start + u
  const p: [number, number, number, number, number, number, string, number, number] =
    f.axis === 'w'
      ? [f.plane - out, y, c, so, sh, su, color, 0, pitch]
      : f.axis === 's'
        ? [c, y, f.plane + out, su, sh, so, color, 0, pitch]
        : [c, y, f.plane - out, su, sh, so, color, 0, pitch]
  k[kind].push(p)
}

export function textUnits(text: string) {
  let u = 0
  for (const ch of text) {
    if (ch === ' ') u += 0.36
    else if ('·.,-:[]()|/'.includes(ch)) u += 0.4
    else if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch)) u += 1.02
    else if (/[A-Z0-9]/.test(ch)) u += 0.68
    else u += 0.56
  }
  return u
}

export function addSign(
  out: FacadeOutput,
  f: Facade,
  text: string,
  u: number,
  y: number,
  outDist: number,
  fontSize: number,
  color: string,
  extra?: { lineHeight?: number; maxWidth?: number },
) {
  out.signs.push({
    text,
    position: facePoint(f, u, y, outDist),
    rotation: [0, faceYaw(f), 0],
    fontSize,
    color,
    ...extra,
  })
}

export function addBadge(
  out: FacadeOutput,
  f: Facade,
  u: number,
  y: number,
  outDist: number,
  radius: number,
  color: string,
  ring: string,
  glyph?: string,
  glyphColor = '#ffffff',
  glyphSize?: number,
) {
  const p = facePoint(f, u, y, outDist)
  out.badges.push({ position: p, yaw: faceYaw(f), radius, color, ring })
  if (glyph) {
    const n = faceNormal(f)
    out.signs.push({
      text: glyph,
      position: [p[0] + n[0] * 0.075, p[1], p[2] + n[2] * 0.075],
      rotation: [0, faceYaw(f), 0],
      fontSize: glyphSize ?? radius * 1.25,
      color: glyphColor,
    })
  }
}

export interface ShopPoster {
  u: number
  y: number
  w: number
  h: number
  color: string
  accent?: string
}
export interface ShopSpec {
  name: string
  sub?: string
  w: number
  wall: string
  frame: string
  signBg: string
  signFg: string
  subFg?: string
  accent?: string
  glassDay: string
  glassNight?: string
  glow?: 'warm' | 'cool' | 'coolDim'
  pilaster?: string
  open?: boolean
  produce?: boolean
  door?: 'l' | 'r' | 'c' | 'double'
  maxFont?: number
  logo?: { color: string; ring?: string; glyph?: string; glyphColor?: string; glyphSize?: number }
  vertical?: { text: string; bg: string; fg: string }
  poster?: ShopPoster
  posters?: ShopPoster[]
  awning?: string[]
  planter?: 'l' | 'r' | 'both'
  board?: boolean
}

export function addPlanter(
  k: Kit,
  f: Facade,
  u: number,
  outDist: number,
  yBase: number,
  scale: number,
  tint = '#4f7a3e',
) {
  put(k, 'boxes', f, u, yBase + 0.24 * scale, outDist, 0.5 * scale, 0.48 * scale, 0.5 * scale, '#504d48')
  put(k, 'boxes', f, u, yBase + 0.485 * scale, outDist, 0.55 * scale, 0.055 * scale, 0.55 * scale, '#847d72')
  put(k, 'foliage', f, u, yBase + 0.82 * scale, outDist, 0.62 * scale, 0.62 * scale, 0.62 * scale, tint)
  put(
    k,
    'foliage',
    f,
    u + 0.14 * scale,
    yBase + 1.02 * scale,
    outDist - 0.04 * scale,
    0.42 * scale,
    0.48 * scale,
    0.42 * scale,
    '#5c8745',
  )
  put(
    k,
    'foliage',
    f,
    u - 0.14 * scale,
    yBase + 0.7 * scale,
    outDist + 0.03 * scale,
    0.38 * scale,
    0.4 * scale,
    0.38 * scale,
    '#456d34',
  )
}

function addAFrame(k: Kit, f: Facade, u: number, outDist: number, yBase: number) {
  put(k, 'boxes', f, u, yBase + 0.55, outDist + 0.1, 0.6, 0.92, 0.035, '#39332e', -0.18)
  put(k, 'boxes', f, u, yBase + 0.55, outDist - 0.09, 0.6, 0.92, 0.035, '#39332e', 0.18)
  put(k, 'boxes', f, u, yBase + 0.54, outDist + 0.135, 0.48, 0.74, 0.018, '#f0eadd', -0.18)
  for (let i = 0; i < 3; i++)
    put(k, 'boxes', f, u, yBase + 0.78 - i * 0.18, outDist + 0.155 + i * 0.045, 0.34, 0.075, 0.012, i === 0 ? '#b94636' : '#7b756a', -0.18)
  put(k, 'boxes', f, u, yBase + 1.045, outDist, 0.68, 0.065, 0.11, '#a67a4c')
}

function addPoster(k: Kit, f: Facade, u: number, poster: ShopPoster, outDist: number) {
  put(k, 'lit', f, u, poster.y, outDist, poster.w, poster.h, 0.022, poster.color)
  put(k, 'boxes', f, u, poster.y + poster.h * 0.3, outDist + 0.018, poster.w * 0.7, poster.h * 0.1, 0.012, poster.accent ?? '#ffffff')
  put(k, 'boxes', f, u, poster.y - poster.h * 0.05, outDist + 0.018, poster.w * 0.55, poster.h * 0.045, 0.012, '#ffffff')
  put(k, 'boxes', f, u, poster.y + poster.h * 0.16, outDist + 0.018, poster.w * 0.55, poster.h * 0.045, 0.012, '#ffffff')
}

export function addShop(
  k: Kit,
  out: FacadeOutput,
  f: Facade,
  u0: number,
  s: ShopSpec,
  night: boolean,
  seed = 0,
) {
  const w = s.w,
    uC = u0 + w / 2
  const yBase = 0.125
  const pil = s.pilaster ?? '#3c4146'
  const accent = s.accent ?? s.frame

  // Wall panel and structural pilasters.
  put(k, 'boxes', f, uC, 2.09, 0.025, w - 0.02, 4.14, 0.09, s.wall)
  for (const u of [u0 + 0.11, u0 + w - 0.11]) {
    put(k, 'boxes', f, u, 2.13, 0.2, 0.22, 4.26, 0.32, pil)
    put(k, 'boxes', f, u, 0.32, 0.24, 0.28, 0.62, 0.4, '#726e67')
    put(k, 'boxes', f, u, 4.17, 0.22, 0.27, 0.1, 0.36, accent)
    put(k, 'metal', f, u, 4.24, 0.22, 0.24, 0.035, 0.38, '#b9c1c6')
  }
  // Granite skirting, threshold and warm stone step.
  put(k, 'boxes', f, uC, 0.2, 0.17, w - 0.32, 0.42, 0.24, '#4b4946')
  put(k, 'boxes', f, uC, yBase + 0.012, 0.34, w - 0.36, 0.035, 0.48, '#7e7c76')
  put(k, 'boxes', f, uC, yBase + 0.02, 0.61, w - 0.42, 0.026, 0.07, '#96938c')

  const glowNight =
    s.glassNight ?? (s.glow === 'cool' ? '#dceff8' : s.glow === 'coolDim' ? '#5c86a2' : '#ffdc98')
  const stripColor = s.glow === 'cool' ? '#e4f2f8' : s.glow === 'coolDim' ? '#88b9d8' : '#ffe0a4'

  const doorW = s.door === 'double' ? 1.82 : 1.0
  const gw = w - 0.5

  if (s.open) {
    // Open-front produce market: dark recess with stacked fruit crates and timber shelves.
    put(k, 'boxes', f, uC, 1.62, 0.04, w - 0.3, 2.58, 0.035, '#2b241f')
    for (const u of [u0 + 0.26, u0 + w - 0.26])
      put(k, 'boxes', f, u, 1.62, 0.15, 0.16, 2.72, 0.28, s.frame)
    put(k, 'boxes', f, uC, 2.92, 0.14, w - 0.3, 0.08, 0.17, s.frame)
    put(k, 'boxes', f, uC, 0.35, 0.14, w - 0.3, 0.1, 0.17, s.frame)
    // back shelf boards
    for (const y of [0.78, 1.22, 1.66, 2.1])
      put(k, 'boxes', f, uC, y, 0.18, w - 0.56, 0.045, 0.44, '#7a5d44')
    put(k, 'boxes', f, uC, 2.32, 0.035, w - 0.5, 0.09, 0.05, '#5b4532')
    put(k, 'lit', f, uC, 2.28, 0.09, w - 0.55, 0.06, 0.04, '#fff0cc')
    // crates stacked on the shelves
    const fruit = ['#d9432f', '#f0a23a', '#e4bf43', '#6fae4c', '#883f6c', '#e06f32', '#c2c944']
    for (let row = 0; row < 4; row++) {
      const y = 0.56 + row * 0.44
      for (let j = 0; j < 5; j++) {
        const u = u0 + 0.48 + j * 0.56 + (row % 2) * 0.14
        if (u > u0 + w - 0.4) continue
        put(k, 'boxes', f, u, y, 0.17, 0.46, 0.3, 0.38, j % 2 ? '#a97845' : '#956638')
        put(k, 'boxes', f, u, y + 0.17, 0.18, 0.38, 0.1, 0.31, fruit[(j * 2 + row * 3 + seed) % fruit.length])
        put(k, 'boxes', f, u, y + 0.04, 0.37, 0.18, 0.1, 0.02, '#f1ece0')
      }
    }
    // Hanging price cards.
    for (let i = 0; i < 4; i++)
      put(k, 'boxes', f, u0 + 0.62 + i * 0.62, 2.78, 0.34, 0.3, 0.17, 0.015, i % 2 ? '#f5e8b0' : '#f0eee4')
    // striped blue awning
    if (s.awning) {
      put(k, 'boxes', f, uC, 2.99, 0.62, w - 0.24, 0.055, 0.94, s.awning[0])
      put(k, 'boxes', f, uC, 2.9, 1.05, w - 0.24, 0.16, 0.035, s.awning[1])
      for (let i = 0; i < 6; i++)
        put(k, 'boxes', f, u0 + 0.42 + i * 0.45, 2.9, 1.072, 0.2, 0.16, 0.012, s.awning[0])
    }
    // Sidewalk crate stacks flanking the entrance.
    for (const [cu, cy, col] of [
      [u0 + 0.72, 0.33, '#c85834'],
      [u0 + 0.72, 0.64, '#d2a346'],
      [u0 + w - 0.72, 0.33, '#b88744'],
      [u0 + w - 0.72, 0.64, '#7fae4d'],
    ] as const) {
      put(k, 'boxes', f, cu, cy, 1.24, 0.56, 0.29, 0.42, '#9a6c3e')
      put(k, 'boxes', f, cu, cy + 0.16, 1.25, 0.48, 0.1, 0.35, col)
    }
  } else {
    const glassColor = night ? glowNight : s.glassDay
    put(k, 'glass', f, uC, 1.62, 0.1, gw, 2.54, 0.05, glassColor)
    // window head, sill and outer frame
    put(k, 'boxes', f, uC, 2.92, 0.12, gw + 0.1, 0.075, 0.15, s.frame)
    put(k, 'boxes', f, uC, 0.35, 0.12, gw + 0.1, 0.1, 0.17, s.frame)
    for (const u of [uC - gw / 2, uC + gw / 2])
      put(k, 'boxes', f, u, 1.62, 0.12, 0.06, 2.58, 0.15, s.frame)
    // door center
    let doorC: number
    if (s.door === 'l') doorC = uC - gw / 2 + doorW / 2 + 0.06
    else if (s.door === 'r') doorC = uC + gw / 2 - doorW / 2 - 0.06
    else doorC = uC
    // vertical mullions at regular bays plus door edges
    const bays = Math.max(2, Math.round(gw / 1.02))
    const bars: number[] = []
    for (let i = 1; i < bays; i++) bars.push(uC - gw / 2 + (gw * i) / bays)
    const doorEdges = s.door === 'double' ? [doorC - doorW / 2, doorC, doorC + doorW / 2] : [doorC - doorW / 2, doorC + doorW / 2]
    for (const e of doorEdges) if (Math.abs(e - uC) < gw / 2 - 0.05) bars.push(e)
    for (const b of [...new Set(bars.map((v) => Math.round(v * 100) / 100))]) {
      if (b <= uC - gw / 2 + 0.06 || b >= uC + gw / 2 - 0.06) continue
      const isDoor = doorEdges.some((e) => Math.abs(e - b) < 0.03)
      put(k, 'boxes', f, b, 1.62, 0.135, isDoor ? 0.07 : 0.048, 2.56, 0.11, s.frame)
    }
    // door head rail and stainless kick plates / handles
    put(k, 'boxes', f, doorC, 2.34, 0.14, doorW + 0.06, 0.07, 0.12, s.frame)
    put(k, 'boxes', f, doorC, 0.51, 0.15, doorW - 0.06, 0.16, 0.03, '#b6bbbd')
    if (s.door === 'double') {
      for (const d of [-0.12, 0.12]) {
        put(k, 'metal', f, doorC + d, 1.22, 0.17, 0.035, 0.62, 0.05, '#dde2e4')
        put(k, 'metal', f, doorC + d * 1.9, 1.22, 0.17, 0.03, 0.56, 0.05, '#cfd5d7')
      }
    } else {
      put(k, 'metal', f, doorC + (s.door === 'l' ? doorW / 2 - 0.14 : -doorW / 2 + 0.14), 1.24, 0.17, 0.035, 0.64, 0.05, '#dde2e4')
    }
    // interior top light strip just beneath the sign
    put(k, 'lit', f, uC, 3.005, 0.19, w - 0.72, 0.05, 0.05, stripColor)
    // posters / backlit menu panels behind glass
    const posters = [...(s.poster ? [s.poster] : []), ...(s.posters ?? [])]
    for (const poster of posters) addPoster(k, f, u0 + poster.u, poster, 0.16)
    // entrance mat
    put(k, 'boxes', f, uC, yBase + 0.022, 0.62, Math.min(1.2, doorW), 0.01, 0.42, '#3d3d3c')
  }

  // Signboard lightbox with raised frame and accent strip.
  put(k, 'boxes', f, uC, 3.59, 0.21, w - 0.04, 1.04, 0.42, '#262b30')
  put(k, 'boxes', f, uC, 3.59, 0.425, w - 0.16, 0.94, 0.045, s.frame)
  put(k, 'lit', f, uC, 3.59, 0.445, w - 0.2, 0.88, 0.04, s.signBg)
  put(k, 'lit', f, uC, 3.185, 0.468, w - 0.22, 0.06, 0.03, accent)
  put(k, 'metal', f, uC, 4.055, 0.455, w - 0.18, 0.028, 0.035, '#c3cbd0')

  const textShift = s.logo ? 0.23 : 0
  const avail = w - (s.logo ? 1.16 : 0.58)
  const fs = Math.min(s.maxFont ?? 0.52, avail / Math.max(1, textUnits(s.name)))
  const mainY = s.sub ? 3.72 : 3.6
  addSign(out, f, s.name, uC + textShift, mainY, 0.5, fs, s.signFg)
  if (s.sub) {
    const sfs = Math.min(0.18, (w - (s.logo ? 1.16 : 0.5)) / Math.max(1, textUnits(s.sub)))
    addSign(out, f, s.sub, uC + textShift, 3.31, 0.5, sfs, s.subFg ?? accent, {
      maxWidth: w - (s.logo ? 1.2 : 0.55),
    })
  }
  if (s.logo) {
    addBadge(
      out,
      f,
      u0 + 0.52,
      3.59,
      0.47,
      0.27,
      s.logo.color,
      s.logo.ring ?? accent,
      s.logo.glyph,
      s.logo.glyphColor,
      s.logo.glyphSize,
    )
  }

  // Vertical projecting lightbox (print shop / campus network).
  if (s.vertical) {
    const vu = s.door === 'r' ? u0 + 0.44 : u0 + w - 0.44
    put(k, 'boxes', f, vu, 1.95, 0.53, 0.5, 1.95, 0.2, '#1c2126')
    put(k, 'lit', f, vu, 1.95, 0.645, 0.4, 1.82, 0.04, s.vertical.bg)
    put(k, 'metal', f, vu, 2.89, 0.53, 0.54, 0.04, 0.24, '#b8c0c4')
    addSign(out, f, s.vertical.text, vu, 1.95, 0.69, 0.2, s.vertical.fg, { lineHeight: 1.05 })
  }

  // Striped fabric awning above the shopfront (pastry shop).
  if (s.awning && !s.open) {
    put(k, 'boxes', f, uC, 2.99, 0.6, w - 0.3, 0.055, 0.78, s.awning[0])
    put(k, 'boxes', f, uC, 2.91, 0.98, w - 0.3, 0.14, 0.035, s.awning[1])
    for (let i = 0; i < 6; i++)
      put(k, 'boxes', f, u0 + 0.45 + i * 0.45, 2.91, 1.0, 0.2, 0.14, 0.012, s.awning[0])
  }

  // Planters and sidewalk A-frame board.
  if (s.planter === 'l' || s.planter === 'both')
    addPlanter(k, f, u0 + 0.46, 0.9, yBase, 1, seed % 2 ? '#4f7a3e' : '#587f42')
  if (s.planter === 'r' || s.planter === 'both')
    addPlanter(k, f, u0 + w - 0.5, 0.88, yBase, 0.92, '#496f39')
  if (s.board) addAFrame(k, f, u0 + w - 0.72, 1.52, yBase)
}

export function addCanopy(
  k: Kit,
  detail: Streetscape,
  f: Facade,
  u0: number,
  u1: number,
  opts: { led?: string; light?: string; roof?: string } = {},
) {
  const len = u1 - u0,
    c = (u0 + u1) / 2
  const led = opts.led ?? '#ffe2ae',
    light = opts.light ?? '#fff0cf',
    roof = opts.roof ?? '#767f86'
  // thin zinc roof deck tucked beneath the podium fascia
  put(k, 'boxes', f, c, 4.085, 1.25, len, 0.055, 2.0, roof)
  put(k, 'metal', f, c, 4.105, 2.275, len, 0.035, 0.075, '#b9c4ca')
  // outer structural wide-flange beam
  put(k, 'boxes', f, c, 4.015, 2.18, len, 0.17, 0.1, '#2f353a')
  // continuous edge neon and inner soffit wash strip
  put(k, 'lit', f, c, 4.02, 2.245, len - 0.42, 0.045, 0.028, led)
  put(k, 'lit', f, c, 3.92, 2.12, len - 0.5, 0.035, 0.06, led)
  put(k, 'lit', f, c, 4.02, 0.52, len - 0.36, 0.03, 0.05, led)
  // outrigger steel beams, gusset plates and diagonal tension rods
  const n = Math.max(2, Math.round(len / 1.78))
  for (let i = 0; i <= n; i++) {
    const u = u0 + (len * i) / n
    put(k, 'boxes', f, u, 3.995, 1.21, 0.078, 0.1, 1.94, '#343b41')
    put(k, 'metal', f, u, 4.61, 0.14, 0.1, 0.17, 0.07, '#6d747a')
    put(k, 'metal', f, u, 4.075, 1.76, 0.12, 0.06, 0.16, '#6d747a')
    detail.stem(facePoint(f, u, 4.6, 0.07), facePoint(f, u, 4.08, 1.72), 0.017, 0.014, '#8d969c', 6)
  }
  // two longitudinal purlins
  for (const out of [0.82, 1.58]) put(k, 'boxes', f, c, 3.94, out, len, 0.05, 0.05, '#3a4147')
  // recessed downlight panels with dark housings
  const nL = Math.max(2, Math.round(len / 2.35))
  for (let i = 0; i < nL; i++) {
    const u = u0 + (len * (i + 0.5)) / nL
    put(k, 'boxes', f, u, 4.03, 1.36, 0.54, 0.055, 0.22, '#353b40')
    put(k, 'lit', f, u, 3.998, 1.36, 0.42, 0.024, 0.13, light)
  }
  // slim aluminium downpipe at each wing end
  for (const u of [u0 + 0.04, u1 - 0.04]) {
    detail.stem(facePoint(f, u, 4.05, 2.08), facePoint(f, u, 0.16, 2.08), 0.04, 0.04, '#7c858b', 8)
    put(k, 'boxes', f, u, 3.99, 2.08, 0.1, 0.06, 0.1, '#40474c')
  }
}
