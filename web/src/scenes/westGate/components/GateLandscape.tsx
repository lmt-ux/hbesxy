import { westLevel } from '../../../config/westGrade'
import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { arc, polar, sides, segments, fenceLines, galleryLines, treeRow } from '../gatePlan'
import { blueEdge, outerEdge } from '../roadPlan'
import type { Point } from '../../../config/sitePlan'

const silver = '#acb6bd',
  dark = '#303945',
  stone = '#e4dece',
  leaf = '#507632'
function fence(k: Kit, line: Point[]) {
  for (const [x, z, w, , yaw = 0] of segments(line, 0.35)) {
    k.slab([x, z, w + 0.05, 0.36, yaw], '#a09e96', 0.54, 0.54)
    for (const y of [0.66, 1.81]) k.slab([x, z, w + 0.05, 0.075, yaw], dark, y, 0.075)
    const count = Math.ceil(w / 0.24)
    for (let i = 0; i < count; i++) {
      const d = (i / count - 0.5) * w
      const a = x + Math.cos(yaw) * d,
        b = z - Math.sin(yaw) * d
      if (i === 0) {
        k.boxes.push([a, 1, b, 0.27, 2, 0.27, stone, yaw])
        k.slab([a, b, 0.36, 0.36, yaw], silver, 2.08, 0.09)
      } else k.boxes.push([a, 1.18, b, 0.036, 1.32, 0.036, dark, yaw])
    }
  }
}
function landscape(night: boolean) {
  const k = new Kit(() => 0)
  for (const line of fenceLines) fence(k, line)
  for (const line of galleryLines) {
    for (const [x, z, w, , yaw] of segments(line, 3.3)) {
      k.slab([x, z, w + 0.13, 3.25, yaw], stone, 3.52, 0.42)
      k.slab([x, z, w + 0.16, 3.42, yaw], silver, 3.62, 0.12)
      k.slab([x, z, w + 0.11, 2.87, yaw], '#99988e', 3.65, 0.04)
      k.slab([x, z, w + 0.15, 3.3, yaw], '#c7c4bc', 0.16, 0.16)
    }
    line.forEach(([x, z], i) => {
      if (i % 3) return
      k.boxes.push([x, 1.61, z, 0.64, 3.16, 0.64, stone])
      k.boxes.push([x, 0.35, z, 0.74, 0.45, 0.74, dark])
      k.boxes.push([x, 3.03, z, 0.91, 0.2, 0.91, '#cdc8b9'])
    })
  }
  for (const side of sides) {
    for (const [x, z, w, , yaw] of segments(arc(38.22, side * 0.309, side * 1.39, 40), 1)) {
      k.slab([x, z, w + 0.05, 1.29, yaw], stone, 0.64, 0.64)
      for (let i = -1; i <= 1; i++) {
        const u = (i * w) / 3
        k.foliage.push([
          x + u * Math.cos(yaw ?? 0),
          0.89 + 0.07 * Math.sin(z + i),
          z - u * Math.sin(yaw ?? 0),
          0.66,
          0.61,
          1.12,
          i === 1 ? '#476732' : leaf,
          yaw,
        ])
      }
    }
    for (const [x, z] of arc(38.35, side * 0.46, side * 1.32, 6)) k.tree(x, z, 1.57, true)
    for (const [x, z] of arc(33.94, side * 0.33, side * 1.44, 14)) {
      k.boxes.push([x, 0.44, z, 0.135, 0.65, 0.135, '#34312b'])
      for (const y of [0.42, 0.64]) k.boxes.push([x, y, z, 0.145, 0.08, 0.145, '#eab64f'])
    }
    for (const [x, z] of [
      polar(36, 0.6 * side),
      polar(36, 1.22 * side),
      [4, side * 17.85],
      [17.5, side * 24],
    ]) {
      k.boxes.push([x, 2.79, z, 0.135, 5.5, 0.135, silver])
      k.boxes.push([x - 0.56, 5.54, z, 1.22, 0.09, 0.12, silver])
      k.boxes.push([x - 1.15, 5.5, z, 0.72, 0.15, 0.31, night ? '#fff0b7' : dark])
    }
    // Continuous manicured green lawn strip with granite edging (reference image/150414/150427)
    k.turf.push([53.5, 0.14, side * 20.5, 63, 0.1, 4.2, '#658a3f'])
    k.slab([53.5, side * 18.35, 63, 0.18], '#c4c2b8', 0.24, 0.14)
    k.slab([53.5, side * 22.65, 63, 0.18], '#c4c2b8', 0.24, 0.14)
    for (const x of treeRow) {
      const z = side * 20.5
      // Whitewashed trunks with dark-green 3-leg stakes (per 150403/150427)
      for (const a of [0, 2.094, 4.189])
        k.boxes.push([
          x + 0.43 * Math.sin(a),
          1.19,
          z + 0.43 * Math.cos(a),
          0.056,
          0.056,
          2.15,
          '#196e55',
          a,
          1.19,
        ])
      k.cylinders.push([x, 0.99, z, 0.3, 1.32, 0.3, '#f0efe8'])
      k.cylinders.push([x, 1.66, z, 0.32, 0.11, 0.32, '#d4c236'])
    }
    // Granite bench slabs along inner edge (reference image/150427)
    for (const bx of [34, 54, 74]) {
      k.solid([bx, side * 18.18, 2.6, 0.56], westLevel + 0.12, 0.43)
      k.slab([bx, side * 18.18, 2.6, 0.56], '#9f9d95', 0.55, 0.1)
      k.boxes.push([bx - 0.95, 0.31, side * 18.18, 0.26, 0.38, 0.48, '#7d7b74'])
      k.boxes.push([bx + 0.95, 0.31, side * 18.18, 0.26, 0.38, 0.48, '#7d7b74'])
    }
    // Black square-lantern garden poles along outer walk (reference image)
    for (const lx of [32, 50, 68, 82]) {
      k.boxes.push([lx, 1.9, side * 22.35, 0.11, 3.6, 0.11, '#23272a'])
      k.boxes.push([lx, 3.78, side * 22.35, 0.32, 0.3, 0.32, '#efe4bc'])
      k.boxes.push([lx, 3.96, side * 22.35, 0.38, 0.08, 0.38, '#23272a'])
    }
    for (const [x, z] of arc(36.1, 0.452 * side, 0.673 * side, 5)) {
      k.foliage.push([x, 0.398, z, 0.27, 0.285, 0.27, '#bfc1b9'])
    }
    for (const x of [33, 57, 80]) k.slab([x, side * 17.5, 0.26, 0.32], '#afaead', 0.16, 0.09)
    k.slab([55.25, side * 17.48, 65.5, 0.19], '#b7b5aa', 0.165, 0.13)
    for (let i = -5; i <= 5; i++)
      k.foliage.push([4.04, 0.33, side * 14.63 + i * 0.46, 0.87, 0.68, 0.77, leaf, i])
  }
  for (const line of [blueEdge, outerEdge]) {
    for (const [x, z, w, , yaw] of segments(line, 0.23)) {
      if (z < -20 || (line === blueEdge && z > 20 && z < 25))
        k.slab([x, z, w + 0.035, 0.23, yaw], '#aaaead', 0.22, 0.22)
    }
  }
  return k
}

const steelBlue = '#274870'
function entry() {
  const k = new Kit(() => 0)
  // Central stone screen, clipping hedge and folded stainless accordion gate.
  k.slab([-1.24, 0, 0.68, 9.42], stone, 2.48, 2.36)
  k.slab([-1.24, 0, 0.82, 9.6], '#cfc9ba', 2.58, 0.11)
  for (let i = -4; i <= 4; i++) {
    k.boxes.push([-1.24, 1.34, i, 0.696, 2.3, 0.02, '#beb8a9'])
    k.boxes.push([-0.54, 0.59, i, 0.84, 0.92, 1.045, leaf])
  }
  for (const y of [0.88, 1.68]) k.boxes.push([-1.24, y, 0, 0.701, 0.019, 9.4, '#bdb8a9'])
  for (let i = -8; i <= 8; i++) {
    const z = i * 0.52
    for (const s of sides) k.boxes.push([-2.55 + 0.045 * s, 0.71, z, 0.07, 0.066, 0.99, silver, 0, s * 1.05])
    k.boxes.push([-2.54, 0.27, z, 0.33, 0.23, 0.16, dark])
    k.boxes.push([-2.55, 1.18, z, 0.16, 0.08, 0.47, '#d0b276'])
  }
  for (const s of sides) {
    for (const x of [-8.5, -5.55, -2.6])
      for (const z of [8.73, 11.57]) k.boxes.push([x, 1.26, s * z, 0.057, 2.39, 0.057, '#c4c8ce'])
    k.boxes.push([-2.55, 0.73, s * 4.55, 0.44, 1.16, 0.32, dark])
    k.boxes.push([-1.8, 0.75, s * 5.07, 0.41, 1.24, 0.32, steelBlue])
    k.boxes.push([-1.8, 2.48, s * 5.07, 0.1, 2.33, 0.1, silver])
    for (let j = 0; j < 4; j++) k.boxes.push([-1.8, 1.62 + j * 0.57, s * 5.07, 0.11, 0.24, 0.11, '#cb433c'])
    k.boxes.push([1.23, 1.08, s * 7.95, 0.16, 1.97, 0.16, dark])
    k.boxes.push([1.23, 1.98, s * 7.95, 0.45, 0.18, 0.21, '#edece4'])
  }
  return k
}
const checkpoint = entry()
export function GateLandscape({ night }: { night: boolean }) {
  const grounds = useMemo(() => landscape(night), [night])
  return (
    <>
      <SiteKit kit={checkpoint} />
      <SiteKit kit={grounds} />
    </>
  )
}
