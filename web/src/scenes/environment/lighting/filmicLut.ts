import * as THREE from 'three'
import { ATMOSPHERE_PRESETS } from '../../../config/campusConfig'
import type { TimeOfDay } from '../../../domain/scene'
import type { FilmFilterId } from '../../../engine/shaderPack/shaderPackStore'

const LUT_SIZE = 32
const cache = new Map<string, THREE.Data3DTexture>()

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

// Bake contrast and chroma in the same display space as the post-AgX LUT.
// The toe and shoulder taper to zero at black and white. A constant contrast
// offset here used to clip low-light bark, brick and the blue channel at dusk.
export function getFilmicLut(timeOfDay: TimeOfDay, filter: FilmFilterId = 'cinema'): THREE.Data3DTexture {
  const key = `${timeOfDay}:${filter}`
  const cached = cache.get(key)
  if (cached) return cached

  const size = LUT_SIZE
  const data = new Uint16Array(size * size * size * 4)
  const isSunset = timeOfDay === 'sunset'
  const grade = ATMOSPHERE_PRESETS[timeOfDay].grade

  let idx = 0
  for (let b = 0; b < size; b++) {
    const bf = b / (size - 1)
    for (let g = 0; g < size; g++) {
      const gf = g / (size - 1)
      for (let r = 0; r < size; r++) {
        const rf = r / (size - 1)

        const luma = rf * 0.2126 + gf * 0.7152 + bf * 0.0722
        const sCurve = luma * luma * (3 - 2 * luma)

        let contrastMix = isSunset ? 0.20 : 0.14
        if (filter === 'kodak') contrastMix += 0.04
        else if (filter === 'amber') contrastMix += 0.07
        else if (filter === 'tealOrange') contrastMix += 0.06
        else if (filter === 'pastel') contrastMix -= 0.05

        const mid = 4 * luma * (1 - luma)
        const contrast = (luma - .5) * grade.contrast * mid + grade.brightness * mid
        const cGain = luma > 0 ? 1 + ((sCurve - luma) * contrastMix + contrast) / luma : 1
        let r0 = rf * cGain
        let g0 = gf * cGain
        let b0 = bf * cGain

        const shadow = mid * (1 - luma)
        const sun = mid * luma

        let gold = isSunset ? 0.072 : 0.026
        let cool = isSunset ? 0.036 : 0.028
        let greenLift = 0
        let shadowLift = 0
        let tealShift = isSunset ? 0.016 * shadow : 0.006 * shadow

        if (filter === 'kodak') {
          // Lush sunlit Kodak 2383 foliage & creamy warm highlights
          gold = isSunset ? 0.064 : 0.038
          cool = 0.014
          greenLift = 0.022 * mid
        } else if (filter === 'amber') {
          // Dramatic golden-amber blockbuster grade
          gold = isSunset ? 0.095 : 0.062
          cool = 0.006
        } else if (filter === 'tealOrange') {
          // Crisp cool teal shadows + glowing warm orange-gold highlights
          gold = isSunset ? 0.078 : 0.048
          cool = 0.045
          tealShift = 0.026 * shadow
        } else if (filter === 'pastel') {
          // Dreamy ethereal Japanese film airiness
          gold = isSunset ? 0.042 : 0.028
          cool = 0.022
          shadowLift = 0.024 * (1 - luma) * (1 - luma)
          // Gentle pastel desaturation
          r0 = r0 * 0.92 + luma * 0.08
          g0 = g0 * 0.92 + luma * 0.08
          b0 = b0 * 0.92 + luma * 0.08
        }

        const rOut = r0 + shadowLift + gold * sun - tealShift * 0.45
        const gOut =
          g0 +
          shadowLift +
          (isSunset ? 0.48 : 0.56) * gold * sun +
          shadow * cool * 0.28 +
          greenLift +
          tealShift * 0.35
        const bOut =
          b0 + shadowLift + shadow * cool - (isSunset ? 0.46 : 0.32) * gold * sun + tealShift * 0.65

        const y = .2126 * rOut + .7152 * gOut + .0722 * bOut
        const sat = grade.saturation * mid * .65
        data[idx++] = THREE.DataUtils.toHalfFloat(clamp01(rOut + (rOut - y) * sat))
        data[idx++] = THREE.DataUtils.toHalfFloat(clamp01(gOut + (gOut - y) * sat))
        data[idx++] = THREE.DataUtils.toHalfFloat(clamp01(bOut + (bOut - y) * sat))
        data[idx++] = THREE.DataUtils.toHalfFloat(1)
      }
    }
  }

  const tex = new THREE.Data3DTexture(data, size, size, size)
  tex.format = THREE.RGBAFormat
  tex.type = THREE.HalfFloatType
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}
