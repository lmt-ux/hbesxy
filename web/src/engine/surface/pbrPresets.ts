import type { PbrMaterialId } from '../../service/pbrTextureService'

/**
 * Measured linear-light luminance averages of the local PBR diffuse maps.
 * Used with dual-scale anti-tiling and campus palette blending so large lawns,
 * concrete slabs, asphalt roads, and stone walls retain crisp photographic detail.
 */
export const PBR_AVERAGE_LUMINANCE: Record<PbrMaterialId, number> = {
  asphalt_02: 0.102,
  beige_wall_001: 0.273,
  brown_soil: 0.111,
  ceramic_roof_01: 0.101,
  concrete_pavement: 0.181,
  grass_ground: 0.199,
  metal_plate: 0.035,
  precast_stone_paving: 0.139,
  red_brick: 0.163,
  grass_worn: 0.228,
  leafy_grass: 0.237,
  sparse_grass: 0.051,
  red_earth: 0.111,
  brown_mud: 0.061,
  pebble_ground: 0.235,
  rocky_gravel: 0.072,
  flower_mulch: 0.08,
  forest_floor: 0.242,
  concrete_pavers: 0.155,
  large_square_paving: 0.19,
  stone_tiles: 0.186,
  grey_roof_tiles: 0.11,
  red_slate_roof: 0.275,
  dirty_concrete: 0.231,
  mossy_cobblestone: 0.157,
  bark_platanus: 0.069,
  bark_camphor: 0.261,
  bark_sycamore: 0.299,
}

export const PBR_DETAIL_MIX: Record<PbrMaterialId, number> = {
  asphalt_02: 0.86,
  beige_wall_001: 0.38,
  brown_soil: 0.85,
  ceramic_roof_01: 0.72,
  concrete_pavement: 0.74,
  grass_ground: 0.92,
  metal_plate: 0.7,
  precast_stone_paving: 0.74,
  red_brick: 0.86,
  grass_worn: 0.86,
  leafy_grass: 0.86,
  sparse_grass: 0.86,
  red_earth: 0.88,
  brown_mud: 0.86,
  pebble_ground: 0.84,
  rocky_gravel: 0.86,
  flower_mulch: 0.88,
  forest_floor: 0.86,
  concrete_pavers: 0.76,
  large_square_paving: 0.74,
  stone_tiles: 0.76,
  grey_roof_tiles: 0.72,
  red_slate_roof: 0.72,
  dirty_concrete: 0.8,
  mossy_cobblestone: 0.8,
  bark_platanus: 0.62,
  bark_camphor: 0.62,
  bark_sycamore: 0.62,
}

export const PBR_CHROMA_MIX: Record<PbrMaterialId, number> = {
  asphalt_02: 0.26,
  beige_wall_001: 0.0,
  brown_soil: 0.45,
  ceramic_roof_01: 0.2,
  concrete_pavement: 0.22,
  grass_ground: 0.23,
  metal_plate: 0.25,
  precast_stone_paving: 0.26,
  red_brick: 0.42,
  grass_worn: 0.34,
  leafy_grass: 0.34,
  sparse_grass: 0.3,
  red_earth: 0.42,
  brown_mud: 0.4,
  pebble_ground: 0.24,
  rocky_gravel: 0.26,
  flower_mulch: 0.42,
  forest_floor: 0.34,
  concrete_pavers: 0.24,
  large_square_paving: 0.24,
  stone_tiles: 0.24,
  grey_roof_tiles: 0.2,
  red_slate_roof: 0.24,
  dirty_concrete: 0.24,
  mossy_cobblestone: 0.3,
  bark_platanus: 0.36,
  bark_camphor: 0.36,
  bark_sycamore: 0.36,
}

export const PBR_NORMAL_STRENGTH: Record<PbrMaterialId, number> = {
  asphalt_02: 1.65,
  beige_wall_001: 0.55,
  brown_soil: 1.25,
  ceramic_roof_01: 1.28,
  concrete_pavement: 1.12,
  grass_ground: 0.72,
  metal_plate: 0.92,
  precast_stone_paving: 1.22,
  red_brick: 1.32,
  grass_worn: 0.72,
  leafy_grass: 0.74,
  sparse_grass: 0.72,
  red_earth: 1.25,
  brown_mud: 1.18,
  pebble_ground: 1.3,
  rocky_gravel: 1.3,
  flower_mulch: 1.18,
  forest_floor: 1.12,
  concrete_pavers: 1.16,
  large_square_paving: 1.16,
  stone_tiles: 1.24,
  grey_roof_tiles: 1.16,
  red_slate_roof: 1.16,
  dirty_concrete: 1.08,
  mossy_cobblestone: 1.28,
  bark_platanus: 1.38,
  bark_camphor: 1.34,
  bark_sycamore: 1.34,
}

const ROOF_IDS = new Set<PbrMaterialId>(['ceramic_roof_01', 'grey_roof_tiles', 'red_slate_roof'])
const LAWN_IDS = new Set<PbrMaterialId>(['grass_ground', 'leafy_grass', 'grass_worn', 'sparse_grass'])
const PAVING_IDS = new Set<PbrMaterialId>([
  'precast_stone_paving',
  'large_square_paving',
  'concrete_pavement',
  'concrete_pavers',
  'stone_tiles',
])

export function surfaceRoughness(id: PbrMaterialId): number {
  if (ROOF_IDS.has(id)) return 0.34
  if (LAWN_IDS.has(id)) return 0.94
  if (id === 'beige_wall_001') return 0.78
  if (id === 'metal_plate') return 0.46
  if (id === 'asphalt_02') return 0.8
  if (PAVING_IDS.has(id)) return 0.74
  return 0.88
}

export function surfaceEnvIntensity(id: PbrMaterialId): number {
  if (ROOF_IDS.has(id)) return 1.55
  if (LAWN_IDS.has(id)) return 0.28
  if (id === 'beige_wall_001') return 0.86
  if (id === 'metal_plate') return 1.55
  if (id === 'asphalt_02') return 1.78
  if (PAVING_IDS.has(id)) return 1.18
  return 0.82
}

export function usesRoughnessMap(_id: PbrMaterialId): boolean {
  return true
}

export function surfaceBumpScale(id: PbrMaterialId): number {
  if (LAWN_IDS.has(id)) return 0.045
  if (id === 'asphalt_02') return 0.038
  if (PAVING_IDS.has(id)) return 0.055
  if (id === 'beige_wall_001') return 0.018
  if (ROOF_IDS.has(id)) return 0.042
  if (id.startsWith('bark_')) return 0.06
  return 0.04
}

export function surfaceClearcoat(id: PbrMaterialId, sunset: boolean): number {
  if (id === 'asphalt_02') return sunset ? 0.95 : 0.62
  if (PAVING_IDS.has(id)) return sunset ? 0.54 : 0.24
  if (ROOF_IDS.has(id)) return 0.38
  if (id === 'metal_plate') return 0.64
  if (id === 'beige_wall_001') return 0.0
  return 0.0
}

export function surfaceClearcoatRoughness(id: PbrMaterialId, sunset: boolean): number {
  if (id === 'asphalt_02') return sunset ? 0.08 : 0.18
  if (PAVING_IDS.has(id)) return sunset ? 0.16 : 0.3
  if (ROOF_IDS.has(id)) return 0.22
  if (id === 'metal_plate') return 0.16
  return 0.44
}

export function surfaceAoMix(id: PbrMaterialId): number {
  if (LAWN_IDS.has(id)) return 0.55
  if (id === 'beige_wall_001') return 0.38
  if (PAVING_IDS.has(id) || id === 'asphalt_02') return 0.84
  if (id === 'red_brick' || id === 'mossy_cobblestone' || id.startsWith('bark_')) return 0.88
  return 0.72
}

/**
 * UV-space parallax depth for 16-step Parallax Occlusion Mapping (POM) driven
 * by the local `disp.jpg` height maps. Returns 0 for smooth/flat surfaces.
 */
export function surfacePomDepth(id: PbrMaterialId): number {
  if (id === 'red_brick' || id === 'mossy_cobblestone') return 0.028
  if (ROOF_IDS.has(id)) return 0.032
  if (id.startsWith('bark_')) return 0.03
  if (id === 'precast_stone_paving' || id === 'concrete_pavers' || id === 'stone_tiles' || id === 'large_square_paving')
    return 0.018
  if (id === 'pebble_ground' || id === 'rocky_gravel') return 0.022
  return 0
}
