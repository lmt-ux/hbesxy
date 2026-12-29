import { attachCascadedMaterial } from '../src/service/cascadedMaterial'
import { MeshStandardMaterial } from 'three'
import { lightPatches } from '../src/engine/components/PathLighting'
import { terrainService } from '../src/service/terrainService'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, ShaderLib, ShaderChunk, Vector3 } from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { gymPortal } from '../src/scenes/eastCampus/gymPortal'
import { vehicleGeometry } from '../src/engine/components/ParkedCar'
import { prepareSurface } from '../src/engine/components/CampusSurface'
import { measureSpan } from '../src/service/measurement'
import { useCampusEditorStore } from '../src/store/campusEditorStore'

const editor = useCampusEditorStore.getState()
editor.pickPoint([0, 12, 1])
editor.pickPoint([3.001, 0, 5])
const { A, B } = useCampusEditorStore.getState().pins
assert.deepEqual(measureSpan(A!, B!), { horizontal: 5, rise: -12, length: 13, grade: -240 })
assert.equal(measureSpan([2, 0, 3], [2, 3, 3]).grade, null)
editor.resetPins()
assert.equal(useCampusEditorStore.getState().pins.A, null)

const { lintel, molding } = gymPortal()
for (const g of [lintel, molding, ...Object.values(vehicleGeometry)]) {
  assert(g.attributes.position.count > 0)
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  g.computeBoundingBox()
}
assert(Math.abs(vehicleGeometry.trim.boundingBox!.min.y) < 0.001)
const wall = new Mesh(lintel, new MeshBasicMaterial({ side: DoubleSide }))
const intersects = (x: number, y: number) =>
  new Raycaster(new Vector3(x, y, -4), new Vector3(0, 0, 1)).intersectObject(wall, false).length > 0
for (let pass = 0; pass < 2; pass++) {
  assert(!intersects(0, 11.5))
  assert(intersects(3.9, 11.5))
  assert(intersects(0, 12.5))
  if (!pass) {
    lintel.boundsTree = new MeshBVH(lintel, { maxLeafTris: 12 })
    wall.raycast = acceleratedRaycast
  }
}
for (const id of [
  'asphalt_02',
  'beige_wall_001',
  'ceramic_roof_01',
  'grass_ground',
  'precast_stone_paving',
] as const) {
  const shader = { ...ShaderLib.standard }
  prepareSurface(shader, id)
  for (const name of ['vMapUv', 'vNormalMapUv', 'vRoughnessMapUv']) {
    assert(ShaderChunk.uv_vertex.includes(name) && shader.vertexShader.includes(name))
  }
  assert(shader.fragmentShader.includes('float brightness='))
  if (id === 'asphalt_02') {
    const declIdx = shader.vertexShader.indexOf('varying vec3 vRoadWorld;')
    const mainIdx = shader.vertexShader.indexOf('void main()')
    assert(declIdx >= 0 && declIdx < mainIdx, 'vRoadWorld must be declared at global scope before main()')
  }
  for (const file of ['diffuse', 'nor_gl', 'rough'])
    assert(statSync('public/assets/pbr-1k/' + id + '/' + file + '.jpg').size > 1024)
}
console.log('PASS: ruler, vehicles, gym CSG opening, BVH ray hits, local PBR inputs and shader hooks.')
const patches = lightPatches(
  [
    [65, 6, -100],
    [383, 4, 175],
  ],
  7.4,
)
const points = patches.attributes.position
for (let i = 0; i < points.count; i++)
  assert(
    Math.abs(points.getY(i) - terrainService.getWalkHeight(points.getX(i), points.getZ(i)) - 0.048) < 0.001,
  )
assert(Math.max(...patches.index!.array) < points.count)

// Regression for the high-quality facade colour bug. A shadow hook must not
// discard the surface shader or its texture transforms.
{
  const material = new MeshStandardMaterial()
  const calls: string[] = []
  const surface: typeof material.onBeforeCompile = function (shader) {
    calls.push('surface')
    prepareSurface(shader, 'beige_wall_001')
    shader.uniforms.campusPalette = { value: '#e1d0b3' }
  }
  material.onBeforeCompile = surface
  const original = attachCascadedMaterial(
    {
      setupMaterial(m) {
        m.onBeforeCompile = function (shader) {
          calls.push('shadows')
          shader.uniforms.CSM_cascades = { value: [] }
        }
      },
    },
    material,
  )
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(shader, null as never)
  assert.deepEqual(calls, ['surface', 'shadows'])
  assert(shader.fragmentShader.includes('float brightness='))
  assert(shader.vertexShader.includes('vMapUv*=span'))
  assert(shader.uniforms.campusPalette && shader.uniforms.CSM_cascades)
  assert.equal(original, surface)
  material.dispose()
}
console.log('PASS: cascaded shadows preserve campus facade palette and UV transforms.')
