import type { Material } from 'three'

type Compile = Material['onBeforeCompile']
type CacheKey = Material['customProgramCacheKey']

interface ShadowSetup {
  setupMaterial(material: Material): void
}

// Kept off userData on purpose: React re-renders overwrite userData and
// onBeforeCompile on the same material, which would otherwise silently break
// the chain and leave the surface shading against unsplit shadow maps.
const pristine = new WeakMap<Material, Compile>()
const pristineKey = new WeakMap<Material, CacheKey>()
const composed = new WeakMap<Material, Compile>()

/**
 * three.js CSM installs its own compile hook and expects `CSM_cascades` uniforms.
 * Chain both in-place AND tag `customProgramCacheKey` with `|csm` so an unpatched
 * material with the same base key can NEVER reuse a CSM-compiled WebGLProgram
 * (which would throw `Cannot read properties of undefined (reading 'needsUpdate')`).
 */
export function attachCascadedMaterial(system: ShadowSetup, material: Material): Compile {
  const surface = pristine.get(material) ?? material.onBeforeCompile
  pristine.set(material, surface)
  const baseKey = pristineKey.get(material) ?? material.customProgramCacheKey
  pristineKey.set(material, baseKey)

  system.setupMaterial(material)
  const shadows = material.onBeforeCompile
  const hook: Compile = function (this: Material, shader, renderer) {
    surface.call(this, shader, renderer)
    shadows.call(this, shader, renderer)
  }
  material.onBeforeCompile = hook
  material.customProgramCacheKey = function (this: Material) {
    const key = baseKey ? baseKey.call(this) : ''
    return key ? key + '|csm' : 'csm'
  }
  composed.set(material, hook)
  material.needsUpdate = true
  return surface
}

/** True while the material still runs the chain built by the last attach. */
export function isCascadedMaterial(material: Material): boolean {
  return composed.get(material) === material.onBeforeCompile
}

export function detachCascadedMaterial(material: Material): void {
  const surface = pristine.get(material)
  if (surface) material.onBeforeCompile = surface
  const baseKey = pristineKey.get(material)
  if (baseKey) material.customProgramCacheKey = baseKey
  pristine.delete(material)
  pristineKey.delete(material)
  composed.delete(material)
  if (material.defines) {
    delete material.defines.USE_CSM
    delete material.defines.CSM_CASCADES
    delete material.defines.CSM_FADE
  }
  material.needsUpdate = true
}
