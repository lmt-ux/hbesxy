import { Kit } from './SiteKit'
import type { Footprint } from '../../config/sitePlan'

// Side numbers are outward normals +X, -X, +Z, -Z. Model a complete bay
// (sill, dark recess, transom and casement) at the floor spacing of the wing.
export function windowBays(
  k: Kit,
  [x, z, w, d]: Footprint,
  h: number,
  floors: number,
  night: boolean,
  sides = [0, 1, 2, 3],
) {
  for (const face of sides) {
    const alongZ = face < 2,
      s = face % 2 ? -1 : 1
    const length = alongZ ? d : w,
      n = Math.max(2, Math.round((length - 1.5) / 2.6)),
      pitch = (length - 1.5) / n
    const ww = pitch * 0.68,
      storey = h / floors,
      wh = storey * 0.63
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n * 0.5) * pitch
      for (let j = 0; j < floors; j++) {
        const y = storey * (j + 0.55),
          seed = Math.abs(13 * i + 19 * j + 7 * face + Math.floor(x + z))
        const lit = night && seed % 9 < 3
        const add = (
          parts: Kit['boxes'],
          a: number,
          b: number,
          width: number,
          height: number,
          depth: number,
          offset: number,
          color: string,
        ) => {
          parts.push(
            alongZ
              ? [x + s * (w / 2 + offset), y + b, z + u + a, depth, height, width, color]
              : [x + u + a, y + b, z + s * (d / 2 + offset), width, height, depth, color],
          )
        }
        // Deep 3D recessed dark window jamb surround + left/right reveal cheeks & soffit shadow
        add(k.boxes, 0, 0, ww + 0.16, wh + 0.14, 0.06, 0.015, '#222b34')
        add(k.boxes, -ww / 2 - 0.055, 0, 0.075, wh + 0.14, 0.15, 0.072, '#343e48')
        add(k.boxes, ww / 2 + 0.055, 0, 0.075, wh + 0.14, 0.15, 0.072, '#343e48')
        add(k.boxes, 0, wh / 2 + 0.035, ww + 0.18, 0.055, 0.17, 0.082, '#1c242c')
        add(
          lit ? k.lit : k.glass,
          0,
          0,
          ww,
          wh,
          0.037,
          0.068,
          lit
            ? ['#dfc99b', '#f6d4a0', '#c3d1c9'][seed % 3]
            : night
              ? '#192739'
              : ['#475f70', '#587383', '#40596a', '#607888'][seed % 4],
        )
        // Crisp dark-anodized inner casement mullions & transom
        add(k.boxes, ww * 0.14, 0, 0.052, wh, 0.065, 0.116, '#283037')
        add(k.boxes, -ww * 0.22, 0, 0.042, wh, 0.055, 0.112, '#2d373f')
        add(k.boxes, 0, wh * 0.23, ww, 0.056, 0.065, 0.116, '#303c46')
        // Projecting bevelled stone lintel header eyebrow & drip sill with underside shadow groove
        add(k.boxes, 0, wh / 2 + 0.105, ww + 0.32, 0.115, 0.24, 0.095, '#c8b8a0')
        add(k.boxes, 0, -wh / 2 - 0.088, ww + 0.34, 0.115, 0.27, 0.105, '#bba990')
        add(k.boxes, 0, -wh / 2 - 0.152, ww + 0.28, 0.028, 0.18, 0.075, '#7e7364')
      }
    }
  }
}
