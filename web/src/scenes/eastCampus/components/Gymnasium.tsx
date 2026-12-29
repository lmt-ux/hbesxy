import { terraceLift } from '../../../config/axisLevels'
import { gymPortal } from '../gymPortal'
import { useMemo } from 'react'
import * as THREE from 'three'
import { gym } from '../../../config/sitePlan'
import { terrainService } from '../../../service/terrainService'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'

const [x, z, w, d] = gym,
  front = z - d / 2
const limestone = '#e2ccad',
  trim = '#9c6551',
  frame = '#364453'
// Tiled skirt roof wrapping the flat roof terrace (reference image).
const roofBaseY = 17.02,
  roofRun = 4.8,
  roofRise = 4.6
export function hall(night: boolean) {
  const k = new Kit(),
    glass = night ? '#f4d295' : '#416580'
  // Single unified paving apron across the level Gymnasium north/east/west terrace (stops at south wall z = 101.0
  // so the recessed south entrance courtyard & concrete ramp at z = 101..104.5 sit cleanly below the west terrace)
  k.pave([x, 60.25, 73, 81.5], '#b8b7ae')
  k.slab(gym, limestone, 15.9, 17.1)
  // Stepped beige entablature over the facade: architrave band, frieze with dentils, projecting cornice.
  k.slab([x, z, w + 0.7, d + 0.7], '#e5d1b0', 16.12, 0.24)
  k.slab([x, z, w + 0.42, d + 0.42], '#d7c19f', 16.78, 0.68)
  k.slab([x, z, w + 1.45, d + 1.45], '#e6d3b2', 17.1, 0.34)
  for (let cx = x - w / 2 + 0.5; cx < x + w / 2; cx += 1.06) {
    k.boxes.push([cx, 16.56, z - d / 2 - 0.25, 0.34, 0.42, 0.18, '#dcc6a3'])
    k.boxes.push([cx, 16.56, z + d / 2 + 0.25, 0.34, 0.42, 0.18, '#dcc6a3'])
  }
  for (let cz = z - d / 2 + 0.5; cz < z + d / 2; cz += 1.06) {
    k.boxes.push([x - w / 2 - 0.25, 16.56, cz, 0.18, 0.42, 0.34, '#dcc6a3'])
    k.boxes.push([x + w / 2 + 0.25, 16.56, cz, 0.18, 0.42, 0.34, '#dcc6a3'])
  }
  // Flat roof deck and perimeter metal railing above the tiled skirt.
  const topW = w + 2.2 - roofRun * 2,
    topD = d + 2.2 - roofRun * 2,
    deckY = roofBaseY + roofRise + 0.04
  k.slab([x, z, topW + 0.5, topD + 0.5], '#585c5e', deckY, 0.16)
  for (let rx = x - topW / 2; rx <= x + topW / 2 + 0.01; rx += 2.35) {
    k.boxes.push([rx, deckY + 0.5, z - topD / 2, 0.07, 1.0, 0.07, '#c3c7c9'])
    k.boxes.push([rx, deckY + 0.5, z + topD / 2, 0.07, 1.0, 0.07, '#c3c7c9'])
  }
  for (let rz = z - topD / 2; rz <= z + topD / 2 + 0.01; rz += 2.35) {
    k.boxes.push([x - topW / 2, deckY + 0.5, rz, 0.07, 1.0, 0.07, '#c3c7c9'])
    k.boxes.push([x + topW / 2, deckY + 0.5, rz, 0.07, 1.0, 0.07, '#c3c7c9'])
  }
  for (const ry of [deckY + 1.0, deckY + 0.52]) {
    k.boxes.push([x, ry, z - topD / 2, topW, 0.055, 0.055, '#c3c7c9'])
    k.boxes.push([x, ry, z + topD / 2, topW, 0.055, 0.055, '#c3c7c9'])
    k.boxes.push([x - topW / 2, ry, z, 0.055, 0.055, topD, '#c3c7c9'])
    k.boxes.push([x + topW / 2, ry, z, 0.055, 0.055, topD, '#c3c7c9'])
  }
  for (const s of [-1, 1]) {
    const u = x + s * 23.6
    k.boxes.push([u, 7.72, front - 1.04, 6.8, 15.44, 2.32, limestone])
    k.slab([u, front - 1, 7.24, 2.75], '#b5a488', 15.56, 0.4)
    for (let i = -1.5; i <= 1.5; i++) {
      k.boxes.push(
        [u + i * 0.88, 5.02, front - 2.23, 0.43, 9.8, 0.21, frame],
        [u + i * 0.88, 12.23, front - 2.23, 0.43, 2.92, 0.21, glass],
      )
    }
    for (let j = 0; j < 4; j++) {
      const p = x + s * (8.38 + 3.35 * j)
      k.boxes.push([p, 7.41, front - 0.21, 2.62, 14.6, 0.42, glass])
      for (const dx of [-0.88, 0, 0.88]) k.boxes.push([p + dx, 7.42, front - 0.48, 0.07, 14.6, 0.11, frame])
      for (const y of [2.8, 7.3, 11.5, 13.5]) k.boxes.push([p, y, front - 0.47, 2.61, 0.11, 0.1, frame])
      // 1F dark-brown polished dry-hung granite base pier matching real Gymnasium photo
      k.boxes.push([p + s * 1.62, 2.48, front - 0.72, 1.02, 4.96, 1.76, '#4b3d35'])
      k.boxes.push([p + s * 1.62, 10.22, front - 0.69, 0.94, 10.4, 1.68, limestone])
    }
    for (const y of [5.2, 9.52, 14.43])
      k.boxes.push([x + s * 13.54, y, front - 0.92, 13.68, 0.65, 1.82, trim])
    if (s === -1) {
      const edge = x - w / 2
      for (const side of [-1, 1]) {
        const mid = z + side * 29,
          face = edge - 1.39
        k.walls.push([edge - 0.67, 7.94, mid, 1.44, 15.88, 8.02, limestone])
        for (let i = -1.5; i <= 1.5; i++) {
          const wz = mid + i * 1.11
          k.boxes.push([face, 13.45, wz, 0.09, 2.42, 0.6, frame])
          k.glass.push([face - 0.055, 13.45, wz, 0.04, 2.28, 0.48, night ? '#f4d295' : '#3f647e'])
          for (const y of [12.7, 14.2]) k.boxes.push([face - 0.08, y, wz, 0.05, 0.06, 0.56, frame])
          k.boxes.push([face, 8.55, wz, 0.09, 4.0, 0.6, frame])
          k.glass.push([face - 0.055, 8.55, wz, 0.04, 3.86, 0.48, night ? '#f4d295' : '#3f647e'])
          for (const y of [7.0, 8.0, 9.0, 10.0]) k.boxes.push([face - 0.08, y, wz, 0.05, 0.06, 0.56, frame])
        }
        // Ground-floor 3-pane glazed entrance, wall-mounted AC and corner louver screen.
        k.boxes.push([face, 1.78, mid, 0.1, 3.06, 4.3, frame])
        k.glass.push([face - 0.06, 1.78, mid, 0.04, 2.9, 4.06, night ? '#f4d295' : '#2f444c'])
        for (const u of [-0.68, 0.68]) k.boxes.push([face - 0.09, 1.78, mid + u, 0.05, 2.94, 0.08, frame])
        k.boxes.push([face - 0.09, 2.86, mid, 0.05, 0.07, 4.2, frame])
        k.boxes.push([face - 0.08, 0.24, mid, 0.12, 0.1, 4.44, '#3b3f3f'])
        k.boxes.push([edge - 1.72, 0.62, mid + 3.25, 0.46, 0.92, 0.72, '#d9d7cf'])
        k.boxes.push([edge - 1.96, 0.62, mid + 3.25, 0.02, 0.72, 0.6, '#51585b'])
        k.boxes.push([edge - 1.72, 0.1, mid + 3.25, 0.52, 0.12, 0.78, '#b9b8b0'])
        k.boxes.push([face - 0.02, 12.1, mid + 3.42, 0.14, 4.6, 0.62, '#3b3f42'])
        for (let j = 0; j < 9; j++)
          k.boxes.push([face - 0.1, 10.1 + j * 0.5, mid + 3.42, 0.06, 0.22, 0.56, '#5d6264'])
      }
      for (let j = 0; j < 10; j++) {
        const mid = z - 22.5 + j * 5
        k.glass.push(
          [edge - 0.14, 1.8, mid, 0.16, 3.42, 3.06, night ? '#f4d295' : '#2f444c'],
          [edge - 0.1, 9.39, mid, 0.23, 8.94, 4.22, glass],
        )
        for (let i = -2; i <= 2; i++)
          k.boxes.push([edge - 0.25, 9.39, mid + i * 0.84, 0.11, 8.94, 0.067, frame])
        for (const y of [7.62, 10.61, 13.21])
          k.boxes.push([edge - 0.26, y, mid, 0.12, 0.087, 4.26, frame])
        // Ground-floor centred entrance: black-framed glazed doors with beige jambs.
        for (const u of [-1.48, 1.48, -0.5, 0.5])
          k.boxes.push([edge - 0.26, 1.8, mid + u, 0.1, 3.46, 0.085, frame])
        for (const y of [0.12, 2.78, 3.49])
          k.boxes.push([edge - 0.26, y, mid, 0.1, 0.09, 3.06, frame])
        for (const hx of [-0.12, 0.12])
          k.boxes.push([edge - 0.31, 1.5, mid + hx, 0.045, 0.62, 0.05, '#d8dee2'])
        for (let i = -7; i <= 7; i++) {
          const u = i * 0.302,
            h = 14.57 - 0.19 * u * u
          k.glass.push([edge - 0.11, (h + 13.42) / 2, mid + u, 0.16, h - 13.42, 0.31, glass])
          k.boxes.push([
            edge - 0.38,
            h,
            mid + u,
            0.69,
            i === 0 ? 0.81 : 0.46,
            0.36,
            i === 0 ? '#bb9270' : trim,
            0,
            0.38 * u,
          ])
        }
        k.boxes.push(
          [edge - 0.42, 7.65, mid + 2.5, 0.91, 15.3, 0.77, limestone],
          [edge - 0.53, 2.31, mid + 2.5, 1.15, 4.59, 0.99, '#56423a'],
          [edge - 0.51, 4.77, mid, 1.06, 0.37, 5.03, trim],
        )
      }
    } else {
      for (let j = -4; j <= 4; j++) {
        const u = x + s * (w / 2 + 0.07),
          v = z + 7.18 * j
        k.boxes.push([u, 7.68, v, 0.22, 12.17, 5.74, glass])
        for (let i = -2; i <= 2; i++) k.boxes.push([u + s * 0.14, 7.68, v + i, 0.12, 12.16, 0.075, frame])
        for (const y of [5.1, 9.51, 13.62]) k.boxes.push([u + s * 0.23, y, v, 0.45, 0.53, 6.17, trim])
        k.boxes.push([u + s * 0.16, 7.8, v + 3.42, 0.91, 15.5, 1.25, limestone])
      }
      // Refined Gymnasium south facade facing the z = 109 road (video 3 00:02–00:12):
      // central projecting pavilion with grand arched mullioned window + terracotta surround,
      // recessed dark-stone 1F colonnade bays, glazed south doors & flanking pilaster colonnades.
      if (s === 1) {
        const back = z + d / 2
        // Projecting central pavilion framing the grand arched window (x = 434 ± 6.4)
        k.walls.push([x, 8.15, back + 0.45, 12.8, 16.3, 1.1, limestone])
        k.slab([x, back + 0.55, 13.4, 1.35], '#d9c5a4', 16.5, 0.45)
        // Grand recessed arched window with terracotta lintel & 4 clerestory transom slots (video 3 00:03–00:05)
        k.boxes.push([x, 10.6, back + 0.92, 6.8, 5.6, 0.34, trim])
        k.glass.push([x, 10.1, back + 1.04, 5.8, 4.4, 0.14, glass])
        for (let i = -3; i <= 3; i++) {
          const mx = x + i * 0.82
          k.boxes.push([mx, 10.1, back + 1.12, 0.08, 4.45, 0.12, frame])
        }
        for (const hy of [8.7, 10.1, 11.4]) k.boxes.push([x, hy, back + 1.12, 5.85, 0.08, 0.12, frame])
        // Curved stepped arch hood over the central window
        for (let i = -6; i <= 6; i++) {
          const u = i * 0.48
          const ah = 12.68 - 0.068 * u * u
          k.boxes.push([x + u, ah, back + 1.12, 0.54, 0.42, 0.24, trim, 0, 0, -0.14 * u])
        }
        for (let i = -1.5; i <= 1.5; i++) {
          k.boxes.push([x + i * 1.35, 13.42, back + 1.02, 0.95, 0.72, 0.22, '#4a3d38'])
          k.glass.push([x + i * 1.35, 13.42, back + 1.1, 0.75, 0.56, 0.08, glass])
        }
        // Video 9521d41d… 0.6–3.8 s: south entrance is a broad rectangular
        // charcoal glazed opening in pale limestone, not three brown door
        // bays beneath a red lintel. The raised grey aluminium vestibule
        // sits in the middle of that opening. Keep the existing pavilion
        // shell and north portal untouched. All new parts stop at z=103.02.
        const sill=1.22-terraceLift, apertureW=6.82, apertureH=4.85
        const baseZ=back+1.017, middleY=sill+apertureH/2
        const stone=['#ded5bc','#e0d8c0','#dcd3b9','#d9d1b7']
        const charcoal='#35434c', silver='#929da0'
        // A dark setback bed beneath the separate panes prevents pale wall
        // from leaking through the doors or a mullion gap.
        k.boxes.push([x,middleY,baseZ,apertureW+.07,apertureH+.04,.055,'#28343a'])
        const outerPane=night?'#d7bd8e':'#2e4147'
        const cols=7,pw=apertureW/cols
        const transomY=sill+2.94
        for(let i=0;i<cols;i++){
          const cx=x-apertureW/2+(i+.5)*pw
          k.glass.push([cx,sill+1.47,baseZ+.042,pw-.065,2.90,.029,outerPane])
          k.glass.push([cx,(transomY+sill+apertureH)/2,baseZ+.042,pw-.065,apertureH-2.98,.029,outerPane])
        }
        for(let i=0;i<=cols;i++)
          k.boxes.push([x-apertureW/2+i*pw,middleY,baseZ+.076,.052,apertureH,.058,charcoal])
        for(const y of [sill+.025,transomY,sill+apertureH-.025])
          k.boxes.push([x,y,baseZ+.079,apertureW,.053,.052,charcoal])
        // Thin, individually-jointed pale limestone cladding at the
        // entrance jambs and header, matching the stone panels in the clip.
        const surroundZ=baseZ+.08,sideWidth=(12.8-apertureW)/2
        for(const side of [-1,1]){
          const jambX=x+side*(apertureW/2+sideWidth/2)
          for(let row=0;row<6;row++){
            for(let col=0;col<3;col++){
              const u=jambX-sideWidth/2+(col+.5)*sideWidth/3
              const vy=sill+(row+.5)*apertureH/6
              k.boxes.push([u,vy,surroundZ,sideWidth/3-.010,apertureH/6-.011,.112,stone[(row*2+col+3)%stone.length]])
            }
          }
        }
        for(let col=0;col<10;col++){
          const cx=x-6.4+(col+.5)*1.28
          k.boxes.push([cx,sill+apertureH+.39,surroundZ,1.266,.768,.112,stone[col%4]])
        }
        // The metal portal has two substantial tapered-looking jambs and a
        // low flat thin glazed hood (reference 0.6s). Door leaves are inset.
        const vestW=4.75,doorH=2.84,doorY=sill+.025+doorH/2
        const doorZ=back+1.72,postZ=back+1.91,roofZ=back+1.505
        const topY=sill+.025+doorH
        for(const side of [-1,1]){
          const jx=x+side*(vestW/2-.117)
          k.boxes.push([jx,sill+doorH/2,postZ,.234,doorH,.18,silver])
          k.boxes.push([jx,sill+doorH/2,back+1.45,.234,doorH,.79,'#a0aaab'])
          k.boxes.push([jx,sill+1.27,postZ+.095,.232,.018,.016,'#68787d'])
          k.boxes.push([jx,topY-.06,postZ+.097,.24,.046,.018,'#c2c7c5'])
        }
        k.boxes.push([x,topY+.065,roofZ,vestW+.37,.13,1.018,'#98a3a7'])
        k.glass.push([x,topY+.137,roofZ,vestW+.18,.028,.85,'#adbec3'])
        k.boxes.push([x,topY+.055,back+1.998,vestW+.45,.102,.04,'#aeb8bb'])
        // Four individually framed lower glass leaves, brushed-metal rails,
        // horizontal frosted safety stripes and stainless pull handles.
        const leafCount=4,inner=vestW-.54,leafW=inner/leafCount
        for(let i=0;i<leafCount;i++){
          const u=x-inner/2+(i+.5)*leafW
          k.boxes.push([u,doorY,doorZ,leafW-.018,doorH-.035,.062,'#29373d'])
          k.glass.push([u,doorY+.06,doorZ+.044,leafW-.14,doorH-.20,.035,night?'#d4b987':'#34474d'])
          for(const side of [-1,1])k.boxes.push([u+side*(leafW/2-.037),doorY,doorZ+.073,.067,doorH-.025,.047,charcoal])
          for(const y of [sill+.08,topY-.055,sill+1.38])
            k.boxes.push([u,y,doorZ+.07,leafW-.045,.054,.044,charcoal])
          for(let j=0;j<5;j++)
            k.boxes.push([u,sill+.64+j*.086,doorZ+.068,leafW-.145,.027,.012,'#a4adae'])
          k.boxes.push([u,sill+.13,doorZ+.066,leafW-.15,.16,.020,'#657477'])
        }
        for(const side of [-1,1]){
          k.boxes.push([x+side*.14,sill+1.16,doorZ+.125,.041,.47,.051,'#c8cdcc'])
          for(const y of [sill+.93,sill+1.39])
            k.boxes.push([x+side*.14,y,doorZ+.10,.030,.045,.055,'#b1baba'])
        }
        k.boxes.push([x,sill+.012,back+1.66,vestW+.08,.025,.69,'#b5b5af'])
        // Tiny white prohibition plaque on the west stone jamb (symbol only,
        // the text under it is not legible in the supplied reference).
        const plaqueX=x-apertureW/2-.66,plaqueY=sill+1.58,plaqueZ=surroundZ+.066
        k.boxes.push([plaqueX,plaqueY,plaqueZ,.29,.38,.020,'#e9e9e2'])
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6
          k.boxes.push([plaqueX+.077*Math.cos(a),plaqueY+.054+.077*Math.sin(a),plaqueZ+.014,
            .044,.015,.009,'#a64d43',0,0,a+Math.PI/2])
        }
        k.boxes.push([plaqueX,plaqueY+.054,plaqueZ+.018,.159,.019,.010,'#a64d43',0,0,-.65])
        k.boxes.push([plaqueX,plaqueY-.10,plaqueZ+.015,.21,.012,.008,'#6d7778'])
        // Flanking east & west wings: classical colonnade bays, dark 1F bases extending down to meet sloped south grade
        for (const side of [-1, 1] as const) {
          for (let b = 0; b < 3; b++) {
            const bx = x + side * (10.2 + b * 5.4)
            // The photographed east wing uses cooler charcoal granite
            // cladding, slab seams and tall narrow glazed openings. Leave
            // the western wing exactly as it was.
            if(side===1){
              const low=Math.min(sill,terrainService.getHeight(bx,back+.34)-terraceLift)-.11
              const top=4.48,mid=(low+top)/2
              k.boxes.push([bx,mid,back+.082,4.62,top-low,.33,'#54545a'])
              const clearW=2.08,clearH=top-low-.28,cy=(top+low)/2-.03
              k.glass.push([bx,cy,back+.278,clearW,clearH,.08,night?'#e3c18c':'#2e4047'])
              for(const dx of [-clearW/2,clearW/2,0])k.boxes.push([bx+dx,cy,back+.335,.061,clearH,.064,'#414b50'])
              for(const y of [low+.16,low+clearH*.53,top-.11])k.boxes.push([bx,y,back+.335,clearW+.06,.045,.052,'#414b50'])
              // Lightly jointed granite flanking the dark window, visible
              // from the camera's eastward pan at 2–4 s.
              for(const dir of [-1,1]){
                const px=bx+dir*1.72
                for(let j=0;j<5;j++){
                  const h=(top-low)/5
                  k.boxes.push([px,low+(j+.5)*h,back+.27,1.21,h-.010,.08,
                    ['#626066','#5b595f','#646269'][(j+b+4)%3]])
                }
              }
            }else{
              k.boxes.push([bx, 1.85, back + 0.08, 4.6, 5.4, 0.34, '#4a3e38'])
              k.glass.push([bx, 1.65, back + 0.26, 3.2, 4.4, 0.12, night ? '#f4d295' : '#2c414d'])
              k.boxes.push([bx, 4.95, back + 0.38, 5.4, 0.52, 0.76, trim])
            }
            // Upper multi-pane windows framed between limestone pilasters
            k.glass.push([bx, 10.2, back + 0.18, 3.5, 8.6, 0.16, glass])
            for (const mx of [-0.95, 0, 0.95]) k.boxes.push([bx + mx, 10.2, back + 0.28, 0.08, 8.6, 0.1, frame])
            for (const my of [7.6, 10.2, 12.8]) k.boxes.push([bx, my, back + 0.28, 3.55, 0.1, 0.1, frame])
            k.boxes.push([bx, 9.6, back + 0.32, 5.4, 0.44, 0.52, trim])
            // East wing lower stone is charcoal granite, with the pale
            // upper pilaster beginning directly above the reddish fascia.
            if(side===1){
              const px=bx+2.65,low=Math.min(sill,terrainService.getHeight(px,back+.75)-terraceLift)-.11
              const h=4.48-low
              k.boxes.push([px,(low+4.48)/2,back+.36,1.15,h,.85,'#626066'])
              for(let j=1;j<5;j++)k.boxes.push([px,low+j*h/5,back+.794,1.14,.010,.015,'#494b50'])
              k.boxes.push([px,(4.48+15.90)/2,back+.36,1.15,15.90-4.48,.85,limestone])
            }else k.boxes.push([bx + side * 2.65, 7.55, back + 0.36, 1.15, 16.7, 0.85, limestone])
          }
          // Continuous muted terracotta double cornice above the entire
          // photographed east ground-floor opening, rather than isolated
          // protruding strips between each pier.
          if(side===1){
            const from=x+6.4,to=x+23.7,c=(from+to)/2,len=to-from
            k.boxes.push([c,4.67,back+.45,len,.40,.80,'#9f7168'])
            k.boxes.push([c,4.91,back+.54,len+.14,.15,.96,'#b08478'])
            k.boxes.push([c,4.55,back+.58,len+.10,.14,.98,'#9b6d62'])
          }
          // Outer corner pier with 4 tall vertical slit windows (video 3 00:04 & 00:12)
          const cx = x + side * 24.4
          k.boxes.push([cx, 7.55, back + 0.32, 4.4, 16.7, 0.82, limestone])
          for (let sl = -1.5; sl <= 1.5; sl++) {
            k.boxes.push([cx + sl * 0.62, 10.6, back + 0.74, 0.24, 5.2, 0.14, frame])
            k.glass.push([cx + sl * 0.62, 10.6, back + 0.79, 0.16, 4.95, 0.06, glass])
          }
        }
      }
      k.row([x + s * (w / 2 + 5), 48], [x + s * (w / 2 + 5), 96], 7, 2)
    }
    k.boxes.push([x + s * 5.26, 8.59, front - 1.89, 2.42, 17.18, 3.8, limestone])
    k.slab([x + s * 8.3, front - 2.3, 3.2, 2.9], '#bbb1a2', 0.57, 0.47)
    k.foliage.push([x + s * 8.3, 1.07, front - 2.3, 1.66, 0.95, 1.33, '#557336'])
  }
  k.boxes.push([x, 8.4, front - 0.63, 8.4, 16.6, 1.28, glass])
  for (const y of [2.38, 3, 7.5, 10.25, 12.21]) k.boxes.push([x, y, front - 1.37, 8.4, 0.08, 0.21, frame])
  for (let i = -3; i <= 3; i++) k.boxes.push([x + i, 7.34, front - 1.35, 0.083, 14.6, 0.18, frame])
  // Vertical brushed-stainless foyer double-door pull handles
  for (const hx of [-1.08, -0.86, 0.86, 1.08]) {
    k.boxes.push([x + hx, 1.32, front - 1.48, 0.04, 0.86, 0.06, '#d8dee2'])
  }
  // Cantilevered dark-steel glass entrance vestibule canopy over foyer sliding doors
  k.boxes.push([x, 3.12, front - 2.38, 4.9, 0.14, 1.9, '#2e3842'])
  k.glass.push([x, 3.18, front - 2.38, 4.65, 0.06, 1.72, '#86a9bf'])
  for (const vx of [-2.25, 2.25]) {
    k.boxes.push([x + vx, 1.56, front - 3.22, 0.12, 3.12, 0.12, '#35404b'])
  }
  // 6 small square recessed clerestory windows directly above the grand central arch
  for (let i = 0; i < 6; i++) {
    const cx = x + (i - 2.5) * 1.24
    k.boxes.push([cx, 12.88, front - 2.24, 0.88, 0.92, 0.24, '#3a4652'])
    k.glass.push([cx, 12.88, front - 2.15, 0.72, 0.76, 0.1, glass])
  }
  // Stepped entrance portal cornice, parapet coping & warm underside downlights
  k.slab([x, front - 1.69, 8.26, 3.42], limestone, 6.14, 1.25)
  for (const lx of [-2.8, -0.95, 0.95, 2.8]) {
    ;(night ? k.lit : k.boxes).push([x + lx, 4.86, front - 2.3, 0.36, 0.05, 0.36, night ? '#ffe3a8' : '#e6dcc5'])
  }
  k.slab([x, front - 1.76, 8.32, 3.52], trim, 13.6, 0.51)
  k.slab([x, front - 1.89, 12.97, 3.82], limestone, 17.2, 3.58)
  k.slab([x, front - 1.89, 13.39, 4.23], '#ab9c8e', 17.53, 0.4)
  k.slab([x, front - 1.89, 13.72, 4.46], '#5c554e', 17.74, 0.16)
  // 屋脊与戗脊由统一学校风格 PitchedRoof 生成（圆角截面 + 曲坡贴合），此处不再重复添加。
  return k
}
function lettering() {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 192
  const g = c.getContext('2d')!
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#353738'
  g.font = 'bold 133px KaiTi, STKaiti, serif'
  Array.from('体育馆').forEach((t, i) => g.fillText(t, 153 + i * 231, 99))
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}
export function Gymnasium({ night }: { night: boolean }) {
  const { lintel, molding } = useMemo(gymPortal, [])
  const kit = useMemo(() => hall(night), [night])
  const map = useMemo(lettering, [])
  return (
    <group>
      <group position={[0, terraceLift, 0]}>
        <SiteKit kit={kit} />
        <mesh geometry={lintel} position={[x, 0, front - 2.26]} castShadow receiveShadow>
          <meshStandardMaterial color="#995f4c" roughness={0.86} />
        </mesh>
        <mesh geometry={molding} position={[x, 0, front - 3.24]} castShadow>
          <meshStandardMaterial color="#bb8269" roughness={0.81} />
        </mesh>
        <PitchedRoof
          x={x}
          z={z}
          w={w + 2.2}
          d={d + 2.2}
          rise={roofRise}
          run={roofRun}
          y={roofBaseY}
          color="#2c4560"
          upturn={0.55}
        />
        <mesh position={[x, 15.44, front - 3.85]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[6.21, 1.95]} />
          <meshBasicMaterial map={map} transparent alphaTest={0.2} />
        </mesh>
      </group>
    </group>
  )
}
