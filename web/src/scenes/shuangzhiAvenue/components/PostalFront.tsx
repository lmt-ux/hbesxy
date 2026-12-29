import { useEffect, useMemo } from 'react'
import { apron, eastDoor, escalator as e, kiosk, postSteps as p } from '../../../config/postLane'
import { CANTEEN_PALETTE } from '../../../config/canteenOuter'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { createCanteenTextures } from './CanteenTextures'

const metal = '#30363a',
  silver = '#adb2b2',
  seam = '#a99b84',
  cream = '#e8e5d5',
  green = '#145941'
const north: [number, number, number] = [0, Math.PI, 0]
const east: [number, number, number] = [0, Math.PI / 2, 0]

// Looking south, increasing X runs to the left. Windows share a single stone grid.
export function buildPostalFront(night: boolean) {
  const k = new Kit(),
    pipes = new Streetscape(k)
  const pane = night ? k.lit : k.glass
  function bay(x: number, y: number, w: number, h: number, divisions: number, z = -182, door = false) {
    k.boxes.push([x, y, z - 0.035, w, h, 0.096, metal])
    pane.push([
      x,
      y,
      z - 0.092,
      w - 0.115,
      h - 0.13,
      0.038,
      night ? '#f3cd91' : door ? '#334451' : y > 5 ? '#8aa5bc' : '#567588',
    ])
    for (let j = 1; j < divisions; j++)
      k.boxes.push([x + w * (j / divisions - 0.5), y, z - 0.124, 0.043, h, 0.04, metal])
    for (const f of door ? [0.75] : [0.43, 0.73])
      k.boxes.push([x, y + h * (f - 0.5), z - 0.124, w, 0.049, 0.044, metal])
    if (!night && y > 5) {
      // Alternating curtains behind the upper transom and a darker opening sash below.
      for (let j = 0; j < 9; j++)
        if ((x * 8) % 5 > 1 || j < 2 || j > 6)
          k.boxes.push([
            x + (j - 4) * 0.11,
            7.23,
            z - 0.114,
            0.108,
            1.42,
            0.006,
            j % 2 ? '#8a9faf' : '#9eb1ba',
          ])
    }
    if (!night && y < 4 && !door)
      k.boxes.push([x, y - h * 0.28, z - 0.114, w - 0.12, h * 0.396, 0.007, '#243441'])
    if (!door) k.boxes.push([x, y - h / 2, z - 0.101, w + 0.07, 0.08, 0.24, '#c9b99e'])
  }
  for (let j = 1; j < 64; j++) k.boxes.push([279 + j * 0.8125, 4.82, -182.003, 0.012, 8.48, 0.014, seam])
  for (let j = 1; j < 13; j++) k.boxes.push([305, j * 0.69 + 0.5, -182.004, 52, 0.013, 0.014, seam])
  for (let i = 0; i < 16; i++) {
    const x = 279 + (i + 0.5) * 3.25
    bay(x, 6.98, 1.16, 2.76, 2)
    if (i === 2 || i === 12 || i === 15) {
      for (let n = 0; n < 9; n++) k.boxes.push([x, 8.29 - n * 0.055, -182.145, 1.08, 0.04, 0.046, metal])
    } else if (i % 4 === 0) {
      k.boxes.push([x + 0.35, 6.24, -182.29, 0.55, 1.15, 0.045, metal, 0.62])
      k.glass.push([x + 0.35, 6.24, -182.29, 0.48, 1.06, 0.06, '#52677b', 0.62])
    }
    if (i >= 3 && i <= 5) {
      bay(x, 2.08, 2.68, 3.16, 4, -182, true)
      for (const s of [-1, 1]) k.boxes.push([x + s * 0.103, 1.53, -182.18, 0.024, 0.58, 0.04, silver])
      continue
    }
    bay(x, i === 0 ? 2.22 : 2.61, 2.68, i === 0 ? 3.79 : 3.01, 4)
    if (i === 2 || (i >= 6 && i < 10)) {
      const a = x + (i % 2 ? 1 : -1) * 1.02
      k.boxes.push([a, 3.68, -182.17, 0.52, 0.56, 0.08, '#d4cfc0'])
      pipes.stem([a, 3.68, -182.21], [a, 3.68, -182.24], 0.179, 0.179, '#292829', 16)
    }
  }
  for (const [x, y] of [
    [287, 2.54],
    [299.7, 1.04],
    [297.9, 5.23],
    [298.7, 5.23],
    [314.1, 0.79],
    [317.6, 0.79],
  ]) {
    k.boxes.push([x, y, -182.29, 0.77, 0.58, 0.49, '#d7d2c5'])
    pipes.stem([x + 0.09, y, -182.54], [x + 0.09, y, -182.58], 0.206, 0.206, '#394041', 18)
    for (let j = -3; j <= 3; j++)
      k.boxes.push([x + 0.09, y + j * 0.052, -182.587, 0.38, 0.012, 0.015, '#888a83'])
  }
  const top = apron + p.count * p.rise,
    end = p.start + p.count * p.tread
  for (let j = 0; j < p.count; j++)
    k.pave(
      [p.x, p.start + (j + 0.5) * p.tread, p.width, p.tread],
      '#827c70',
      apron + p.rise * (j + 1),
      0.14 + j * p.rise,
    )
  k.pave([p.x, (end - 182) / 2, p.width, -182 - end], '#aaa393', top, top)
  k.boxes.push([292, 4.17, -182.3, 13.33, 1.37, 0.24, cream])
  k.boxes.push([292, 4.95, -182.46, 13.82, 0.135, 1.05, '#746955'])
  for (const x of [296.875, 290.375]) {
    k.boxes.push([x, 3.129, -182.185, 2.14, 0.63, 0.099, green])
    k.boxes.push([x, 2.814, -182.2, 2.14, 0.048, 0.13, '#afc452'])
  }
  pipes.stem([296.25, 4.21, -182.43], [296.25, 4.21, -182.47], 0.407, 0.407, '#303947', 24)
  pipes.stem([296.25, 4.21, -182.48], [296.25, 4.21, -182.5], 0.339, 0.339, cream, 24)
  for (let i = 0; i < 4; i++)
    k.boxes.push([289.83 + i * 0.105, 4.52 - i * 0.17, -182.45, 0.67, 0.086, 0.042, green])
  k.boxes.push([289.98, 4.26, -182.46, 0.1, 0.12, 0.88, green, Math.PI / 2, 0.97])
  for (const x of [285.15, 299.06]) {
    k.boxes.push([x, 1.86, -182.18, 0.38, 0.75, 0.2, '#a42e27'])
    k.boxes.push([x, 1.86, -182.29, 0.32, 0.65, 0.035, cream])
    pipes.stem([x + 0.23, 0.29, -182.17], [x + 0.23, 3.84, -182.17], 0.036, 0.036, '#913633')
  }
  // Open take-away rack and a small enclosed dispatch counter.
  const [cx, cz, w, d] = kiosk,
    yellow = '#ffc51c'
  k.pave(kiosk, '#bbb6af', 0.207, 0.17)
  k.boxes.push([cx, 2.61, cz, w, 0.13, d, '#797974'])
  k.boxes.push([cx, 3.093, cz - d / 2, w, 0.97, 0.16, yellow])
  k.boxes.push([322.23, 1.39, cz, 3.23, 2.39, d - 0.2, '#e9a424'])
  k.boxes.push([322.35, 1.52, cz - d / 2, 2.56, 0.97, 0.045, '#ffe193'])
  k.boxes.push([328, 3.08, cz - d / 2 - 0.09, 2.19, 0.64, 0.035, '#fffef3'])
  for (const x of [324.04, 325.77, 327.5, 329.21]) {
    for (const z of [-185.21, -183.25]) k.boxes.push([x, 1.41, z, 0.057, 2.48, 0.057, metal])
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.32 + i * 0.438
    k.boxes.push([326.64, y, -183.91, 5.19, 0.061, 0.89, '#dea62b'])
    for (let j = 0; j < 9; j++)
      if ((j + 3 * i) % 4 !== 0) {
        const x = 324.4 + j * 0.55
        k.boxes.push([x, y + 0.18, -183.98, 0.394, 0.31, 0.46, j % 3 ? '#34343a' : '#e6ddc2'])
        k.boxes.push([x, y + 0.245, -184.216, 0.176, 0.053, 0.023, '#eece79'])
      }
  }
  for (const x of [324.55, 326.4, 328.4]) k.lit.push([x, 2.46, -184.91, 0.13, 0.18, 0.13, '#fff3d1'])
  pipes.stem([328.48, 4.63, -182.21], [328.48, 0.37, -182.21], 0.102, 0.102, cream)
  pipes.stem([328.48, 4.63, -182.21], [331.04, 4.63, -182.21], 0.102, 0.102, cream)
  // Re-entrant vestibule, ventilation holes, tie rods and point-fixed glass canopy.
  bay(332.92, 2.25, 3.49, 3.94, 4, -178, true)
  bay(332.89, 6.96, 1.12, 2.8, 2, -178)
  k.boxes.push([331.065, 2.25, -180, 0.14, 3.92, 3.68, metal])
  pane.push([331.146, 2.25, -180, 0.04, 3.74, 3.56, night ? '#f4d08a' : '#293943'])
  for (let j = 0; j < 4; j++) k.boxes.push([331.19, 2.25, -181.4 + 0.89 * j, 0.059, 3.94, 0.058, metal])
  for (let j = 0; j < 5; j++)
    for (let r = 0; r < 3; r++)
      k.boxes.push([331.02, 6.34 + r * 0.73, -181.6 + j * 0.74, 0.06, 0.29, 0.245, metal])
  for (let j = 0; j <= 5; j++) {
    const z = -182.03 + j * 0.8
    k.boxes.push([332.68, 4.64, z, 3.38, 0.164, 0.087, '#757c80'])
    for (const x of [331.46, 332.64, 333.97]) pipes.stem([x, 4.72, z], [x, 4.93, z], 0.046, 0.046, metal)
    if (j === 0 || j === 4) pipes.stem([334.12, 4.64, z], [331, 8.42, z], 0.052, 0.052, silver)
  }
  for (const x of [331.73, 332.48, 333.24, 333.99]) {
    k.boxes.push([x, 1.47, -178.19, 0.036, 0.59, 0.055, silver])
    k.boxes.push([x, 3.07, -178.18, 0.766, 0.052, 0.081, metal])
  }
  for (const z of [-181.28, -180.45, -179.62]) k.boxes.push([331.228, 1.41, z, 0.068, 0.62, 0.05, silver])
  // East facade: 9 rhythmic 2F tall windows (reference image) + East Main Entrance "食堂东门" (212715)
  for (let i = 0; i < 16; i++) {
    const z = -176.41 + i * 3.14
    if (z > -163.6 && z < -152.8) continue
    // Rightmost 3 windows above 徽派烤面筋/肉夹馍 glow cool-white at night (reference image)
    const bright2F = night && z >= -153 && z <= -142
    k.boxes.push([335.05, 7.25, z, 0.14, 3.15, 1.32, metal])
    ;(bright2F ? k.lit : pane).push([
      335.14,
      7.25,
      z,
      0.06,
      2.96,
      1.16,
      bright2F ? '#e8f1ee' : night ? '#828a90' : '#4f6e84',
    ])
    k.boxes.push([335.18, 7.95, z, 0.04, 0.05, 1.24, metal])
    if (z < -166) {
      k.boxes.push([335.05, 2.28, z, 0.14, 3.67, 2.64, metal])
      pane.push([335.14, 2.28, z, 0.055, 3.51, 2.53, night ? '#cfb681' : '#354450'])
      for (const a of [-0.67, 0, 0.67]) k.boxes.push([335.19, 2.28, z + a, 0.05, 3.66, 0.05, metal])
    }
  }
  // Contiguous 8-unit twin-fan vertical AC condenser rack seated cleanly above the 3 east cream-canopy stalls (reference image)
  for (const [z, count] of [
    [-176.6, 5],
    [-152.2, 8],
  ]) {
    const pitch = 1.48
    k.boxes.push([335.52, 4.16, z + ((count - 1) * pitch) / 2, 1.05, 0.12, count * pitch + 0.2, silver])
    for (let i = 0; i < count; i++) {
      const a = z + i * pitch
      k.boxes.push([335.56, 4.92, a, 0.56, 1.42, 0.96, '#d4d3c8'])
      for (const y of [4.62, 5.24]) pipes.stem([335.85, y, a], [335.88, y, a], 0.25, 0.25, '#464d4e', 16)
      k.boxes.push([335.56, 5.48, a - 0.34, 0.58, 0.12, 0.18, '#3d8aa6'])
    }
  }
  // 食堂东门 (reference image): 8 tall stone piers framing 7 full-height 2-story glazed entrance bays
  const eastDoorZ0 = eastDoor.start
  const eastDoorBay = eastDoor.bay
  for (let j = 0; j < 7; j++) {
    const z = eastDoorZ0 + (j + 0.5) * eastDoorBay
    k.boxes.push([335.09, 4.92, z, 0.18, 9.15, eastDoorBay - 0.08, metal])
    // Bright cool-white interior dining hall glow through 1F doors & 2F tall glazed bays
    pane.push([335.22, 2.42, z, 0.09, 4.2, eastDoorBay - 0.18, night ? '#eef5fb' : '#3a5468'])
    pane.push([335.22, 7.1, z, 0.09, 4.45, eastDoorBay - 0.18, night ? '#dfe9ec' : '#4a697f'])
    k.boxes.push([335.29, 4.92, z, 0.12, 9.2, 0.055, metal])
    for (const y of [2.52, 4.48, 7.82]) k.boxes.push([335.29, y, z, 0.12, 0.085, eastDoorBay, metal])
    // Vertical stainless double-door pull handles on 1F glazed doors
    for (const ds of [-0.08, 0.08]) k.boxes.push([335.34, 1.38, z + ds, 0.04, 0.72, 0.032, silver])
  }
  for (let j = 0; j <= 7; j++) {
    const pz = eastDoorZ0 + j * eastDoorBay
    k.boxes.push([335.42, 4.92, pz, 0.86, 9.45, 0.34, CANTEEN_PALETTE.stoneWall])
  }
  // Sleek cantilevered point-fixed glass rain canopy across all 7 bays of 食堂东门 (y = 4.52 m, reference image)
  k.slab([336.35, eastDoorZ0 + 3.5 * eastDoorBay, 2.25, 7 * eastDoorBay + 0.6], '#525f68', 4.52, 0.1)
  for (let j = 0; j <= 7; j++) {
    const pz = eastDoorZ0 + j * eastDoorBay
    k.boxes.push([336.35, 4.45, pz, 2.2, 0.09, 0.07, silver])
    if (j % 2 === 0) pipes.stem([337.35, 4.54, pz], [335.42, 5.75, pz], 0.028, 0.028, silver)
  }
  // 2 clean wide dark-grey granite entrance steps across 食堂东门
  for (let j = 0; j < 2; j++)
    k.pave(
      [eastDoor.x - j * 0.24, eastDoorZ0 + 3.5 * eastDoorBay, eastDoor.width - j * 0.48, 7 * eastDoorBay + 0.4],
      j ? '#8c9094' : '#787c80',
      apron + 0.12 + j * 0.13,
      0.14,
    )
  // Escalator 2F stone-clad portal tower & landing ("阳光餐厅 元气饭堂", reference image right)
  const runEnd = e.foot + e.run,
    upper = apron + e.rise,
    center = e.foot + e.run / 2
  const length = Math.hypot(e.run, e.rise),
    tilt = -Math.atan2(e.rise, e.run)
  k.slab([e.x, runEnd + 1.25, 3.85, 2.65], '#b8b6ad', upper, 0.48)
  // Massive beige stone portal piers framing open walk-through archway under 2F landing
  for (const x of [335.56, 338.95]) {
    k.boxes.push([x, upper / 2, runEnd + 2.25, 0.52, upper, 0.56, CANTEEN_PALETTE.stoneWall])
    k.boxes.push([x, upper / 2, runEnd + 0.25, 0.52, upper, 0.56, CANTEEN_PALETTE.stoneWall])
  }
  k.boxes.push([e.x, upper - 0.45, runEnd + 2.25, 3.85, 0.72, 0.54, CANTEEN_PALETTE.stoneWall])
  // Recessed 2F doorway with warm interior wood-louver ceiling glow (reference image)
  k.boxes.push([335.22, upper + 1.68, runEnd + 1.15, 0.42, 3.25, 3.15, metal])
  ;(night ? k.lit : k.glass).push([335.34, upper + 1.62, runEnd + 1.15, 0.12, 2.95, 2.85, night ? '#ffd98a' : '#4a6070'])
  for (let s = -4; s <= 4; s++) {
    k.boxes.push([335.42, upper + 2.65, runEnd + 1.15 + s * 0.28, 0.16, 0.72, 0.08, '#4a3524'])
  }
  // Dark metallic lightbox housing for "阳光餐厅 元气饭堂" (CanvasTexture applied in JSX)
  k.boxes.push([335.72, upper + 3.45, runEnd + 0.85, 0.46, 1.56, 4.25, '#3b2412'])
  // Stainless steel & glass balcony guardrail on 2F escalator landing
  for (let j = 0; j <= 14; j++)
    k.boxes.push([339.06, upper + 0.52, runEnd + 0.17 * j, 0.04, 1.04, 0.04, silver])
  k.boxes.push([339.06, upper + 1.06, runEnd + 1.24, 0.06, 0.06, 2.6, silver])
  k.solid([339.04,runEnd+1.24,.06,2.6],upper+.06,1.05)
  k.solid([338.8,e.foot+2.08,.06,3.36],apron,.96)
  // Ground-level stainless steel safety guardrail beneath escalator slope (reference image far right)
  for (let i = 0; i <= 8; i++) {
    const gz = e.foot + 0.4 + i * 0.42
    pipes.stem([338.8, apron, gz], [338.8, apron + 0.92, gz], 0.022, 0.022, silver)
  }
  pipes.stem([338.8, apron + 0.92, e.foot + 0.4], [338.8, apron + 0.92, e.foot + 3.76], 0.026, 0.026, silver)
  pipes.stem([338.8, apron + 0.48, e.foot + 0.4], [338.8, apron + 0.48, e.foot + 3.76], 0.02, 0.02, silver)
  for (const side of [-1, 1]) {
    const x = e.x + (side * e.width) / 4
    k.boxes.push([x, apron + e.rise / 2 - 0.43, center, 1.55, 0.66, length, '#4c5156', 0, tilt])
    for (let j = 0; j < e.count; j++) {
      const z = e.foot + (e.run * (j + 0.5)) / e.count,
        y = apron + (e.rise * (j + 1)) / e.count
      k.slab([x, z, 1.23, e.run / e.count], '#383936', y, 0.31)
      k.slab([x, z - 0.135, 1.23, 0.022], '#c1ad67', y + 0.006, 0.02)
    }
  }
  for (const dx of [-1.5, 0, 1.5]) {
    const x = e.x + dx
    // Thin rake-following rail collision at each tread, leaving both runs open.
    const segments=Math.ceil(e.rise/.16)
    for(let j=0;j<segments;j++)k.solid([x,e.foot+e.run*(j+.5)/segments,.13,e.run/segments],apron+e.rise*j/segments,.99+e.rise/segments)
    k.boxes.push([x, apron + e.rise / 2 - 0.19, center, 0.235, 0.74, length, '#62686e', 0, tilt])
    k.boxes.push([x, apron + e.rise / 2 + 1.03, center, 0.129, 0.097, length, '#24272b', 0, tilt])
    for (const z of [e.foot, runEnd]) {
      const y = z === e.foot ? apron : upper
      pipes.stem([x, y, z], [x, y + 1.02, z], 0.065, 0.065, silver)
    }
  }
  // West ground storefronts & umbrellas on the protruding 2-story West Wing are now owned cleanly
  // by CanteenCompound.tsx (matching reference image) to prevent z-overlap at x=275..279.
  // Cladding and glazing behind the pick-up desk, photographed from the north.
  for (let j = 0; j < 2; j++) {
    const x = 329.44
    k.boxes.push([x, 1.54, -184.58 + j * 1.25, 0.041, 1.54, 0.97, '#fff1c2'])
    for (let i = 0; i < 4; i++)
      k.boxes.push([
        x + 0.025,
        2.12 - i * 0.224,
        -184.58 + j * 1.25,
        0.026,
        0.113,
        i % 2 ? 0.79 : 0.58,
        i % 2 ? '#bb632c' : '#b53825',
      ])
  }
  for (let j = 0; j < 6; j++) k.boxes.push([287.14, 0.97 + j * 0.38, -182.176, 2.43, 0.029, 0.052, '#c9c4b9'])
  for (const x of [296.875, 290.375]) {
    for (const s of [-1, 1]) {
      k.boxes.push([x + s * 1.06, 1.67, -182.446, 0.623, 2.21, 0.051, metal, s * 0.95])
      k.glass.push([x + s * 1.06, 1.67, -182.446, 0.537, 2.1, 0.064, '#4c6167', s * 0.95])
    }
    k.boxes.push([x, 1.63, -182.159, 1.57, 2.25, 0.033, night ? '#977952' : '#151f23'])
  }
  // East facade stone seams (aligned to wall2TopY = 9.85 m) + unified 5-shop east arcade (reference image)
  for (let j = 0; j < 15; j++) k.boxes.push([335.013, 5.15, -176.61 + j * 3.37, 0.029, 9.3, 0.016, seam])
  for (let j = 1; j <= 13; j++) k.boxes.push([335.01, 0.5 + j * 0.72, -152, 0.027, 0.014, 51.95, seam])
  // Unified cream-canopy 3-stall arcade: 徽派烤面筋 (-151.0), 超大里脊肉夹馍 (-146.2), 广东肠粉·手工包子 (-141.4)
  k.boxes.push([335.42, 3.92, -146.2, 1.12, 0.2, 14.7, '#d6cfb8'])
  k.boxes.push([335.48, 3.24, -146.2, 0.92, 1.28, 14.5, '#e5dcc4'])
  for (const [sz, openLit] of [
    [-151.0, true],
    [-146.2, false],
    [-141.4, false],
  ] as const) {
    k.boxes.push([335.34, 1.38, sz, 0.42, 2.48, 4.55, openLit ? '#4a351e' : '#7a7870'])
    if (openLit) {
      ;(night ? k.lit : k.glass).push([335.56, 1.62, sz, 0.1, 1.82, 4.05, night ? '#ffdf88' : '#5e4b30'])
      // Striped mini-awning & vertical glowing menu lightbox on right flank of 徽派烤面筋 (reference image)
      k.boxes.push([335.86, 2.52, sz, 0.72, 0.12, 4.4, '#e6b834', 0, 0.24])
      ;(night ? k.lit : k.boxes).push([335.68, 1.48, sz - 2.38, 0.16, 1.42, 0.65, night ? '#fff0a8' : '#efe3be'])
    } else {
      k.boxes.push([335.56, 1.42, sz, 0.08, 2.15, 4.1, '#a9a79f'])
      k.boxes.push([335.61, 1.15, sz, 0.06, 0.92, 3.4, '#e2dfd4'])
    }
    k.solid([337.21,sz,.91,1.9],.12,.74)
    for(const a of [-.62,.62])k.solid([337.21+a,sz,.31,1.93],.12,.48)
    // Square patio umbrella + wooden picnic table-bench set (matching postObstacles at x = 337.21)
    k.boxes.push([337.21, 0.49, sz, 0.19, 0.74, 0.19, metal])
    k.boxes.push([337.21, 1.5, sz, 0.08, 2.3, 0.08, '#5a584f'])
    for (const a of [-0.62, 0.62]) {
      k.boxes.push([337.21 + a, 0.558, sz, 0.31, 0.073, 1.93, '#765131'])
      for (const b of [-0.67, 0.67]) k.boxes.push([337.21 + a, 0.336, sz + b, 0.085, 0.46, 0.096, metal])
    }
    for (let j = 0; j < 7; j++)
      k.boxes.push([337.21, 0.811, sz + (j - 3) * 0.24, 0.91, 0.074, 0.226, '#926944'])
  }
  // South continuation stalls: 武汉正宗热干面 (-135.2) + 老高包子铺 (-129.0) (reference image left)
  k.boxes.push([335.34, 1.45, -135.2, 0.44, 2.65, 6.8, '#282522'])
  ;(night ? k.lit : k.glass).push([335.56, 1.55, -136.4, 0.09, 2.42, 2.45, night ? '#eef5fa' : '#3a4e5c'])
  k.boxes.push([335.34, 3.45, -135.2, 0.44, 1.18, 6.78, '#e0a936'])
  k.boxes.push([335.62, 0.69, -133.4, 0.58, 1.05, 3.12, '#e7d9ab'])
  k.boxes.push([335.68, 1.25, -133.4, 0.74, 0.1, 3.18, '#b5b7b1'])
  k.boxes.push([336.01, 2.71, -135.2, 1.28, 0.095, 6.7, '#8e2931', 0, 0, -0.29])
  k.boxes.push([336.62, 2.47, -135.2, 0.05, 0.14, 6.7, '#82252f'])
  k.boxes.push([335.27, 1.54, -128.68, 0.54, 2.76, 6.16, '#382922'])
  k.boxes.push([335.31, 3.55, -128.68, 0.5, 1.26, 6.16, '#a55223'])
  k.boxes.push([335.41, 4.23, -128.68, 0.87, 0.09, 6.16, '#504943'])
  k.boxes.push([335.75, 0.71, -128.68, 0.56, 1.12, 5.76, '#ddb778'])
  k.boxes.push([335.79, 1.31, -128.68, 0.68, 0.09, 5.86, '#c4bea9'])
  for (const z of [-131.55, -129.55, -127.5, -125.76])
    k.boxes.push([335.62, 1.94, z, 0.1, 1.98, 0.095, '#975f39'])
  for (const z of [-130.84, -130.29, -129.74])
    for (let j = 0; j < 4; j++)
      k.cylinders.push([335.79, 1.43 + 0.16 * j, z, 0.46, 0.147, 0.46, '#ce9e6b'])
  // Extra 2 patio umbrellas & tables outside 武汉正宗热干面 & 徽派烤面筋 north flank (reference image)
  for (const uz of [-153.6, -136.6]) {
    k.solid([337.21, uz, 0.86, 1.5], 0.12, 0.8)
    k.boxes.push([337.21, 0.49, uz, 0.18, 0.74, 0.18, metal])
    k.boxes.push([337.21, 1.5, uz, 0.08, 2.3, 0.08, '#5a584f'])
    k.boxes.push([337.21, 0.78, uz, 0.86, 0.07, 1.5, '#8e6642'])
  }
  return { k, geometry: pipes.geometry(), center, tilt, length }
}

export function PostalFront({ night }: { night: boolean }) {
  const { k, geometry, center, tilt, length } = useMemo(() => buildPostalFront(night), [night])
  const tex = useMemo(createCanteenTextures, [])
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex])
  const upper = apron + e.rise
  const runEnd = e.foot + e.run
  return (
    <group name="食堂北侧主题邮局与东门">
      <SiteKit kit={k} />
      {[-153.6, -151, -146.2, -141.4, -136.6].map((z) => (
        <mesh key={z} position={[337.21, 2.61, z]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[z === -136.6 || z === -153.6 ? 1.6 : 1.78, 0.47, 4]} />
          <meshStandardMaterial color="#f1e8d0" roughness={0.88} />
        </mesh>
      ))}
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <mesh position={[332.74, 4.83, -180.03]}>
        <boxGeometry args={[3.61, 0.058, 4.38]} />
        <meshStandardMaterial color="#acccbd" transparent opacity={0.44} depthWrite={false} />
      </mesh>
      {/* Sleek glass pane on 食堂东门 cantilevered rain canopy */}
      <mesh position={[336.35, 4.58, -157.97]}>
        <boxGeometry args={[2.18, 0.05, 10.1]} />
        <meshStandardMaterial color="#9ebcc7" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      {/* 2F Balcony glass balustrade on 阳光餐厅 landing */}
      <mesh position={[339.04, upper + 0.56, runEnd + 1.24]}>
        <boxGeometry args={[0.05, 0.96, 2.5]} />
        <meshStandardMaterial color="#9cb8c2" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      {[-1.5, 0, 1.5].map((dx) => (
        <mesh key={dx} position={[e.x + dx, apron + e.rise / 2 + 0.55, center]} rotation={[tilt, 0, 0]}>
          <boxGeometry args={[0.084, 0.95, length]} />
          <meshStandardMaterial color="#90acad" transparent opacity={0.53} depthWrite={false} />
        </mesh>
      ))}
      {/* High-res glowing lightbox sign "阳光餐厅 元气饭堂" (reference image) */}
      <mesh position={[335.98, upper + 3.45, runEnd + 0.85]} rotation={east}>
        <planeGeometry args={[4.15, 1.44]} />
        <meshStandardMaterial
          map={tex.yangGuangSign}
          emissive={night ? '#ffbb5c' : '#000000'}
          emissiveMap={tex.yangGuangSign}
          emissiveIntensity={night ? 1.15 : 0}
          roughness={0.35}
        />
      </mesh>
      {/* High-res East Storefront Signs matching reference image exact order */}
      <mesh position={[335.96, 3.24, -151.0]} rotation={east}>
        <planeGeometry args={[4.55, 1.22]} />
        <meshStandardMaterial
          map={tex.huiPaiSign}
          emissive={night ? '#ffe58f' : '#000000'}
          emissiveMap={tex.huiPaiSign}
          emissiveIntensity={night ? 0.95 : 0}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[335.96, 3.24, -146.2]} rotation={east}>
        <planeGeometry args={[4.55, 1.22]} />
        <meshStandardMaterial map={tex.rouJiaMoSign} roughness={0.52} />
      </mesh>
      <mesh position={[335.96, 3.24, -141.4]} rotation={east}>
        <planeGeometry args={[4.55, 1.22]} />
        <meshStandardMaterial map={tex.changFenSign} roughness={0.52} />
      </mesh>
      <mesh position={[335.58, 3.45, -135.2]} rotation={east}>
        <planeGeometry args={[6.7, 1.16]} />
        <meshStandardMaterial
          map={tex.reGanMianSign}
          emissive="white"
          emissiveMap={tex.reGanMianSign}
          emissiveIntensity={0.38}
          roughness={0.48}
        />
      </mesh>
      <mesh position={[335.58, 3.55, -128.68]} rotation={east}>
        <planeGeometry args={[6.11, 1.24]} />
        <meshStandardMaterial map={tex.laoGaoSign} emissiveMap={tex.laoGaoSign} emissive="white" emissiveIntensity={0.42} roughness={0.54} />
      </mesh>
      {/* Subtle 食堂东门 transom characters */}
      <CampusSign position={[335.42, 3.92, -157.97]} rotation={east} fontSize={0.34} color="#e5e8eb">
        食    堂    东    门
      </CampusSign>
      <CampusSign position={[296.25, 4.2, -182.525]} rotation={north} fontSize={0.4} color="#293442">
        恩
      </CampusSign>
      <CampusSign position={[294.67, 4.35, -182.45]} rotation={north} fontSize={0.383} color="#363436">
        湖北恩施学院
      </CampusSign>
      <CampusSign position={[294.67, 3.997, -182.45]} rotation={north} fontSize={0.154} color="#363436">
        HUBEI ENSHI COLLEGE
      </CampusSign>
      <CampusSign position={[292.16, 4.18, -182.45]} rotation={north} fontSize={0.52} color="#2e3031">
        主题邮局
      </CampusSign>
      <CampusSign position={[288.13, 4.38, -182.45]} rotation={north} fontSize={0.494} color="#243738">
        中国邮政
      </CampusSign>
      <CampusSign position={[288.13, 3.982, -182.45]} rotation={north} fontSize={0.276} color="#243738">
        CHINA POST
      </CampusSign>
      <CampusSign position={[296.875, 3.125, -182.254]} rotation={north} fontSize={0.39} color="#ffffff">
        入 口
      </CampusSign>
      <CampusSign position={[290.375, 3.125, -182.254]} rotation={north} fontSize={0.286} color="#ffffff">
        夜间取件入口
      </CampusSign>
      <CampusSign position={[324.08, 3.08, -185.46]} rotation={north} fontSize={0.694} color="#30282c">
        美团外卖服务中心
      </CampusSign>
      <CampusSign position={[328, 3.08, -185.48]} rotation={north} fontSize={0.296} color="#292428">
        美团校园送
      </CampusSign>
      <CampusSign position={[322.35, 1.79, -185.39]} rotation={north} fontSize={0.206} color="#373739">
        健康证公示栏
      </CampusSign>
      <CampusSign position={[329.49, 1.27, -184.57]} rotation={east} fontSize={0.141} color="#81422c">
        美团校园送
      </CampusSign>
    </group>
  )
}
