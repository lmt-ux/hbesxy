import * as THREE from 'three'

export type PbrMaterialId =
  | 'asphalt_02'
  | 'precast_stone_paving'
  | 'beige_wall_001'
  | 'grass_ground'
  | 'ceramic_roof_01'
  | 'concrete_pavement'
  | 'red_brick'
  | 'brown_soil'
  | 'metal_plate'
  | 'grass_worn'
  | 'leafy_grass'
  | 'sparse_grass'
  | 'red_earth'
  | 'brown_mud'
  | 'pebble_ground'
  | 'rocky_gravel'
  | 'flower_mulch'
  | 'forest_floor'
  | 'concrete_pavers'
  | 'large_square_paving'
  | 'stone_tiles'
  | 'grey_roof_tiles'
  | 'red_slate_roof'
  | 'dirty_concrete'
  | 'mossy_cobblestone'
  | 'bark_platanus'
  | 'bark_camphor'
  | 'bark_sycamore'

export interface PbrTextureSet {
  map: THREE.Texture
  normalMap: THREE.Texture
  roughnessMap: THREE.Texture
  aoMap: THREE.Texture | null
  bumpMap: THREE.Texture | null
}

const textureLoader = new THREE.TextureLoader()
const cache = new Map<string, PbrTextureSet>()
const whiteAo = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
whiteAo.needsUpdate = true
whiteAo.wrapS = whiteAo.wrapT = THREE.RepeatWrapping

const sources = new Map<string, THREE.Texture>()
const pending = new Map<string, THREE.Texture[]>()
const failed = new Set<string>()

const isUltraPreset =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('preset') === 'ultra'

function tiled(url: string, x: number, y: number, color = false) {
  let source = sources.get(url)
  if (!source) {
    pending.set(url, [])
    const loaded = textureLoader.load(
      url,
      () => {
        for (const texture of pending.get(url) ?? []) texture.needsUpdate = true
        pending.delete(url)
      },
      undefined,
      () => {
        failed.add(url)
        loaded.image = whiteAo.image
        loaded.needsUpdate = true
        for (const texture of pending.get(url) ?? []) {
          texture.image = whiteAo.image
          texture.needsUpdate = true
        }
        pending.delete(url)
      },
    )
    source = loaded
    source.wrapS = source.wrapT = THREE.RepeatWrapping
    source.minFilter = THREE.LinearMipmapLinearFilter
    source.magFilter = THREE.LinearFilter
    source.generateMipmaps = true
    source.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    // Three reads green for roughness, campus occlusion reads red. Keep
    // the original texels and mip chain without unused GPU channels.
    if (/\/(ao|AO)\.jpg$/.test(url)) source.format = THREE.RedFormat
    if (/\/(rough|Roughness)\.jpg$/.test(url)) source.format = THREE.RGFormat
    source.anisotropy = color || isUltraPreset ? 16 : 8
    sources.set(url, source)
  }
  const texture = source.clone()
  pending.get(url)?.push(texture)
  texture.repeat.set(x, y)
  return texture
}

function optionalTiled(url: string, x: number, y: number) {
  if (failed.has(url)) return null
  return tiled(url, x, y, false)
}

export function getPbrTextureSet(id: PbrMaterialId, repeatX = 1, repeatY = 1): PbrTextureSet {
  const key = [id, repeatX, repeatY].join(':')
  const existing = cache.get(key)
  if (existing) return existing

  // Default laptop-safe preset loads pre-generated 1024px/512px JPEGs from `/assets/pbr-1k/`
  // so the browser NEVER downloads or decodes 30-62MB 8K JPEGs into shared GPU RAM.
  // Pass `?preset=ultra` to load full original 4K/8K textures.
  const url = (pbrFile: string, lawnFile: string) => {
    if (!isUltraPreset) return `/assets/pbr-1k/${id}/${pbrFile}.jpg`
    if (id === 'grass_ground') return `/assets/summer/lawn/${lawnFile}.jpg`
    const base =
      id === 'beige_wall_001' ? '/assets/architecture/materials/beige_wall_001/' : `/assets/pbr/${id}/`
    return base + pbrFile + '.jpg'
  }

  let normal: THREE.Texture | undefined, roughness: THREE.Texture | undefined
  let ao: THREE.Texture | null | undefined, bump: THREE.Texture | null | undefined
  const set: PbrTextureSet = {
    map: tiled(url('diffuse', 'Color'), repeatX, repeatY, true),
    get normalMap() {
      return (normal ??= tiled(url('nor_gl', 'NormalGL'), repeatX, repeatY))
    },
    get roughnessMap() {
      return (roughness ??= tiled(url('rough', 'Roughness'), repeatX, repeatY))
    },
    get aoMap() {
      return (ao ??= optionalTiled(url('ao', 'AO'), repeatX, repeatY) ?? whiteAo)
    },
    get bumpMap() {
      if (!isUltraPreset) return null
      return (bump ??= optionalTiled(url('disp', 'Displacement'), repeatX, repeatY))
    },
  }
  cache.set(key, set)
  return set
}
