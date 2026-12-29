import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { annexes, library, shore } from '../../../config/axisLevels'

import { fitLibraryWing, galleryLift } from './libraryLevels'

const wings = annexes.filter(([, z]) => z < 0)
function assemble(night: boolean) {
  const k = new Kit()
  const frame = '#252b31'
  const galleryHeight = library.y - library.base
  for (let i = -16; i <= 16; i++) {
    const x = 256 + i * 1.18
    const light = night && i % 5 === 0
    ;(light ? k.lit : k.glass).push([
      x,
      galleryHeight / 2,
      -28.06,
      1.18,
      galleryHeight,
      0.12,
      light ? '#a6b8b1' : '#334654',
    ])
    k.boxes.push([x + 0.58, galleryHeight / 2, -28.16, 0.08, galleryHeight, 0.12, frame])
  }
  k.slab([256, -28.16, 39.6, 0.65], frame, galleryHeight + 0.08, 0.24)
  k.slab([256, -28.15, 39.6, 0.19], frame, 3.09, 0.125)
  return k
}
function annexKit(night: boolean) {
  const k = new Kit(),
    frame = '#252b31'
  for (const [cx, z] of wings) {
    k.boxes.push([cx, 5.43, z, 15.86, 10.86, 15.86, frame])
    for (let f = 0; f < 4; f++) {
      const s = f % 2 ? -1 : 1,
        side = f < 2,
        entry = side && (cx - 256) * s < 0
      function part(
        batch: Kit['boxes'],
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        color: string,
      ) {
        batch.push(side ? [cx + s * v, y, z + u, d, h, w, color] : [cx + u, y, z + s * v, w, h, d, color])
      }
      // The inward face of the west annex is built from the report hall survey.
      if (cx === 235 && !side && s === 1) continue
      const stone = night && cx !== 235 ? k.lit : k.walls
      const honey = night && cx !== 235 ? (side ? '#d9a568' : '#b87a40') : '#e4d8c1'
      for (const y of [4.23, 10.53]) part(stone, 0, y, 8, 16.52, 0.66, 0.52, honey)
      for (let j = -6; j <= 6; j++) {
        const u = j * 1.2
        part(stone, u, 7.38, 8, 0.62, 5.66, 0.51, honey)
        if (night && cx !== 235) part(k.lit, u - 0.292, 7.38, 8.26, 0.036, 5.66, 0.01, '#906539')
        const door = entry && Math.abs(j) < 3
        const on = night && (door || (j + f + 8) % 4 === 1)
        part(
          on ? k.lit : k.glass,
          u,
          1.95,
          7.98,
          1.18,
          3.9,
          0.095,
          on ? (door ? '#e3fcff' : '#acbcb4') : '#34505a',
        )
        part(k.boxes, u + 0.57, 1.95, 8.06, 0.075, 3.9, 0.1, frame)
        if (!door && j % 3 !== 0) part(k.boxes, u, 1.35, 8.05, 1.17, 0.09, 0.1, frame)
        if (!door && j % 3 === 0) part(k.boxes, u, 1.96, 8.1, 0.31, 3.92, 0.32, '#aea38d')
        if (j === 6) continue
        const lit = night && (entry && cx > 256 ? j >= -2 : (j + f + 8) % 5 === 0)
        for (let row = 0; row < 4; row++) {
          const illuminated = lit && ((entry && cx > 256) || ((row + j + 10) * 3) % 5 > 1)
          part(
            illuminated ? k.lit : k.glass,
            u + 0.6,
            [5, 6.38, 8.33, 9.77][row],
            7.99,
            0.59,
            [0.9, 1.88, 2.03, 0.85][row],
            0.1,
            illuminated
              ? entry
                ? ['#b7dbf9', '#8baff6', '#f4f4ed', '#4b6fa1'][Math.abs(j + row * 3) % 4]
                : '#ecc896'
              : '#294050',
          )
        }
        for (const y of [5.44, 7.32, 9.35]) part(k.boxes, u + 0.6, y, 8.07, 0.61, 0.105, 0.12, frame)
      }
      for (const dir of [-1, 1]) part(stone, dir * 7.87, 7.38, 8, 0.74, 5.66, side ? 0.54 : 0.51, honey)
      part(k.boxes, 0, 2.95, 8.08, 15.9, 0.1, 0.08, frame)
      part(k.boxes, 0, 3.92, 8.17, 16.52, 0.13, 0.28, '#725c46')
      if (entry) {
        part(k.glass, 0, 3.57, 9.14, 6.3, 0.14, 2.3, '#89b1bf')
        for (let i = -5; i <= 5; i++) part(k.boxes, i * 0.61, 3.65, 9.14, 0.073, 0.12, 2.36, '#617478')
        for (const dir of [-1, 1]) {
          part(k.boxes, dir * 5.7, 0.21, 8.68, 4.7, 0.42, 1.1, '#b5ac9b')
          part(k.boxes, dir * 5.7, 0.62, 8.68, 4.5, 0.51, 0.94, '#394d27')
        }
      }
      part(k.boxes, 0, 11.97, 5.83, 11.86, 1.88, 0.18, '#303335')
      part(k.boxes, 0, 12.94, 5.83, 12, 0.09, 0.26, '#66625f')
    }
    if (cx === 235) {
      k.boxes.push([cx, 11.26, z, 15.87, 0.86, 15.84, frame])
      k.slab([cx, z, 18.32, 18.32], frame, 11.91, 0.25)
    }
    k.slab([cx, z, 11.5, 11.5], '#292c2c', 11.18, 0.16)
    for (const dx of [-3, -1, 1]) {
      k.boxes.push([cx + dx, 12, z + 1, 1.58, 1.64, 2.6, '#858680'])
      for (let j = 0; j < 8; j++) k.boxes.push([cx + dx, 12.83, z + j * 0.29, 1.36, 0.06, 0.16, frame])
      k.boxes.push([cx + dx, 11.48, z - 1.42, 0.23, 0.32, 2.4, '#7b807c'])
    }
    k.boxes.push([cx, 11.48, z - 2.62, 8, 0.33, 0.38, '#787977'])
    k.boxes.push([cx + 3.8, 12.32, z - 2.62, 0.52, 2, 0.52, '#747875'])
    // Ground the NE Annex ([277, -37]) cleanly down to lakeside shore.level on its east/south faces
    // so it sits flush with the flat Library East scooter plaza (Daytime Photos 1–3).
    if (cx === 277) {
      const drop = 0.16 - shore.level
      const midLowY = -drop / 2
      k.boxes.push([cx, midLowY, z, 15.86, drop, 15.86, '#2b3137'])
      // Tall dark-frame glass 1F storefront extending down to lakeside plaza on the east face (x = 285)
      for (let j = -6; j <= 6; j++) {
        const uz = z + j * 1.2
        const isLit = night && (j + 8) % 4 === 1
        ;(isLit ? k.lit : k.glass).push([cx + 7.98, midLowY, uz, 0.095, drop - 0.15, 1.12, isLit ? '#c8d6cc' : '#314c58'])
        k.boxes.push([cx + 8.05, midLowY, uz + 0.57, 0.1, drop, 0.075, frame])
        if (j % 3 === 0) k.boxes.push([cx + 8.08, midLowY, uz, 0.28, drop, 0.3, '#52575c'])
      }
      // South face facing Main Library north-east corner also extends cleanly down to shore.level
      k.glass.push([cx, midLowY, z + 7.98, 15.6, drop - 0.15, 0.095, '#2b424d'])
      k.boxes.push([cx + 8.06, -0.02, z, 0.14, 0.16, 16.0, frame])
      k.boxes.push([cx + 8.06, midLowY, z, 0.1, 0.1, 16.0, frame])
    }
  }
  fitLibraryWing(k, 3.86, 4.46)
  return k
}
export function NorthPavilions({ night }: { night: boolean }) {
  const annex = useMemo(() => annexKit(night), [night])
  const kit = useMemo(() => assemble(night), [night])
  return (
    <group position={[0, library.base, 0]}>
      <SiteKit kit={kit} />
      <SiteKit kit={annex} />
      {wings.map(([x, z]) => (
        <PitchedRoof
          key={x}
          x={x}
          z={z}
          w={18.4}
          d={18.4}
          y={galleryLift + (x === 235 ? 12.07 : 11.1)}
          rise={1.82}
          upturn={x === 235 ? 0.06 : undefined}
          run={3.37}
          color="#31465e"
        />
      ))}
    </group>
  )
}
