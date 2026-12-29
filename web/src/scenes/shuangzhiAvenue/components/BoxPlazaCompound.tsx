import { upperShops, tower, terrace } from '../../../config/marketPlan'
import { boxGroundModules, type GroundModule } from '../../../config/boxGroundFacadePlan'
import { BoxPlazaStructure } from './BoxPlazaStructure'
import { BoxPlazaUpperDetail } from './BoxPlazaUpperDetail'
import { MarketWalk } from './MarketWalk'
import { PodocarpusRoundabout } from './PodocarpusRoundabout'
import { BoxPlazaCraft } from './BoxPlazaCraft'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { CampusSurface } from '../../../engine/components/CampusSurface'

function buildBoxPlazaGeometry() {
  // Raised granite plaza (x=207.25..255.15, z=-169..-105.4) with SE corner cleanly carved
  // around the circular roundabout outer curb (center=[260,-100], r=14.32).
  const s = new THREE.Shape()
  // Keep the lower tricycle parking and its paint clear of the raised plinth.
  s.moveTo(207.25, 150.2)
  s.lineTo(221.6, 150.2)
  s.lineTo(221.6, 169)
  s.lineTo(255.15, 169)
  // East edge down to roundabout north opening (r=14.32 at x=255.15 -> z=-113.48)
  const r = 14.32
  const aStart = -Math.acos((255.15 - 260) / r) // ~-1.915 rad (top-left of circle)
  const aEnd = -Math.PI + Math.asin((105.4 - 100) / r) // ~-2.755 rad (bottom-left of circle)
  s.lineTo(255.15, 100 - r * Math.sin(aStart))
  const segs = 28
  for (let i = 1; i <= segs; i++) {
    const a = aStart + ((aEnd - aStart) * i) / segs
    const wx = 260 + Math.cos(a) * r
    const wz = -100 + Math.sin(a) * r
    s.lineTo(wx, -wz)
  }
  s.lineTo(207.25, 105.4)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.23, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  // World-scale planar UVs so granite tiles stay crisp without stretching
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.28, p.getZ(i) * 0.28)
  uv.needsUpdate = true
  g.computeVertexNormals()
  return g
}
const boxPlazaGeo = buildBoxPlazaGeometry()

function buildRoundedLawnGeometry(cx: number, cz: number, w: number, d: number, r: number, depth: number) {
  const hw = w / 2,
    hd = d / 2
  const s = new THREE.Shape()
  s.moveTo(cx - hw + r, -cz - hd)
  s.lineTo(cx + hw - r, -cz - hd)
  s.absarc(cx + hw - r, -cz - hd + r, r, -Math.PI / 2, 0, false)
  s.lineTo(cx + hw, -cz + hd - r)
  s.absarc(cx + hw - r, -cz + hd - r, r, 0, Math.PI / 2, false)
  s.lineTo(cx - hw + r, -cz + hd)
  s.absarc(cx - hw + r, -cz + hd - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(cx - hw, -cz - hd + r)
  s.absarc(cx - hw + r, -cz - hd + r, r, Math.PI, Math.PI * 1.5, false)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 })
  g.rotateX(-Math.PI / 2)
  g.computeVertexNormals()
  return g
}
// Video B 00:10–00:14: Graceful rounded-corner stone-curbed manicured green lawn east of MarketWalk
const eastLawnCurbGeo = buildRoundedLawnGeometry(244.8, -160.2, 11.4, 8.2, 1.55, 0.34)
const eastLawnTurfGeo = buildRoundedLawnGeometry(244.8, -160.2, 10.95, 7.75, 1.38, 0.365)

const CONTAINER_DARK = '#4d3b31'
const CONTAINER_CHARCOAL = '#363a40'
const CONTAINER_WHITE = '#eceae2'
// Folded steel webs share one vertex-coloured mesh. Each fold has two
// inclined faces and a crown, with a flat trough between adjacent folds.
class ContainerSkins {
  positions: number[] = []
  colors: number[] = []
  panel(x: number, y: number, z: number, width: number, h: number, depth: number, paint: string, horizontal: boolean, omitXSide = 0) {
    const color = new THREE.Color(paint)
    for (const end of [false, true]) for (const side of [-1, 1]) {
      if (end && side === omitXSide) continue
      const span = (end ? depth : width) - 0.2
      const len = horizontal ? h - 0.2 : span
      const count = Math.round(len / (horizontal ? 0.34 : 0.245))
      const vertex = (u: number, v: number, offset: number) => {
        const along = horizontal ? v * span : u
        const up = horizontal ? u : v * (h - 0.2)
        const out = side * ((end ? width : depth) / 2 + offset)
        this.positions.push(x + (end ? out : along), y + up, z + (end ? along : out))
        this.colors.push(color.r, color.g, color.b)
      }
      const pitch = len / count
      const folds = [[0, 0.003], [0.19, 0.044], [0.52, 0.044], [0.71, 0.003], [1, 0.003]]
      for (let i = 0; i < count; i++) for (let j = 1; j < folds.length; j++) {
        const [lo, d0] = folds[j - 1], [hi, d1] = folds[j]
        const left = (i + lo) * pitch - len / 2, right = (i + hi) * pitch - len / 2
        const v = (horizontal === end ? side : -side) / 2
        vertex(left, -v, d0); vertex(right, -v, d1); vertex(right, v, d1)
        vertex(left, -v, d0); vertex(right, v, d1); vertex(left, v, d0)
      }
    }
  }
  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    this.positions = []
    this.colors = []
    geo.computeVertexNormals()
    return geo
  }
}

type GroundPane = { x: number; y: number; z: number; w: number; h: number; dir: -1 | 1; color: string; opacity: number }
type GroundSign = { x: number; y: number; z: number; dir: -1 | 1; text: string; size: number; width: number; color: string }
class PlazaKit extends Kit {
  skins = new ContainerSkins()
  groundPanes: GroundPane[] = []
  groundSigns: GroundSign[] = []
}
function addGroundStorefront(k: PlazaKit, m: GroundModule) {
  const dir = m.dir, face = dir === 1 ? m.x1 : m.x0
  const floor = m.floor, top = m.base + m.h, head = 3.08
  const charcoal = '#373633', corner = '#7a6655', gold = '#d7af26'
  const front = (a: number, b: number, lo: number, hi: number, color: string, depth=.115, offset=0) => {
    if (b > a && hi > lo) k.steel.push([face + dir * offset, (lo + hi) / 2, (a + b) / 2, depth, hi-lo, b-a, color])
  }
  const blind = (a: number, b: number) => {
    front(a,b,m.base,head,m.paint,.135,-.035)
    for(let z=a+.09;z<b-.025;z+=.19) front(z-.032,z+.032,floor+.05,head-.045,corner,.045,.055)
  }
  const jamb = (z: number) => {
    front(z-.066,z+.066,floor,head,charcoal,.14,.027)
    front(z-.018,z+.018,floor+.03,head-.025,gold,.032,.108)
  }
  const glass = (a: number,b: number,rental=false) => {
    if(b-a<.10)return
    const h=head-floor-.12, z=(a+b)/2
    k.groundPanes.push({x:face+dir*.073,y:floor+.06+h/2,z,w:b-a-.075,h,dir,
      color:rental?'#8b8274':'#91aaa8',opacity:rental?.61:.35})
    k.solid([face+dir*.073,z,.032,b-a-.075],floor+.06,h)
    jamb(z)
    for(const v of [z-.11,z+.11]) k.cylinders.push([face+dir*.132,floor+1.05,v,.036,.54,.036,'#b7b5ab'])
    // A pale slim bottom rail and the real yellow sill frame.
    front(a,b,floor+.045,floor+.10,gold,.06,.112)
  }
  let end=m.z0
  for(const b of m.bays){
    blind(end,b.a)
    jamb(b.a);jamb(b.b)
    front(b.a,b.b,head-.035,head+.055,charcoal,.15,.025)
    front(b.a,b.b,floor-.018,floor+.022,gold,.092,.082)
    if(b.kind==='closed')glass(b.a+.055,b.b-.055,b.title==='旺铺招租')
    if(b.kind==='display'){
      const split=b.openFrom??b.b-1
      glass(b.a+.055,split-.055);jamb(split)
    }
    if(b.kind==='poster'){
      // 18–24s red menu boards are real panels beneath the service window,
      // not full-height opaque cubes. The adjacent door stays open.
      front(b.a+.06,b.b-.06,floor+.06,floor+1.27,'#b82a22',.105,.072)
      front(b.a+.10,b.b-.10,floor+.10,floor+.15,'#e1b52a',.028,.134)
      const c=(b.a+b.b)/2
      k.groundSigns.push({x:face+dir*.137,y:floor+.92,z:c,dir,text:'香辣拌',size:.43,width:b.b-b.a-.32,color:'#fff4de'})
      for(let i=0;i<3;i++){
        const z=c+(i-1)*.64
        k.boxes.push([face+dir*.137,floor+.39,z,.013,.36,.43,['#c18a40','#9c4f32','#78864d'][i]])
      }
    }
    if(b.title){
      const z=(b.a+b.b)/2, color=b.sign??charcoal
      front(b.a,b.b,3.16,3.57,color,.18,.045)
      front(b.a,b.b,3.15,3.18,'#efe6d4',.032,.145)
      front(b.a,b.b,3.56,3.59,'#e0d1aa',.032,.145)
      k.groundSigns.push({x:face+dir*.152,y:b.subtitle?3.39:3.37,z,dir,text:b.title,size:b.subtitle?.235:.27,width:b.b-b.a-.16,color:'#ffedd7'})
      if(b.subtitle)k.groundSigns.push({x:face+dir*.152,y:3.23,z,dir,text:b.subtitle,size:.105,width:b.b-b.a-.22,color:'#e9e5da'})
    } else front(b.a,b.b,3.15,3.54,m.paint,.13,.014)
    end=b.b
  }
  blind(end,m.z1)
  front(m.z0,m.z1,head+.03,3.14,charcoal,.17,.024)
  front(m.z0,m.z1,3.59,top-.045,m.paint,.14,-.022)
  front(m.z0,m.z1,top-.12,top,charcoal,.18,.02)
  // 17.2–31.8s narrow black posts and visible drain boots at the module corners.
  for(const z of [m.z0+.075,m.z1-.075]){
    k.slab([face-dir*.035,z,.32,.31],'#b4aca1',floor+.045,.12)
    k.cylinders.push([face+dir*.10,(floor+top)/2,z,.055,top-floor,.055,'#292a2b'])
    k.boxes.push([face+dir*.13,floor+.075,z,.14,.14,.085,'#c1bbb0'])
  }
  // Visible inner cream wall and soffit behind the open food-shop front.
  // An estimated shallow preparation room is separated from the rest of the container;
  // no obstruction is inserted in a doorway or the covered public passage.
  const depth=3.55, midZ=(m.z0+m.z1)/2, span=m.z1-m.z0-.24
  k.walls.push([face-dir*depth,(floor+3.05)/2,midZ,.115,3.05-floor,span,'#d9d1c2'])
  k.boxes.push([face-dir*depth/2,3.085,midZ,depth,.10,span,'#dfd7c9'])
  for(let z=m.z0+.72;z<m.z1-.25;z+=1.65)
    k.lit.push([face-dir*1.75,3.018,z,1.94,.038,.075,'#fff2cf'])
}

function addCorrugatedBox(
  kit: PlazaKit,
  x: number,
  yBottom: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  ribColor = '#2e241f',
  glassSides: ('east' | 'south' | 'west' | 'north')[] = [],
  night = false,
  signColor?: string,
  detailedRoof = false,
  ground?: GroundModule,
) {
  if (ground) {
    const t=.14, back=ground.dir===1 ? ground.x0 : ground.x1
    kit.walls.push([back+ground.dir*t/2,yBottom+h/2,z,t,h,d,color])
    for(const sign of [-1,1]) kit.walls.push([x,yBottom+h/2,z+sign*(d-t)/2,w,h,t,color])
    kit.slab([x,z,w,d], '#4b433c', yBottom+h, .16)
    kit.pave([x,z,w,d], '#a9a29a', ground.floor, Math.max(.08,ground.floor-yBottom))
  } else {
    kit.steel.push([x, yBottom + h / 2, z, w, h, d, color])
  }
  const verticalTower = h > 10
  kit.skins.panel(x, yBottom + h / 2, z, w, h, d, color, verticalTower, ground?.dir??0)
  for (const side of [-1, 1]) {
    for (const level of [yBottom + 0.06, yBottom + h - 0.06]) {
      kit.steel.push([x, level, z + side * d / 2, w, 0.115, 0.118, ribColor])
      kit.steel.push([x + side * w / 2, level, z, 0.118, 0.115, d, ribColor])
    }
    for (const dir of [-1, 1]) {
      const px = x + side * (w / 2 - 0.04), pz = z + dir * (d / 2 - 0.04)
      kit.steel.push([px, yBottom + h / 2, pz, 0.193, h, 0.193, ribColor])
      for (const cy of [yBottom + 0.095, yBottom + h - 0.095]) {
        kit.metal.push([px, cy, pz, 0.216, 0.19, 0.216, '#736c61'])
        kit.boxes.push([px + side * 0.11, cy, pz, 0.01, 0.071, 0.096, '#251f1b'])
        kit.boxes.push([px, cy, pz + dir * 0.11, 0.096, 0.071, 0.01, '#251f1b'])
      }
    }
  }
  if (detailedRoof) {
    const roofY = yBottom + h
    const trimCol = color === CONTAINER_WHITE ? '#8f949a' : '#353a40'
    const deckCol = color === CONTAINER_WHITE ? '#d3d5d1' : '#5e6368'
    const seamCol = color === CONTAINER_WHITE ? '#babdb8' : '#4a4f55'
    // Raised steel parapet coping framing all 4 top edges + realistic weathered standing-seam roof deck
    kit.steel.push([x, roofY + 0.08, z + d / 2 - 0.06, w + 0.12, 0.16, 0.14, trimCol])
    kit.steel.push([x, roofY + 0.08, z - d / 2 + 0.06, w + 0.12, 0.16, 0.14, trimCol])
    kit.steel.push([x + w / 2 - 0.06, roofY + 0.08, z, 0.14, 0.16, d + 0.12, trimCol])
    kit.steel.push([x - w / 2 + 0.06, roofY + 0.08, z, 0.14, 0.16, d + 0.12, trimCol])
    kit.steel.push([x, roofY + 0.025, z, w - 0.24, 0.05, d - 0.24, deckCol])
    // Standing-seam roof ribs running across the shorter span
    if (w <= d) {
      for (let v = -d / 2 + 0.45; v <= d / 2 - 0.45; v += 0.46) {
        kit.steel.push([x, roofY + 0.065, z + v, w - 0.34, 0.032, 0.085, seamCol])
      }
    } else {
      for (let u = -w / 2 + 0.45; u <= w / 2 - 0.45; u += 0.46) {
        kit.steel.push([x + u, roofY + 0.065, z, 0.085, 0.032, d - 0.34, seamCol])
      }
    }
    // 4 ISO container corner castings
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        kit.metal.push([x + sx * (w / 2 - 0.04), roofY + 0.1, z + sz * (d / 2 - 0.04), 0.22, 0.18, 0.22, '#5e646b'])
      }
    }
  }

  const glass = night ? '#ffd38a' : '#2a4052'
  const frame = '#22282f'
  for (const side of glassSides) {
    if (side === 'east' || side === 'west') {
      const sx = side === 'east' ? 1 : -1
      const span = d * 0.78
      const winH = h * 0.62
      const winY = yBottom + h * 0.45
      kit.boxes.push([x + sx * (w / 2 + 0.05), winY, z, 0.08, winH + 0.14, span + 0.14, frame])
      ;(night ? kit.lit : kit.glass).push([x + sx * (w / 2 + 0.08), winY, z, 0.04, winH, span, glass])
      // Crisp vertical window mullions & upper transom bar so every container reads as a real architectural facade
      const cols = Math.max(2, Math.round(span / 1.5))
      for (let c = 1; c < cols; c++) {
        const mz = z - span / 2 + (span * c) / cols
        kit.boxes.push([x + sx * (w / 2 + 0.11), winY, mz, 0.06, winH + 0.06, 0.075, frame])
      }
      kit.boxes.push([x + sx * (w / 2 + 0.11), winY + winH * 0.24, z, 0.06, 0.07, span + 0.06, frame])
      if (signColor)
        kit.boxes.push([x + sx * (w / 2 + 0.09), yBottom + h * 0.85, z, 0.08, h * 0.18, d * 0.88, signColor])
    } else {
      const sz = side === 'south' ? 1 : -1
      const span = w * 0.78
      const winH = h * 0.62
      const winY = yBottom + h * 0.45
      kit.boxes.push([x, winY, z + sz * (d / 2 + 0.05), span + 0.14, winH + 0.14, 0.08, frame])
      ;(night ? kit.lit : kit.glass).push([x, winY, z + sz * (d / 2 + 0.08), span, winH, 0.04, glass])
      const cols = Math.max(2, Math.round(span / 1.5))
      for (let c = 1; c < cols; c++) {
        const mx = x - span / 2 + (span * c) / cols
        kit.boxes.push([mx, winY, z + sz * (d / 2 + 0.11), 0.075, winH + 0.06, 0.06, frame])
      }
      kit.boxes.push([x, winY + winH * 0.24, z + sz * (d / 2 + 0.11), span + 0.06, 0.07, 0.06, frame])
      if (signColor)
        kit.boxes.push([x, yBottom + h * 0.85, z + sz * (d / 2 + 0.09), w * 0.88, h * 0.18, 0.08, signColor])
    }
  }
  if (ground) addGroundStorefront(kit, ground)
}

export function buildBoxPlazaAndRoundaboutKit(night: boolean) {
  const k = new PlazaKit()
  // Use crisp architectural glass shader (not overexposed 128px ShopGlass cube-map that blows out to white/black!)

  // 1. Southeast 3-story vertical dark-brown container tower facing roundabout (expanded proud landmark)
  addCorrugatedBox(k, tower[0], 0.14, tower[1], tower[2], 11.4, tower[3], CONTAINER_DARK, '#352821', [], night, undefined, true)
  k.boxes.push([236.8, 10.2, -113.42, 4.0, 1.65, 0.12, '#cbb042'])
  k.boxes.push([236.8, 10.2, -113.38, 3.6, 1.35, 0.1, night ? '#ffe399' : '#2f4556'])
  k.boxes.push([239.75, 10.2, -116.5, 0.12, 1.65, 4.2, '#cbb042'])
  k.boxes.push([239.86, 10.2, -116.5, 0.1, 1.35, 3.8, night ? '#ffe399' : '#2f4556'])

  // Ground floor uses real shells and openings from the surveyed corridor;
  // keep the outer wall/roof and all upper-storey positions fixed.
  for (const m of boxGroundModules) {
    addCorrugatedBox(k,(m.x0+m.x1)/2,m.base,(m.z0+m.z1)/2,m.x1-m.x0,m.h,m.z1-m.z0,
      m.paint,'#37312c',m.exteriorGlass??[],night,undefined,m.roofDetail??false,m)
  }
  for (const pz of [-120, -124.45, -133.15, -139.2, -145])
    k.steel.push([240.58, 2.05, pz, 0.2, 3.85, 0.2, '#2d3238'])

  // Recess the upper shops to leave a continuous west and south terrace.
  upperShops.forEach(([x, z, w, d], i) => {
    const coffee = i === 3
    const h = [3.35, 3.15, 3.2, 3.35, 3.4][i]
    addCorrugatedBox(k, x, terrace.y, z, w, h, d,
      coffee ? CONTAINER_WHITE : i === 1 ? CONTAINER_CHARCOAL : CONTAINER_DARK,
      coffee ? '#b0b4b1' : '#352821',
      i === 2 ? ['north', 'south'] : coffee ? ['south'] : ['east', 'west'], night, undefined, true)
    // Rain hoods, suspension rods, full-height glass doors and pulls.
    const alongX = i === 2
    const sx = alongX ? 0 : i === 3 ? 1 : -1, sz = alongX ? 1 : 0
    const px = x + sx * w / 2, pz = z + sz * d / 2
    const span = (alongX ? w : d) * 0.86
    k.steel.push([px + sx * 0.46, 6.97, pz + sz * 0.46,
      alongX ? span : 0.97, 0.062, alongX ? 0.97 : span, '#403d39', 0, sz * 0.08, -sx * 0.08])
    for (const sign of [-1, 1]) {
      const u = sign * (span / 2 - 0.28)
      k.cylinders.push([px + sx * 0.45 + sz * u, 7.12, pz + sz * 0.45 + sx * u,
        0.028, 0.82, 0.028, '#343030', 0, -sz * 1.08, sx * 1.08])
    }
    // The filmed east side of the white-blue coffee pod is a closed wall.
    if (!coffee) {
      k.steel.push([px + sx * 0.16, 5.37, pz + sz * 0.16, alongX ? 1.22 : 0.075, 2.46, alongX ? 0.075 : 1.22, '#292628'])
      k.glass.push([px + sx * 0.21, 5.37, pz + sz * 0.21, alongX ? 1.07 : 0.04, 2.3, alongX ? 0.04 : 1.07, '#344852'])
      k.cylinders.push([px + sx * 0.265 + sz * 0.42, 5.22, pz + sz * 0.265 + sx * 0.42, 0.035, 0.51, 0.035, '#c3c5bd'])
    }
  })
  k.steel.push([237.84, 6.89, -122, 0.98, 0.09, 5.4, '#2258a8', 0, 0, -0.08])

  for (const [z, color] of [
    [-144.4, '#352d29'],
    [-140.9, '#ac2928'],
    [-137.3, '#589136'],
    [-118, '#985736'],
  ] as const) {
    k.boxes.push([209, 3.27, z, 0.19, 0.56, 3.28, color])
    k.boxes.push([208.47, 3.62, z, 3.26, 0.073, 1.29, '#aea692', Math.PI / 2, -0.16])
    k.boxes.push([207.85, 3.42, z, 0.08, 0.22, 3.32, '#938c80'])
    for (const u of [-1.58, -0.54, 0.54, 1.58]) k.boxes.push([209, 1.79, z + u, 0.14, 2.34, 0.069, '#242628'])
    k.glass.push([209.06, 1.78, z, 0.065, 2.28, 3.16, '#294048'])
  }
  for (const x of [210.4, 214.1, 217.6]) {
    k.steel.push([x, 3.33, -148.01, 1.64, 0.072, 0.76, '#443c35', 0, -0.09])
    k.boxes.push([x, 1.85, -147.73, 1.27, 2.46, 0.08, '#171b1d'])
    k.glass.push([x, 1.82, -147.79, 1.17, 2.33, 0.073, '#203336'])
    k.boxes.push([x + 0.44, 1.73, -147.85, 0.14, 0.04, 0.06, '#c4c5bb'])
  }
  for (let i = 0; i < 21; i++)
    k.boxes.push([209.01, 2.17, -147.41 + i * 0.078, 0.12, 1.32, 0.08, i % 2 ? '#afada5' : '#bbb9b1'])
  for (const z of [-144.4, -140.9, -137.3, -118]) {
    for (const dir of [-1, 1]) k.boxes.push([208.87, 1.64, z + dir * 0.65, 0.062, 0.47, 0.033, '#adb1b1'])
    k.boxes.push([208.88, 2.58, z, 0.06, 0.08, 3.26, '#25292a'])
  }
  // Off-white service shutter, dark slot window and yellow sill at the head of the stairs.
  k.steel.push([208.99, 1.22, -146.63, 0.12, 0.52, 1.57, '#e5e1d7'])
  k.glass.push([208.98, 1.57, -146.63, 0.1, 0.23, 1.57, '#323334'])
  k.steel.push([208.89, 0.917, -146.63, 0.09, 0.04, 1.57, '#e4ba29'])
  for (let i = 0; i < 3; i++) {
    k.boxes.push([208.76, 1.305, -145.94 + i * 0.42, 0.51, 0.85, 0.395, '#c3c5bf'])
    k.boxes.push([208.49, 1.52, -145.94 + i * 0.42, 0.04, 0.086, 0.23, '#2b3337'])
  }



  // 4. East & North Granite Plaza Props (Video B 00:10–00:14: rounded-corner manicured lawn + organic dwarf-bamboo hedge)
  // Organic varied overlapping dwarf-bamboo tufts framing the rounded-corner east lawn (no rigid square soldier-balls!)
  const lawnCX = 244.8,
    lawnCZ = -160.2
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2
    const ca = Math.cos(a),
      sa = Math.sin(a)
    // Squircle perimeter matching the rounded-corner lawn geometry
    const kSq = Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4)
    const rad = Math.pow(kSq, -0.25)
    const rx = lawnCX + ca * rad * 4.85
    const rz = lawnCZ + sa * rad * 3.35
    const jitter = Math.sin(i * 11.7) * 0.14
    const szR = 0.72 + ((i * 7) % 5) * 0.08
    const szH = 0.44 + ((i * 5) % 4) * 0.07
    k.foliage.push([
      rx + jitter,
      0.52 + szH * 0.28,
      rz + Math.cos(i * 9.3) * 0.12,
      szR,
      szH,
      szR * 0.92,
      ['#3b5e2a', '#4b7134', '#355425', '#557b3b'][i % 4],
      a,
    ])
  }
  k.boxes.push([236.8, 10.2, -119.59, 4.0, 1.65, 0.144, '#dbb451'])
  k.boxes.push([236.8, 10.2, -119.67, 3.6, 1.35, 0.08, night ? '#ffebbd' : '#253948'])

  // Spherical stone bollards moved to smooth SphereGeometry in BoxPlazaCraft.tsx (replacing old foliage blobs)
  // Raised grey granite curb risers & bevelled coping along Box Plaza east & south road edges
  k.boxes.push([255.12, 0.175, -141.2, 0.24, 0.14, 55.4, '#8f9498'])
  k.boxes.push([255.12, 0.245, -141.2, 0.28, 0.03, 55.4, '#c4c7c4'])
  k.boxes.push([226.95, 0.175, -105.4, 39.4, 0.14, 0.24, '#8f9498'])
  k.boxes.push([226.95, 0.245, -105.4, 39.4, 0.03, 0.28, '#c4c7c4'])

  return { kit: k, skins: k.skins.geometry(), panes:k.groundPanes, groundSigns:k.groundSigns }
}

export function BoxPlazaCompound({ night }: { night: boolean }) {
  const { kit, skins, panes, groundSigns } = useMemo(() => buildBoxPlazaAndRoundaboutKit(night), [night])

  return (
    <group>
      <SiteKit kit={kit} />
      <mesh geometry={skins} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.54} metalness={0.33} />
      </mesh>
      {panes.map((p,i)=><mesh key={`ground-glass-${i}`} position={[p.x,p.y,p.z]} rotation={[0,p.dir*Math.PI/2,0]}>
        <planeGeometry args={[p.w,p.h]} />
        <meshPhysicalMaterial color={p.color} transparent opacity={p.opacity} roughness={.17}
          metalness={.02} clearcoat={.72} envMapIntensity={.75} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>)}
      {groundSigns.map((p,i)=><CampusSign key={`ground-sign-${i}`} position={[p.x,p.y,p.z]} rotation={[0,p.dir*Math.PI/2,0]}
        fontSize={p.size} maxWidth={p.width} color={p.color}>{p.text}</CampusSign>)}
      <BoxPlazaStructure night={night} />
      <BoxPlazaUpperDetail />
      <BoxPlazaCraft night={night} />
      <PodocarpusRoundabout night={night} />
      <MarketWalk />
      <CampusSign
        position={[208.88, 3.28, -144.4]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.31}
        color="#fff6da"
      >
        SF
      </CampusSign>
      {/* Contoured raised granite pedestrian plaza cleanly carved around roundabout arc (top y=0.23) */}
      <mesh geometry={boxPlazaGeo} receiveShadow>
        <CampusSurface id="precast_stone_paving" repeat={[1, 1]} color="#c7c5be" />
      </mesh>
      {/* Rounded-corner stone-curbed manicured lawn east of MarketWalk (Video B 00:10–00:14) */}
      <mesh geometry={eastLawnCurbGeo} receiveShadow>
        <meshStandardMaterial color="#b4b2a8" roughness={0.84} />
      </mesh>
      <mesh geometry={eastLawnTurfGeo} receiveShadow>
        <CampusSurface id="grass_ground" repeat={[0.5, 0.5]} color="#6f8b46" />
      </mesh>

      {/* Iconic vertical yellow "BOX PLAZA" letters cleanly beside the tower square windows (zero overlap!) */}
      <CampusSign
        position={[239.95, 6.2, -116.5]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.78}
        color="#f0c82c"
        maxWidth={0.9}
        lineHeight={1.02}
      >
        {'B\nO\nX\nP\nL\nA\nZ\nA'}
      </CampusSign>
      <CampusSign
        position={[237.8, 6.2, -113.38]}
        rotation={[0, 0, 0]}
        fontSize={0.78}
        color="#f0c82c"
        maxWidth={0.9}
        lineHeight={1.02}
      >
        {'B\nO\nX\nP\nL\nA\nZ\nA'}
      </CampusSign>

      {/* Giant yellow "BOX PLAZA" seated cleanly at 2F container roofline spanning the breezeway (Real Photo!) */}
      <CampusSign
        position={[239.1, 7.85, -128.8]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={1.64}
        color="#f2cc32"
      >
        BOX PLAZA
      </CampusSign>
    </group>
  )
}
