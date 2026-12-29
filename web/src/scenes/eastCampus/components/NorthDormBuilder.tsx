import { dormFourRise } from '../../../config/northCurve'
import { metresPerUnit as M } from '../../../config/planScale'
import { dormOneStair, footway, residenceGrade } from '../../../config/residenceGrade'
import { sceneDorms, type Footprint } from '../../../config/sitePlan'
import { CampusSign } from '../../../engine/components/CampusSign'
import type { Kit } from '../../../engine/components/SiteKit'

// The two blocks over the 双创 street reach west to sit directly behind the shopfronts;
// the mapped footprints stop short, which would leave an oversized roof terrace in front.
const STREET_EXT: Partial<Record<number, number>> = { 1: 7.45, 2: 7.45 }
export function dormFootprint(id: (typeof NORTH_DORM_IDS)[number]): Footprint {
  const [x, z, w, d] = sceneDorms[id]
  const ext = STREET_EXT[id] ?? 0
  return [x - ext / 2, z, w + ext, d]
}

export const NORTH_DORM_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14] as const

export interface NorthDormMeta {
  title?: string
  /** Courtyard entrance face: -1 = north face, +1 = south face */
  entranceSide: -1 | 1
  /** Protruding 2F–5F stairwell balconies on the west gable wall */
  westBalconies: boolean
}

export const NORTH_DORM_META: Record<(typeof NORTH_DORM_IDS)[number], NorthDormMeta> = {
  1: { title: '梦想楼', entranceSide: -1, westBalconies: true },
  2: { title: '勤学楼', entranceSide: 1, westBalconies: true },
  3: { entranceSide: 1, westBalconies: true },
  4: { entranceSide: -1, westBalconies: true },
  5: { title: '乐观楼', entranceSide: 1, westBalconies: true },
  6: { entranceSide: 1, westBalconies: true },
  7: { entranceSide: 1, westBalconies: false },
  8: { title: '感恩楼', entranceSide: -1, westBalconies: true },
  9: { title: '责任楼', entranceSide: 1, westBalconies: true },
  10: { title: '奉献楼', entranceSide: 1, westBalconies: true },
  11: { entranceSide: 1, westBalconies: false },
  14: { entranceSide: 1, westBalconies: true },
}

const WHITE_WALL = '#efefea'
const BLUE_GREY = '#7b8a97'
const BLUE_GREY_DARK = '#657380'
const BLUE_GREY_LIGHT = '#8b99a5'
const KHAKI = '#b8a47c'
const LOUVER_BACK = '#463d34'
const LOUVER_SLAT = '#6a5e51'
const MULLION = '#ecece7'
const DOOR_FRAME = '#2c353d'
const SLAB_RAIL = '#b9bec2'
const CAGE_STEEL = '#767d84'

/**
 * Photo-faithful 6-storey student dormitory generator for North Campus blocks 1–11 & 14.
 * Matches reference image / 144318 / 144422 / 144432 / 144446 / 144744 / 144747 / 144751 / 144758:
 * - Solid blue-grey 1F base band + belt ledge
 * - Crisp off-white vertical pilasters + warm khaki window spandrels (2F–5F)
 * - Continuous vertical dark-brown louvered shafts between paired window bays
 * - Full blue-grey 6F attic band with closely spaced 3-pane windows & eaves cornice
 * - Central protruding blue-grey stairwell tower with 4 vertical slit windows & 1F entrance portico
 * - Protruding 2F–5F west gable stairwell balconies (with 1栋 2F security grille enclosure)
 */
export function addNorthDorm(kit: Kit, id: (typeof NORTH_DORM_IDS)[number], night: boolean) {
  const [x, z, w, d] = dormFootprint(id)
  const meta = NORTH_DORM_META[id]
  const base = residenceGrade(x, z)
  const before = kit.boxes.length
  const beforeGlass = kit.glass.length

  const rise = id === 4 ? dormFourRise : 0
  const floors = 6
  const floorH = 3.25
  const totalH = floors * floorH // 19.5 m
  const band6Y = 5 * floorH + 0.1 // 16.35 m
  const glassColor = night ? '#ffd38c' : '#334d61'

  const upperWall = id === 14 ? '#e4d5ac' : WHITE_WALL
  // The 47–95 s and 239–278 s walking-video faces have smooth pale
  // blue-grey lower cladding, narrow joints, white sills and fine metal
  // ventilation louvers. Treat only the faces confirmed in those frames.
  // No massing, building datum or non-video building facade changes.
  const photographedFace = (side: -1 | 1) =>
    (side === 1 && ([3, 6, 7, 11, 14] as number[]).includes(id)) ||
    (side === -1 && ([2, 5] as number[]).includes(id))
  const panelTones = ['#9caab3','#9aa8b1','#a0adb5','#99a7b0','#a1aeb7']
  const photoBelt = '#a8b2b9'
  // Core massing
  kit.boxes.push([x, 0.28, z, w + 0.36, 0.56, d + 0.36, BLUE_GREY_DARK])
  // 1F blue-grey perimeter base
  kit.boxes.push([x, (3.44+rise)/2, z, w + 0.08, 3.44+rise, d + 0.08, BLUE_GREY])
  const upperStart = kit.boxes.length
  // Projecting horizontal belt ledge between 1F and 2F
  kit.boxes.push([x, 3.38, z, w + 0.52, 0.26, d + 0.52, BLUE_GREY_LIGHT])
  // 2F–5F white structural shell
  kit.boxes.push([x, 3.4 + (band6Y - 3.4) / 2, z, w, band6Y - 3.4, d, upperWall])
  // Bold projecting blue-grey cornice belt below 6F
  kit.boxes.push([x, band6Y + 0.12, z, w + 0.62, 0.34, d + 0.62, BLUE_GREY_LIGHT])
  // 6F blue-grey top band
  kit.boxes.push([x, band6Y + 1.65, z, w + 0.1, 3.2, d + 0.1, BLUE_GREY])
  // Projecting eaves fascia seat for hipped slate-blue PitchedRoof (seats roof at base + 20.15)
  kit.boxes.push([x, 19.62, z, w + 0.9, 0.34, d + 0.9, BLUE_GREY_LIGHT])
  kit.boxes.push([x, 19.95, z, w + 1.75, 0.42, d + 1.75, '#465668'])

  const addWindow = (
    cx: number,
    cy: number,
    cz: number,
    winW: number,
    winH: number,
    normal: 'z' | 'x',
    dir: -1 | 1,
    panes: 2 | 3 = 3,
  ) => {
    const alongZ = normal === 'x'
    const frameDepth = 0.11
    const paneDepth = 0.09
    const mullionDepth = 0.06
    const pushBox = (u: number, dy: number, off: number, bw: number, bh: number, bd: number, c: string) => {
      if (alongZ) kit.boxes.push([cx + dir * off, cy + dy, cz + u, bd, bh, bw, c])
      else kit.boxes.push([cx + u, cy + dy, cz + dir * off, bw, bh, bd, c])
    }
    const pushGlass = (off: number, bw: number, bh: number) => {
      if (alongZ) kit.glass.push([cx + dir * off, cy, cz, paneDepth, bh, bw, glassColor])
      else kit.glass.push([cx, cy, cz + dir * off, bw, bh, paneDepth, glassColor])
    }
    // White outer surround frame
    pushBox(0, winH / 2 - 0.04, 0.09, winW, 0.09, frameDepth, MULLION)
    pushBox(0, -winH / 2 + 0.04, 0.09, winW, 0.09, frameDepth, MULLION)
    pushBox(-winW / 2 + 0.045, 0, 0.09, 0.09, winH, frameDepth, MULLION)
    pushBox(winW / 2 - 0.045, 0, 0.09, 0.09, winH, frameDepth, MULLION)
    // Dark reflective glass
    pushGlass(0.06, winW - 0.12, winH - 0.12)
    // Inner mullions & upper transom bar
    pushBox(0, winH * 0.22, 0.125, winW - 0.12, 0.055, mullionDepth, MULLION)
    if (panes === 3) {
      pushBox(-winW * 0.19, 0, 0.125, 0.055, winH - 0.12, mullionDepth, MULLION)
      pushBox(winW * 0.19, 0, 0.125, 0.055, winH - 0.12, mullionDepth, MULLION)
    } else {
      pushBox(0, 0, 0.125, 0.055, winH - 0.12, mullionDepth, MULLION)
    }
  }

  const addLouverShaft = (
    cx: number,
    cyBottom: number,
    height: number,
    cz: number,
    lw: number,
    normal: 'z' | 'x',
    dir: -1 | 1,
    slats = 26,
  ) => {
    const alongZ = normal === 'x'
    const midY = cyBottom + height / 2
    const photo = normal === 'z' && photographedFace(dir)
    const width = photo ? lw * .88 : lw
    const back = photo ? '#575c5b' : LOUVER_BACK
    const slat = photo ? '#80847f' : LOUVER_SLAT
    const count = photo ? Math.max(slats, Math.ceil(height / .15)) : slats
    if (alongZ) kit.boxes.push([cx + dir * 0.07, midY, cz, 0.14, height, width, back])
    else kit.boxes.push([cx, midY, cz + dir * 0.07, width, height, 0.14, back])
    for (let s = 0; s < count; s++) {
      const sy = cyBottom + ((s + 0.5) * height) / count
      if (alongZ) kit.boxes.push([cx + dir * 0.145, sy, cz, 0.06, 0.065, width - 0.06, slat])
      else kit.boxes.push([cx, sy, cz + dir * 0.145, width - 0.06, photo ? .036 : .065, 0.06, slat])
    }
    if (photo) {
      // Slim light metal perimeter frame; many smaller slats rather than a
      // single deep black strip. No protrusions into the footpath.
      for (const s of [-1,1])
        kit.boxes.push([cx+s*(width/2+.02),midY,cz+dir*.145,.042,height,.048,'#a5a8a6'])
      for (const sy of [cyBottom+.025,cyBottom+height-.025])
        kit.boxes.push([cx,sy,cz+dir*.145,width+.07,.05,.048,'#a5a8a6'])
    }
  }

  let streetStart = -1, streetEnd = -1
  let streetGlass = -1, streetGlassEnd = -1
  // Long North & South facades
  const bayW = 4.25
  const bays = Math.floor((w - 2.6) / bayW)
  const startX = x - ((bays - 1) * bayW) / 2

  for (const side of [-1, 1] as const) {
    const isEntranceFace = side === meta.entranceSide
    const wz = z + side * (d / 2)
    const photoFace = photographedFace(side)
    if (photoFace) {
      // Thin cladding overlays the existing core only on the observed face,
      // behind the existing window frames. Seams reveal the darker substrate.
      const nx=Math.ceil(w/1.55), panelW=w/nx
      for(let i=0;i<nx;i++)for(let j=0;j<3;j++){
        const lo=.54+j*.905,hi=Math.min(3.255,lo+.905)
        kit.boxes.push([x-w/2+(i+.5)*panelW,(lo+hi)/2,wz+side*.065,
          panelW-.013,hi-lo-.011,.035,panelTones[(i*7+j*3)%panelTones.length]])
      }
      kit.boxes.push([x,.36,wz+side*.19,w,.24,.042,'#9da7ad'])
      kit.boxes.push([x,3.381,wz+side*.273,w,.21,.025,photoBelt])
      // Upper roof band keeps its original structure, with a lighter fascia.
      kit.boxes.push([x,band6Y+1.65,wz+side*.061,w,3.12,.028,'#95a3af'])
    }

    if ((id === 4 || id === 1) && side === 1) {
      streetStart = kit.boxes.length
      streetGlass = kit.glass.length
      // Street side: paired windows with a narrow full-height louver between
      // each pair. The higher ground outside requires raised ground-floor sills.
      const pairs = id === 1 ? 12 : 10
      const pitch = (w - 1.6) / pairs
      // Use local coordinates below the shifted belt. Glass, jambs, sill
      // and wall panels meet edge to edge instead of crossing at the corners.
      const plinth = .33
      const frame = (u:number,y:number,width:number,h:number,front:number,depth:number,color:string) =>
        kit.boxes.push([u,y,wz+front-depth/2,width,h,depth,color])
      frame(x,1.79,w,2.92,.093,.053,'#a7b5c1')
      frame(x,.37,w,.08,.19,.097,'#d5d6cf')
      function streetWindow(u:number){
        frame(u,.78,1.82,.74,.145,.052,'#d9c7a9')
        frame(u,1.195,1.95,.09,.265,.172,'#deddd4')
        // Bottom rail, transom and lintel between the jambs.
        for(const s of [-1,1]){
          frame(u+s*.866,2.165,.068,1.85,.235,.142,MULLION)
          frame(u+s*.29,2.165,.046,1.85,.229,.136,MULLION)
        }
        for(const [offset,width] of [[-.5725,.519],[0,.534],[.5725,.519]]){
          for(const y of [1.27,2.58,3.06]) frame(u+offset,y,width,.06,.23,.137,MULLION)
          for(const [y,h] of [[1.925,1.25],[2.82,.42]]){
            const pane:[number,number,number,number,number,number,string]=
              [u+offset,y,wz+.119,width,h,.052,night?glassColor:'#405964']
            if(night)kit.glass.push(pane)
            else kit.boxes.push(pane)
          }
        }
      }
      for (let i=0; i<pairs; i++) {
        const cx=x+(i-(pairs-1)/2)*pitch
        addLouverShaft(cx, plinth, 3.25-plinth, wz+.093, .61, 'z', 1, 29)
        addLouverShaft(cx, 3.52, band6Y-3.58, wz+.03, .61, 'z', 1, 95)
        for(const s of [-1,1]) {
          const u=cx+s*(id === 1 ? pitch/4 : 1.42)
          streetWindow(u)
          for(let f=1;f<5;f++) {
            const y=f*floorH+1.76
            kit.boxes.push([u,y,wz+.032,1.98,3.18,.11,'#d8c9ab'])
            kit.boxes.push([u,y+.99,wz+.071,1.98,.44,.095,'#adb8be'])
            addWindow(u,y-.06,wz+.12,1.76,1.74,'z',1)
          }
          addWindow(u,band6Y+1.62,wz+.05,1.72,1.48,'z',1)
        }
        if(i<pairs-1)kit.boxes.push([cx+pitch/2,9.88,wz+.065,id === 1 ? pitch/2-2 : 1.06,band6Y-3.45,.16,WHITE_WALL])
      }
      streetEnd = kit.boxes.length
      streetGlassEnd = kit.glass.length
      continue
    }
    for (let b = 0; b < bays; b++) {
      const bx = startX + b * bayW
      // Skip regular window bays overlapping the central protruding stairwell tower
      if (isEntranceFace && Math.abs(bx - x) < 3.6) continue

      const winX = bx - 0.32
      const louverX = bx + 1.54

      // Off-white vertical pilaster flanking the window bay (2F–5F)
      kit.boxes.push([bx - 1.98, 9.88, wz + side * 0.06, 0.66, band6Y - 3.45, 0.16, upperWall])

      // Continuous vertical dark-brown louvered shaft (1F–5F)
      addLouverShaft(louverX, 0.55, 2.7, wz + side * 0.04, 0.72, 'z', side, 8)
      addLouverShaft(louverX, 3.52, band6Y - 3.58, wz + side * 0.02, 0.72, 'z', side, 26)

      // 1F window inside blue-grey band. Selected #14 south bays contain
      // the dark pedestrian-door recesses actually seen at 269–278 s.
      const photoDoor = id === 14 && side === 1 && (b === 4 || b === 13)
      if(photoDoor){
        kit.boxes.push([winX,1.20,wz+side*.095,1.49,2.37,.085,'#414c52'])
        kit.boxes.push([winX,1.26,wz+side*.15,1.30,2.18,.034,'#606d73'])
        for(const s of [-1,1])
          kit.boxes.push([winX+s*.717,1.20,wz+side*.178,.063,2.37,.055,MULLION])
        kit.boxes.push([winX,2.365,wz+side*.178,1.50,.065,.055,MULLION])
        kit.boxes.push([winX+.42,1.15,wz+side*.186,.038,.21,.043,'#aeb3b2'])
      }else{
        addWindow(winX, 1.82, wz + side * 0.04, 2.2, 1.72, 'z', side, 3)
        if(photoFace)kit.boxes.push([winX,.925,wz+side*.14,2.34,.065,.16,'#c8cdd0'])
      }

      // 2F–5F warm khaki spandrel panels + blue-grey lintels + white multi-pane windows
      for (let f = 1; f < 5; f++) {
        const fy = f * floorH + 1.75
        kit.boxes.push([winX, fy, wz + side * 0.02, 2.72, floorH - 0.06, 0.12, photoFace?'#c8b89d':KHAKI])
        kit.boxes.push([winX, fy + (photoFace?1.36:1.1), wz + side * 0.05, 2.72, photoFace?.42:.92, 0.11, photoFace?'#aab3b8':BLUE_GREY_LIGHT])
        addWindow(winX, fy - 0.1, wz + side * 0.04, 2.18, 1.72, 'z', side, 3)
      }

      // 6F closely spaced white 3-pane windows inside blue-grey band
      addWindow(bx - 0.9, band6Y + 1.62, wz + side * 0.05, 1.75, 1.48, 'z', side, 3)
      addWindow(bx + 1.05, band6Y + 1.62, wz + side * 0.05, 1.75, 1.48, 'z', side, 3)
    }

    // Central protruding stairwell tower & 1F entrance portico (reference image / 144446)
    if (isEntranceFace) {
      const towerW = 4.65
      const proj = 1.15
      const tz = wz + side * (proj / 2)
      kit.boxes.push([x, (totalH-rise)/2 + 0.05, tz, towerW, totalH + rise + 0.1, proj, photoFace?'#99a9b5':BLUE_GREY_LIGHT])
      // Tower cornice wrap matching 6F belt & top eaves
      kit.boxes.push([x, band6Y + 0.12, tz, towerW + 0.34, 0.34, proj + 0.28, BLUE_GREY_LIGHT])
      kit.boxes.push([x, 19.62, tz, towerW + 0.48, 0.34, proj + 0.38, BLUE_GREY_LIGHT])

      // Flanking recessed dark-brown louvered corner shafts (1F–5F)
      for (const dir of [-1, 1] as const) {
        const lx = x + dir * (towerW / 2 + 0.62)
        for (let f = 0; f < 5; f++) {
          const ly = f * floorH + 0.55
          const lh = f === 0 ? 2.65 : 2.95
          addLouverShaft(lx, ly, lh, wz + side * 0.04, 1.16, 'z', side, 9)
        }
        // Small 6F window above corner louver shaft
        addWindow(lx, band6Y + 1.62, wz + side * 0.05, 1.15, 1.42, 'z', side, 2)
      }

      // 4 tall narrow vertical slit windows across the stairwell front face (2F–5F)
      const faceZ = wz + side * proj
      for (const offset of [-1.29, -0.43, 0.43, 1.29]) {
        kit.boxes.push([x + offset, 9.85, faceZ + side * 0.03, 0.24, 12.1, 0.1, DOOR_FRAME])
        kit.glass.push([x + offset, 9.85, faceZ + side * 0.06, 0.18, 11.9, 0.08, glassColor])
      }
      // Small 6F double window on top of stairwell tower
      addWindow(x, band6Y + 1.62, faceZ + side * 0.02, 2.2, 1.45, 'z', side, 3)

      // Bold projecting 1F entrance portico canopy & double glass doors
      const canopyProj = 1.95
      const canopyW = 4.95
      kit.boxes.push([
        x,
        3.25,
        wz + side * (proj + canopyProj / 2 - 0.18),
        canopyW,
        0.92,
        canopyProj,
        BLUE_GREY_LIGHT,
      ])
      kit.boxes.push([
        x,
        3.74,
        wz + side * (proj + canopyProj / 2 - 0.18),
        canopyW + 0.16,
        0.12,
        canopyProj + 0.12,
        BLUE_GREY_DARK,
      ])
      // Recessed dark doorway alcove & glass double doors
      kit.boxes.push([x, 1.48, faceZ - side * 0.04, 2.6, 2.96, 0.18, '#232b31'])
      kit.glass.push([x, 1.38, faceZ + side * 0.06, 2.2, 2.62, 0.09, glassColor])
      kit.boxes.push([x, 1.38, faceZ + side * 0.11, 0.06, 2.62, 0.06, MULLION])
      kit.boxes.push([x, 2.15, faceZ + side * 0.11, 2.26, 0.06, 0.06, MULLION])
      // Small blue unit plaque next to door
      kit.boxes.push([x + 1.65, 1.62, faceZ + side * 0.07, 0.42, 0.62, 0.06, '#234f82'])
    }
  }

  // West end wall (westX = x - w / 2): stairwell balconies (2F–5F) + side windows
  const westX = x - w / 2
  if (meta.westBalconies) {
    const bz = id === 14 ? z : z + (meta.entranceSide === -1 ? 0.8 : -0.8)
    if (id === 14) {
      for (let i = -14; i <= 14; i++)
        kit.boxes.push([westX - 0.49, 1.83, z + i * 0.142, 0.038, 3.19, 0.026, CAGE_STEEL])
      for (let i = 0; i < 6; i++)
        kit.boxes.push([westX - 0.51, 0.37 + i * 0.56, z, 0.035, 0.027, 4.1, CAGE_STEEL])
      for (let j = -6; j <= 6; j++)
        kit.boxes.push([westX - 0.013, 9.94, z + j * 0.9, 0.031, 12.63, 0.014, '#b5a882'])
      for (let j = 0; j < 12; j++)
        kit.boxes.push([westX - 0.013, 3.66 + j * 1.11, z, 0.031, 0.015, d, '#b5a882'])
    }
    const firstBalcony = STREET_EXT[id] ? 2 : 1
    for (let f = firstBalcony; f <= (id === 14 ? 5 : 4); f++) {
      if (id === 14)
        for (const side of [-1, 1]) {
          const y = f * floorH + 2.53,
            a = bz + side * 1.31
          kit.boxes.push([westX - 0.34, y, a, 0.52, 0.64, 0.74, '#d0cbc1'])
          kit.foliage.push([westX - 0.616, y, a, 0.059, 0.228, 0.19, '#454a4c'])
        }
      const by = f * floorH + 0.35
      // Cantilevered balcony slab + blue-grey solid parapet
      kit.boxes.push([westX - 1.05, by, bz, 2.15, 0.24, 4.15, BLUE_GREY_LIGHT])
      kit.boxes.push([westX - 2.04, by + 0.56, bz, 0.18, 0.96, 4.15, BLUE_GREY_LIGHT])
      for (const sz of [-1.98, 1.98] as const) {
        kit.boxes.push([westX - 1.05, by + 0.56, bz + sz, 2.15, 0.96, 0.18, BLUE_GREY_LIGHT])
      }
      // Silver top stainless-steel rail bar
      kit.boxes.push([westX - 2.04, by + 1.18, bz, 0.055, 0.055, 4.12, SLAB_RAIL])
      for (const sz of [-1.98, 1.98] as const) {
        kit.boxes.push([westX - 1.05, by + 1.18, bz + sz, 2.08, 0.055, 0.055, SLAB_RAIL])
      }
      // Dark doorway alcove behind balcony
      kit.boxes.push([westX - 0.04, by + 1.1, bz, 0.14, 2.05, 1.05, '#2b333a'])
      // Iconic security metal grille enclosure on Dorm #1 (lower balcony kept clear of the shop canopy)
      if (id === 1 && f === firstBalcony) {
        for (let i = -13; i <= 13; i++) {
          kit.boxes.push([westX - 2.06, by + 2.04, bz + i * 0.15, 0.042, 1.9, 0.032, CAGE_STEEL])
        }
        for (let i = 0; i < 4; i++) {
          kit.boxes.push([westX - 2.06, by + 1.16 + i * 0.58, bz, 0.045, 0.034, 4.02, CAGE_STEEL])
        }
      }
    }
    // 6F end windows on west facade
    if (id !== 14) addWindow(westX - 0.05, band6Y + 1.62, z - d * 0.24, 2.4, 1.42, 'x', -1, 3)
    if (id !== 14) addWindow(westX - 0.05, band6Y + 1.62, z + d * 0.24, 2.4, 1.42, 'x', -1, 3)
  } else {
    // End wall treatment for north-edge dorms (7, 11, 14)
    for (const endDir of [-1, 1] as const) {
      const ex = x + endDir * (w / 2)
      for (const offset of [-1.2, -0.4, 0.4, 1.2]) {
        kit.boxes.push([ex + endDir * 0.04, 9.85, z + offset, 0.08, 12.1, 0.18, DOOR_FRAME])
        kit.glass.push([ex + endDir * 0.07, 9.85, z + offset, 0.06, 11.9, 0.14, glassColor])
      }
      addWindow(ex + endDir * 0.05, band6Y + 1.62, z, 2.5, 1.45, 'x', endDir, 3)
    }
  }

  // #1 east gable, photographed from the z=-114 court at 126–137 s.
  // West-facing camera sees the open landing/balcony tower to its left
  // (the southern half of the east end). The opposite half is a plain wall,
  // not the generic repeated windows and continuous dark louver.
  if (id === 1) {
    const ex=x+w/2, bz=z+2.5, projection=1.65, balconyW=4.6
    const grey='#a2afb8', greyDark='#8d9ca6', greyCap='#b1bac0'
    const rail='#b3babd'
    for(let f=1; f<5; f++){
      const y=f*floorH+.35
      // Open balcony facing the end: recess, thin slab, solid low parapet
      // and side returns. Slabs follow the existing floor elevations.
      kit.boxes.push([ex+.035,y+1.14,bz,.07,2.19,1.16,'#303d44'])
      kit.boxes.push([ex+.10,y+1.13,bz,.045,2.05,1.02,'#626e72'])
      kit.boxes.push([ex+projection/2,y,bz,projection,.23,balconyW,grey])
      kit.boxes.push([ex+projection-.075,y+.53,bz,.15,.86,balconyW,grey])
      for(const side of [-1,1]){
        kit.boxes.push([ex+projection/2,y+.53,bz+side*(balconyW/2-.073),projection,.86,.15,grey])
        kit.boxes.push([ex+projection/2,y+.99,bz+side*(balconyW/2-.073),projection,.052,.09,greyCap])
      }
      kit.boxes.push([ex+projection-.075,y+.99,bz,.11,.052,balconyW,greyCap])
      // Fine construction seam and under-slab fascia seen in the video.
      kit.boxes.push([ex+projection+.004,y+.44,bz,.012,.011,balconyW-.045,'#87979f'])
      kit.boxes.push([ex+projection-.03,y-.14,bz,.09,.08,balconyW,greyDark])
    }
    addWindow(ex+.05,band6Y+1.62,z-d*.24,2.4,1.42,'x',1,3)
    addWindow(ex+.05,band6Y+1.62,z+d*.24,2.4,1.42,'x',1,3)
    // The east ground-floor wall is plain pale blue-grey panel cladding.
    const panels=Math.ceil(d/1.44),pw=d/panels
    for(let i=0;i<panels;i++)for(let j=0;j<3;j++){
      const yy=.56+(j+.5)*.89
      kit.boxes.push([ex+.065,yy,z-d/2+(i+.5)*pw,.035,.88,pw-.013,
        ['#9cabb6','#a0aeb8','#a2b0b8'][(i*2+j)%3]])
    }
    kit.boxes.push([ex+.265,3.387,z,.025,.23,d,greyCap])
    // Small blue-framed notice panel over the northern short stair.
    kit.boxes.push([ex+.10,2.15,z-2.32,.058,.68,.47,'#536975'])
    kit.boxes.push([ex+.132,2.15,z-2.32,.016,.58,.37,'#e1dfd5'])
    for(let j=0;j<5;j++)kit.boxes.push([ex+.143,2.30-j*.061,z-2.32,.006,.016,.25,'#8d9692'])
    // Southern low utility room in the 136–137s close view. Its foundation
    // descends only to the existing local grade, never floats over the lawn.
    const uz=z+5.55,ux=ex+1.0,utilityBottom=Math.min(0,residenceGrade(ex+1.76,uz)-base)-.085
    const utilTop=3.10
    kit.boxes.push([ux,(utilityBottom+utilTop)/2,uz,2.0,utilTop-utilityBottom,3.1,grey])
    kit.boxes.push([ux,utilTop+.10,uz,2.12,.20,3.23,greyCap])
    kit.boxes.push([ex+2.025,2.64,uz+.17,.07,.56,1.36,'#525d62'])
    for(let i=0;i<9;i++)
      kit.boxes.push([ex+2.074,2.39+i*.062,uz+.17,.044,.034,1.31,'#858d90'])
    for(const y of [1.02,1.91])
      kit.boxes.push([ex+2.014,y,uz,.016,.014,3.06,'#8d9da7'])
    kit.boxes.push([ex+2.019,1.50,uz-.75,.017,2.84,.011,'#929fa9'])
    // Central low cantilevered platform above an open dark recess.
    // Existing upper pedestrian deck is base+.12; the raised landing is
    // base+.88. Its undercroft and post ends meet the existing terrace.
    const pX=ex+1.35,pZ=z+1.40,pW=2.70,pD=5.0,landing=dormOneStair.landing
    kit.boxes.push([pX,landing-.135,pZ,pW,.27,pD,greyDark])
    kit.boxes.push([pX,landing-.035,pZ,pW+.05,.07,pD+.05,greyCap])
    kit.boxes.push([ex+pW-.075,landing+.43,pZ,.15,.86,pD,grey])
    kit.boxes.push([ex+pW-.075,landing+.88,pZ,.11,.05,pD,greyCap])
    kit.boxes.push([pX,landing+.42,pZ+pD/2-.07,pW,.84,.14,grey])
    // Actual setback wall, not a raised black line over the road.
    kit.boxes.push([ex+.39,.20,pZ,.12,.68,pD-.30,'#4c565a'])
    for(const zz of [pZ-1.88,pZ+1.90]){
      const px=ex+pW-.48,groundRel=Math.min(landing-.30,residenceGrade(px,zz)-base)
      kit.boxes.push([px,(groundRel+landing-.27)/2,zz,.23,landing-.27-groundRel,.23,'#7e8a90'])
      kit.boxes.push([px,groundRel+.05,zz,.35,.12,.35,'#a5aba9'])
    }
    // Northward short steps and silver railing seen at 134–137 s.
    // They land on the existing level upper promenade (4.65 m), not
    // the descending x449 roadway. Dimensions are photo estimates.
    const { dx, dz, width: sw, run, count: n } = dormOneStair
    const sx=ex+dx, startZ=z+dz, low=footway, high=landing
    const step=run/n
    for(let j=0;j<n;j++){
      const sz=startZ-(j+.5)*step, y=high-(j+1)*(high-low)/n
      const floor=Math.min(low-.012,residenceGrade(sx,sz)-base)
      kit.boxes.push([sx,(floor+y)/2,sz,sw,Math.max(.025,y-floor),step+.007,greyDark])
      kit.boxes.push([sx,y-.034,sz,sw+.045,.068,step+.024,'#c3c7c6'])
    }
    for(const side of [-1,1]){
      const rx=sx+side*(sw/2-.04)
      for(let j=0;j<=n*2;j++){
        const t=j/(n*2),zz=startZ-run*t,baseY=high+(low-high)*t
        kit.boxes.push([rx,baseY+.47,zz,j%4===0?.036:.024,.94,j%4===0?.039:.025,rail])
      }
      const angle=-Math.atan2((high-low)/M,run)
      for(const h of [.14,.94])
        kit.boxes.push([rx,(high+low)/2+h,startZ-run/2,.044,.044,Math.hypot(run,(high-low)/M),rail,0,angle])
    }
    // Rail for the open edge of the landing, terminating at the stairs.
    const rz=startZ+.17,at=ex+.18,to=sx-sw/2
    for(let i=0;i<=5;i++){
      const xx=at+(to-at)*i/5
      kit.boxes.push([xx,landing+.47,rz,.027,.94,.031,rail])
    }
    kit.boxes.push([(at+to)/2,landing+.94,rz,to-at,.045,.048,rail])
  } else if (meta.westBalconies) {
    // Other east ends retain their pre-existing footprint and facade.
    const eastX = x + w / 2
    for (let f = 1; f < 5; f++) {
      const fy = f * floorH + 1.75
      kit.boxes.push([eastX + 0.04, fy, z + 2.4, 0.12, floorH - 0.06, 2.55, KHAKI])
      kit.boxes.push([eastX + 0.06, fy + 1.1, z + 2.4, 0.11, 0.92, 2.55, BLUE_GREY_LIGHT])
      addWindow(eastX + 0.06, fy - 0.1, z + 2.4, 2.0, 1.68, 'x', 1, 3)
    }
    addLouverShaft(eastX + 0.04, 0.55, band6Y - 0.65, z + 0.45, 0.72, 'x', 1, 28)
    addWindow(eastX + 0.05, band6Y + 1.62, z - d * 0.24, 2.4, 1.42, 'x', 1, 3)
    addWindow(eastX + 0.05, band6Y + 1.62, z + d * 0.24, 2.4, 1.42, 'x', 1, 3)

    // Small flat grey utility door canopy of #2.
    if (id === 2) {
      const doorZ = z + 2.2
      kit.boxes.push([eastX + 0.85, 2.85, doorZ, 1.7, 0.26, 3.2, BLUE_GREY_LIGHT])
      kit.boxes.push([eastX + 0.08, 1.35, doorZ, 0.14, 2.4, 1.35, '#dfddd4'])
    }
  }

  // At 65–72 seconds the #6 west gable shows a shallow barred ground-floor
  // bay, not the blank blue lower wall that the generic generator supplied.
  if(id===6){
    const wx=x-w/2,bz=z-.8
    kit.boxes.push([wx-.53,.43,bz,1.08,.86,4.12,'#9daab2'])
    kit.boxes.push([wx-.53,2.75,bz,1.14,.16,4.18,'#9ba9b3'])
    kit.boxes.push([wx-.09,1.77,bz,.16,1.66,3.71,'#4a545a'])
    for(let i=0;i<=28;i++){
      const zz=bz-1.98+i*3.96/28
      kit.boxes.push([wx-1.08,1.77,zz,.036,1.78,.023,'#a3aaa8'])
    }
    for(const y of [1.36,2.12,2.62])kit.boxes.push([wx-1.09,y,bz,.038,.04,4.03,'#a4a9a7'])
    for(const s of [-1,1])for(let i=0;i<7;i++)
      kit.boxes.push([wx-.08-i*.16,1.77,bz+s*2.0,.03,1.77,.03,'#a3aaa8'])
  }
  // The narrow 264 s view sees the distinct shallow #14 EAST gable bay
  // beside the gap to #7, not the existing western grille. Keep the
  // projection ~1 m and clear the through-gap.
  if(id===14){
    const ex=x+w/2,bz=z-1.15
    kit.boxes.push([ex+.47,.42,bz,.98,.84,3.03,'#9ba9b3'])
    kit.boxes.push([ex+.47,2.57,bz,1.03,.13,3.12,'#a4b0b8'])
    kit.boxes.push([ex+.10,1.67,bz,.12,1.73,2.78,'#536066'])
    for(let i=0;i<=20;i++)
      kit.boxes.push([ex+.97,1.68,bz-1.46+i*2.92/20,.035,1.73,.025,'#9b9c96'])
    for(const y of [1.15,1.76,2.45])kit.boxes.push([ex+.985,y,bz,.037,.04,2.99,'#a0a29b'])
    for(const s of [-1,1])for(let i=0;i<7;i++)
      kit.boxes.push([ex+.05+i*.15,1.68,bz+s*1.48,.027,1.73,.029,'#9b9c96'])
  }

  // Lift the upper floors together, leaving the court-side doorway and
  // canopy on their original datum. The street windows use the higher sill.
  if(rise){
    for(let i=upperStart;i<kit.boxes.length;i++){
      const p=kit.boxes[i]
      const canopy=p[2]<z-d/2-1.15 && p[1]<4
      if((i>=streetStart && i<streetEnd) || (p[1]>=3.25 && !canopy))p[1]+=rise
    }
    for(let i=beforeGlass;i<kit.glass.length;i++){
      const p=kit.glass[i]
      if(p[1]>=3.25 || (i>=streetGlass && i<streetGlassEnd))p[1]+=rise
    }
  }
  // Lift the entire building onto its level terrace pad
  for (let i = before; i < kit.boxes.length; i++) kit.boxes[i][1] += base
  for (let i = beforeGlass; i < kit.glass.length; i++) kit.glass[i][1] += base
}

/**
 * Crisp 3D building numbers & names on west gable walls and above entrance porticos.
 */
export function NorthDormSigns({ ids }: { ids: readonly (typeof NORTH_DORM_IDS)[number][] }) {
  return (
    <>
      {ids.map((id) => {
        const [x, z, w, d] = dormFootprint(id)
        const meta = NORTH_DORM_META[id]
        const base = residenceGrade(x, z)
        const westX = x - w / 2 - 0.12
        // Stack number & Chinese title together on the clear inner gable wall for 1/2栋 so both show cleanly in street view
        const stacked = id === 1 || id === 2
        const labelZ = stacked ? (id === 1 ? z - 4.8 : z + 4.8) : z
        const numZ = stacked ? labelZ : z - 4.9
        const numY = stacked ? base + 15.1 : base + 14.3 + (id===4?dormFourRise:0)
        const titleZ = stacked ? labelZ : z + 4.9
        const titleY = stacked ? base + 12.9 : base + 12.1
        const porticoZ = z + meta.entranceSide * (d / 2 + 2.98)
        return (
          <group key={id}>
            {/* West gable building number */}
            <CampusSign
              position={[westX, numY, numZ]}
              rotation={[0, -Math.PI / 2, 0]}
              fontSize={1.45}
              color="#262e36"
            >
              {String(id)}
            </CampusSign>
            {/* West gable building name (if verified in photos) */}
            {meta.title && (
              <CampusSign
                position={[westX, titleY, titleZ]}
                rotation={[0, -Math.PI / 2, 0]}
                fontSize={1.0}
                color="#262e36"
              >
                {meta.title}
              </CampusSign>
            )}
            {/* Entrance portico fascia number */}
            <CampusSign
              position={[x, base + 3.25, porticoZ]}
              rotation={[0, meta.entranceSide === -1 ? Math.PI : 0, 0]}
              fontSize={0.62}
              color="#1f252c"
            >
              {String(id)}
            </CampusSign>
          </group>
        )
      })}
    </>
  )
}
