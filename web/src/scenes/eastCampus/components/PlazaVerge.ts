import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { arcadeLane, arcadeY, shoreGrade } from '../../../config/axisLevels'
import type { Kit } from '../../../engine/components/SiteKit'
import type { Streetscape } from '../../../engine/components/Streetscape'
import { plazaSeatXs, plazaSeatZ } from '../plazaVergePlan'

const { crest, toe, y: laneY } = arcadeLane
const left = 366, right = 444
const metal = '#34393c', stone = '#979997'
const mix = (x: number) => Math.sin(x * 37.414 + 2.3) * 0.5 + 0.5

// Stone seat faces are split chiseled granite, not uniform white concrete. A shared
// triangulated relief provides actual irregular surface depth as well as mortar seams.
function graniteSeatRelief() {
  const xyz:number[]=[], rgb:number[]=[], idx:number[]=[]
  const color=new Color()
  const palette=['#656861','#797c73','#777a76','#868a81','#5f635d','#8b8d84']
  function put(x:number,y:number,z:number,col:string,light:number) {
    color.set(col);xyz.push(x,y,z);rgb.push(color.r*light,color.g*light,color.b*light)
    return xyz.length/3-1
  }
  function face(x:number,z:number,dx:number,dz:number,nx:number,nz:number,len:number,seed:number) {
    const h=.35,base=arcadeY+.018,rows=3
    for(let row=0;row<rows;row++) {
      let u=-len/2;let i=0
      while(u<len/2-.009) {
        const next=Math.min(len/2,u+.17+.19*mix(seed+row*7+i*13));const mid=(u+next)/2
        const yy=base+(row+.5)*h/rows;const low=base+row*h/rows+.008,high=base+(row+1)*h/rows-.008
        const left=u+.008,right=next-.008;const c=palette[Math.floor(mix(seed+i*7.6+row*8.22)*palette.length)%palette.length]
        if(right>left+.025) {
          const jag=(k:number)=>.018*(mix(seed+row*53+i*11+k*1.7)-.5);const coords=[[left,low+.012+jag(1)],[left+(right-left)*(.19+jag(2)*3),low+jag(3)],[right-(right-left)*(.20+jag(4)*3),low+.008+jag(5)],[right,low+.035+jag(6)],[right,high-.025+jag(7)],[right-(right-left)*.21,high+jag(8)],[left+(right-left)*.18,high-.004+jag(9)],[left,high-.024+jag(10)]]
          const v=coords.map(([along,py],k)=>put(x+dx*along+nx*(.012+.008*mix(seed+i+k)),py,z+dz*along+nz*(.012+.008*mix(seed+i+k)),c,.72+.46*mix(seed+row*17+i*9+k)))
          const q=put(x+dx*mid+nx*(.037+.022*mix(seed+i*13)),yy,z+dz*mid+nz*(.037+.022*mix(seed+i*13)),c,1.07)
          v.forEach((a,k)=>idx.push(q,a,v[(k+1)%v.length]))
        }
        u=next;i++
      }
    }
  }
  for(const x of plazaSeatXs) for(const sign of [-1,1]) {
    const z=plazaSeatZ+sign*1.27,w=3.18,d=.45
    for(const side of [-1,1]) {
      face(x,z+side*d/2,1,0,0,side,w,x+sign*17+side*4)
      face(x+side*w/2,z,0,1,side,0,d,x+sign*23+side*7)
    }
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(xyz,3));geo.setAttribute('color',new Float32BufferAttribute(rgb,3));geo.setIndex(idx);const faceted=geo.toNonIndexed();faceted.computeVertexNormals();geo.dispose();return faceted
}

// The pruned trees leave the cars and windows visible from the upper path.
function avenueTree(detail: Streetscape, x: number, z: number, inBed = false) {
  const y = inBed ? arcadeY + .058 : shoreGrade(x, z)
  const bark = '#564a3f'
  detail.stem([x, y - 0.13, z], [x + 0.04, y + 1.18, z], inBed ? .176 : .139, inBed ? .13 : .105, '#ecebdd', 11)
  detail.stem([x + 0.04, y + 1.17, z], [x, y + 1.64, z], inBed ? .132 : .108, inBed ? .102 : .092, bark, 10)
  for (let j = 0; j < 5; j++) {
    const a = x + j * 2.4
    const u = x + Math.cos(a) * (inBed ? .78 : .59), v = z + Math.sin(a) * (inBed ? .78 : .59)
    const h = y + 2.16 + (inBed ? .46 : 0) + 0.34 * mix(a)
    detail.stem([x, y + 1.36 + j * 0.047, z], [u, h, v], 0.078, 0.048, bark)
    for (const sign of [-1, 1]) {
      const b = a + sign * 0.5, r = 0.43 + 0.47 * mix(b * 2)
      const sx = u + Math.cos(b) * r, sz = v + Math.sin(b) * r
      const sy = h + 0.65 + mix(u + sign)
      detail.stem([u, h, v], [sx, sy, sz], 0.051, 0.023, bark)
      for (let m = -1; m <= 1; m++) {
        const yaw = b + m * 1.1, len = 0.32 + mix(yaw) * 0.4
        const tx = sx + Math.cos(yaw) * len, ty = sy + 0.51 + 0.48 * mix(sx + m), tz = sz + Math.sin(yaw) * len
        detail.stem([sx, sy, sz], [tx, ty, tz], 0.024, 0.012, bark, 5)
        for (const fork of [-1, 1]) {
          const theta = yaw + fork * (0.42 + 0.47 * mix(tx))
          detail.stem([tx, ty, tz], [tx + Math.cos(theta) * 0.3, ty + 0.22 + mix(tz) * 0.26,
            tz + Math.sin(theta) * 0.3], 0.012, 0.003, '#685b4d', 4)
        }
      }
    }
  }
}

function sortingBin(k: Kit, x: number) {
  const z = crest + 0.41, y = arcadeY + 0.008
  k.slab([x, z, 1.16, 0.51], '#d9b23d', y + 0.012, 0.012)
  k.boxes.push([x, y + 0.54, z, 1.09, 1.07, 0.46, '#82898b'])
  for (const side of [-1, 1]) {
    const u = x + side * 0.264
    k.boxes.push([u, y + 0.446, z + 0.24, 0.494, 0.79, 0.028, '#bdc3c4'])
    k.boxes.push([u, y + 0.936, z + 0.233, 0.46, 0.154, 0.021, '#252a2b'])
    k.boxes.push([x + side * 0.073, y + 0.7, z + 0.26, 0.024, 0.108, 0.02, metal])
    k.boxes.push([x + side * 0.49, y + 1.124, z, 0.034, 0.15, 0.39, '#515a5b'])
  }
  k.boxes.push([x, y + 1.2, z, 1.13, 0.04, 0.49, '#b8bebe'])
  k.cylinders.push([x, y + 1.228, z, 0.21, 0.036, 0.21, metal])
}

export function buildPlazaVerge(k: Kit, detail: Streetscape, upper: { x: number; half: number }) {
  const west = upper.x - upper.half - 0.29
  // Continuous triple slot along the crest, with access covers and a flush grate at the stair.
  k.slab([(left + right) / 2, crest + 0.195, right - left, 0.39], stone, arcadeY + 0.008, 0.05)
  for (const dz of [0.036, 0.066, 0.096])
    k.slab([(left + right) / 2, crest + dz, right - left, 0.013], metal, arcadeY + 0.012, 0.012)
  for (let u = left; u < right; u += 1.04)
    k.slab([u, crest + 0.249, 0.009, 0.28], '#686864', arcadeY + 0.011, 0.018)
  for (const x of [371, 379.5, 388.2, 395.1, 406.1, 415.3, 425, 434]) {
    k.slab([x, crest + 0.177, 0.41, 0.18], metal, arcadeY + 0.013, 0.012)
    k.slab([x, crest + 0.177, 0.39, 0.16], '#aaaead', arcadeY + 0.016, 0.014)
    for (const d of [-0.16, 0.16]) k.disk(x + d, crest + 0.18, 0.009, arcadeY + 0.018, metal)
  }
  for (const x of [372.4, 381.52, 393.8, 405.6, 416.1, 428.8, 439.5]) {
    const z = crest - 0.85
    detail.lamp(x, shoreGrade(x, z), z, 3.47)
  }
  for (const x of [376.8, 394.1, 420.8]) {
    const z = crest - 0.81, h = shoreGrade(x, z)
    detail.stem([x, h - 0.1, z], [x, h + 0.27, z], 0.114, 0.088, '#354844', 12)
    k.cylinders.push([x, h + 0.28, z, 0.173, 0.026, 0.173, '#a4baac'])
    detail.stem([x - 0.13, h + 0.097, z], [x, h + 0.097, z], 0.031, 0.031, '#c1bd9c')
  }
  for (const x of [371.5, 380.23, 412.45, 430.5]) avenueTree(detail, x, -21.72 + mix(x) * 0.39)
  for (const x of [373.8, 382.6, 392.5, 406.8, 416.7, 426.2]) {
    k.slab([x, toe - 0.3, 0.59, 0.37], '#424644', laneY + 0.008, 0.026)
    for (let j = -4; j <= 4; j++)
      k.slab([x + j * 0.065, toe - 0.3, 0.026, 0.37], '#929594', laneY + 0.012, 0.012)
  }
  sortingBin(k, west - 8.0)

  // Widen the three surveyed tree beds, leave low open ends and real soil/turf
  // between the parallel dark sawn-stone benches. The seat coping is pale gray.
  for (const x of plazaSeatXs) {
    const z=plazaSeatZ
    k.slab([x,z,3.28,2.91],'#544e3b',arcadeY+.041,.045)
    k.turf.push([x,arcadeY+.037,z,3.04,.036,2.30,'#827e4f'])
    k.disk(x,z,.51,arcadeY+.060,'#817259',.39)
    for(const s of [-1,1]) {
      // Short open sides are flush slim stone kerbs, not raised sitting walls.
      k.slab([x+s*1.60,z,.15,2.11],'#a4a59f',arcadeY+.11,.115)
      const bz=z+s*1.27
      k.slab([x,bz,3.18,.45],'#595d56',arcadeY+.376,.376)
      for(let j=0;j<3;j++)k.slab([x+(j-1)*1.09,bz,1.085,.53],j===1?'#bfc2bc':'#c8c9c1',arcadeY+.434,.060)
      // Low adjustable ground spots inside the planting area, seen in the clip.
      k.boxes.push([x+s*.83,arcadeY+.105,z+s*.54,.13,.085,.19,'#373a34',0,s*.25])
      k.boxes.push([x+s*.83,arcadeY+.146,z+s*.54,.103,.018,.155,'#8d9184',0,s*.25])
    }
    avenueTree(detail,x,z,true)
  }

  // Pale decorative rocks and pockets of planting follow the toes of the folded brickwork.
  for (let i = 0; i < 4; i++) {
    const x = 372.06 + i * 7.5
    for (let j = -6; j <= 6; j++) {
      const u = x + 0.284 * j, z = -15.77 + 0.024 * j * j + 0.051 * mix(u)
      const r = 0.28 + 0.17 * mix(u + 4)
      k.stones.push([u, arcadeY + r * 0.28, z, r, 0.72 * r, 0.91 * r,
        j % 2 ? '#d9d8cd' : '#bfc1b8', u])
      k.foliage.push([u, arcadeY + 0.16, z + 0.25, 0.39, 0.36 + 0.13 * mix(z), 0.44,
        j % 3 ? '#5d713c' : '#768448', u * 2])
    }
  }
  return graniteSeatRelief()
}
