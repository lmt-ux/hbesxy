import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { stairs, westLevel } from '../../../config/westGrade'

const k = new Kit()
const { start, end, lanes, flights, riser, count, tread } = stairs
const limestone = '#d8d5c9',
  nosing = '#eeeadc'
for (const [z, width] of lanes) {
  let x = start,
    y = westLevel + 0.12
  for (const from of flights) {
    k.slab([(x + from) / 2, z, from - x, width], limestone, y, 0.28)
    for (let i = 0; i < count; i++) {
      x = from + i * tread
      y += riser
      k.pave([x + tread / 2, z, tread, width], i % 2 ? '#d1cfc6' : '#d5d2c9', y, riser + 0.16)
      k.slab([x + 0.026, z, 0.054, width], nosing, y + 0.006, 0.04)
      k.slab([x + 0.075, z, 0.022, width], '#888881', y + 0.007, 0.012)
      for (let j = 1; j < width / 1.45; j++)
        k.slab([x + tread / 2, z - width / 2 + j * 1.45, tread, 0.014], '#a9a69e', y + 0.003, 0.018)
    }
    x = from + count * tread
  }
  k.slab([(x + end) / 2, z, end - x, width], limestone, y, 0.18)
}
// Two planted terraces each side of the broad central flight. Return walls
// keep the raised lawns clear of the narrower flights along the tree rows.
const inner = lanes[0][1] / 2,
  outer = lanes[2][0] - lanes[2][1] / 2
for (const s of [-1, 1]) {
  const z = (s * (outer + inner)) / 2,
    depth = outer - inner
  for (const [i, from] of flights.entries()) {
    const to = flights[i + 1] ?? end
    const top = westLevel + (i + 1) * count * riser + 0.19
    const x = (from + to) / 2
    k.slab([x, z, to - from, depth], '#c2bfb3', top, top - westLevel + 0.15)
    k.slab([x, z, to - from - 0.23, depth - 0.36], '#5a8a37', top + 0.07, 0.08)
    // Granite coping caps with stone block joints along tier edge (reference image/150414)
    k.slab([from + 0.085, z, 0.22, depth + 0.08], nosing, top + 0.095, 0.12)
    for (let j = 0; j < 8; j++)
      k.boxes.push([from + 0.085, top + 0.098, s * (inner + 0.4 + j * 1.45), 0.24, 0.02, 0.025, '#8d8b83'])
    for (const edge of [inner + 0.075, outer - 0.075])
      k.slab([x, s * edge, to - from, 0.2], nosing, top + 0.095, 0.13)
    for (let j = 1; j < 10; j++)
      k.boxes.push([from - 0.008, top - 0.41, s * (inner + (j * depth) / 10), 0.018, 0.73, 0.014, '#a19f96'])
  }
  // Black cylindrical domed-top bollard lawn lamps on both grass tiers & lower lawn edge
  for (const [bx, bz, by] of [
    [94.4, s * 9.8, westLevel + 2 * count * riser + 0.26],
    [94.4, s * 14.6, westLevel + 2 * count * riser + 0.26],
    [90.8, s * 9.2, westLevel + count * riser + 0.26],
    [90.8, s * 15.2, westLevel + count * riser + 0.26],
    [87.4, s * 12.2, westLevel + 0.12],
  ]) {
    k.boxes.push([bx, by + 0.34, bz, 0.16, 0.68, 0.16, '#262a2d'])
    k.boxes.push([bx, by + 0.62, bz, 0.165, 0.18, 0.165, '#efe2b0'])
    k.boxes.push([bx, by + 0.74, bz, 0.19, 0.07, 0.19, '#1f2326'])
  }
  // Upper retaining cheek wall & trimmed dark-green hedge strip along outer flank (reference image)
  k.slab([94.0, s * 25.0, 4.4, 0.36], '#c7c4b8', 1.05, 1.05)
  k.slab([94.0, s * 25.0, 4.5, 0.46], nosing, 1.12, 0.09)
  for (let i = 0; i < 6; i++)
    k.foliage.push([92.2 + i * 0.72, 1.38, s * 25.0, 0.48, 0.36, 0.38, i % 2 ? '#394f29' : '#465d32', i])
  // Tall black classic 4-sided lantern pole lamp beside lower terrace (reference image/150414)
  k.boxes.push([87.5, westLevel + 2.02, s * 17.8, 0.12, 3.8, 0.12, '#23272a'])
  k.boxes.push([87.5, westLevel + 0.35, s * 17.8, 0.24, 0.48, 0.24, '#23272a'])
  k.boxes.push([87.5, westLevel + 3.98, s * 17.8, 0.38, 0.34, 0.38, '#efe4bc'])
  k.boxes.push([87.5, westLevel + 4.2, s * 17.8, 0.46, 0.1, 0.46, '#23272a'])
  k.slab([(start + flights[0]) / 2, z, flights[0] - start, depth], limestone, westLevel + 0.12, 0.16)
}
// Erroneous flank trees/planters at x=94.58, z=±15.35 removed per reference image/150414/150427.
export function WestPlazaSteps() {
  return <SiteKit kit={k} />
}
