import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CSMShader } from 'three/examples/jsm/csm/CSMShader.js'
import { anchorShadow, radialCascades, shadowBands } from '../src/scenes/environment/lighting/shadowCache'
import { canopyExposure } from '../src/engine/schoolKit/canopyExposure'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Box3,
  BoxGeometry,
  Color,
  DataUtils,
  DirectionalLight,
  InstancedMesh,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector3,
} from 'three'
import { baseDensity, DensityWindow } from '../src/engine/performance/AdaptiveDensity'
import { collectVariants } from '../src/engine/shaderPack/ShaderPrewarmer'
import { getFilmicLut } from '../src/scenes/environment/lighting/filmicLut'
import { ATMOSPHERE_PRESETS } from '../src/config/campusConfig'
import { buildTerrainTiles } from '../src/scenes/environment/terrain/buildTerrainGeometry'
import { TERRAIN_XS, TERRAIN_ZS } from '../src/scenes/environment/terrain/terrainGrid'
import { createReflectionScene } from '../src/scenes/eastCampus/components/water/reflectionScene'
import { LakeFootprint, LakeScissor } from '../src/scenes/eastCampus/components/water/reflectionBudget'
import { surface } from '../src/service/landscapeGeometry'
import structureRanges from '../src/engine/performance/structureRanges.json'
import { structureLod } from '../src/engine/performance/structureLod'
import { opaqueOrder } from '../src/engine/performance/opaqueOrder'
import { aerialThreshold } from '../src/engine/performance/AerialDetail'
import type { RenderItem } from 'three/src/renderers/webgl/WebGLRenderLists.js'
import type { WebGLRenderer } from 'three'
import ranges from '../src/engine/schoolKit/plantLodRanges.json'

import { LIGHT_VIEWS } from '../src/engine/camera/cameraViews'
import { shore } from '../src/config/axisLevels'
import { lightingPresets, presetLighting, lightDefaults, lightFields, lightKeys, resolveLight, loadLights, saveLights } from '../src/engine/shaderPack/lightingModel'
import { useShaderPackStore } from '../src/engine/shaderPack/shaderPackStore'

assert(LIGHT_VIEWS.lake[0][1] > shore.water + 1.5)
const previous = {...lightDefaults.sunset,azimuth:77.3,elevation:45.1}
assert.deepEqual(lightingPresets.map(p=>{
  const values = presetLighting(p,previous)
  const {lighting, sunGain, atmosphere}=resolveLight(p.timeOfDay,values)
  assert.deepEqual(lighting,values)
  if(p.name==='阴天') {
    assert(sunGain < .1)
    assert(atmosphere.lightHemiIntensity > ATMOSPHERE_PRESETS.day.lightHemiIntensity)
  }
  return [p.name,lighting.azimuth,lighting.elevation]
}),[['清晨',100,15],['上午',135,38],['正午',180,70],['下午',225,42],['黄昏',265,8],['阴天',77.3,45.1]])

// Every render path consumes the same derived sun. Preserve both original
// directions and colours exactly when changing an unrelated property.
for (const time of ['day','sunset'] as const) {
  assert.deepEqual(resolveLight(time).atmosphere, ATMOSPHERE_PRESETS[time])
  const input = {...lightDefaults[time], wetness: 0}
  assert.deepEqual(resolveLight(time,input).atmosphere.sunPos, ATMOSPHERE_PRESETS[time].sunPos)
  for (const key of lightKeys) {
    const [,min,max] = lightFields[key]
    for (const value of [min-10,max+10,NaN]) {
      const result=resolveLight(time,{...input,[key]:value})
      assert.equal(result.lighting[key],Number.isNaN(value)?lightDefaults[time][key]:value<min?min:max)
      assert(result.atmosphere.sunPos.every(Number.isFinite))
    }
  }
}
for (const [azimuth,x,z] of [[0,0,-1],[90,1,0],[180,0,1],[270,-1,0],[360,0,-1]]) {
  const {atmosphere}=resolveLight('day',{...lightDefaults.day,azimuth,elevation:45})
  const sun=new Vector3(...atmosphere.sunPos).normalize()
  assert(sun.distanceTo(new Vector3(x,1,z).normalize())<1e-9)
}
{
  const state = useShaderPackStore.getState
  state().setLight('power',0)
  assert.equal(state().atmosphere.sunIntensity,0)
  state().setLight('ambient',0)
  assert.equal(state().atmosphere.envIntensity,0)
  state().setLight('kelvin',9000)
  assert.equal(state().atmosphere.sunColor,'#cfdeff')
  state().setLight('elevation',90)
  assert.equal(new Vector3(...state().atmosphere.sunPos).normalize().y,1)
  const saved = {name:'日照测试',timeOfDay:state().timeOfDay,lighting:state().lighting}
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let raw = 'invalid'
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:()=>raw, setItem:(_key:string,value:string)=>{raw=value},
    }})
    assert.deepEqual(loadLights(),[])
    assert(saveLights([saved]))
    state().setTimeOfDay('sunset')
    const [entry]=loadLights()
    state().applyLighting(entry.timeOfDay,entry.lighting)
    assert.deepEqual(state().lighting,saved.lighting)
    assert.equal(state().timeOfDay,'day')
    state().setAutoExposure(false)
    assert.equal(state().autoExposure,false)
    state().resetPack()
    assert.equal(state().autoExposure,true)
    assert.deepEqual(state().lighting,lightDefaults.day)
    assert.deepEqual(loadLights(),[saved])
  } finally {
    if(original) Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}
console.log('PASS: sun compass, zenith, eight control limits, colour, saved lighting and reset.')

assert.equal(baseDensity(1920, 1200, 2), 1)
assert.equal(baseDensity(3840, 2400, 2), 0.5)
assert.equal(baseDensity(1280, 800, 0.9), 0.9)
const density = new DensityWindow()
function tick(dt: number, n: number) {
  for (let i = 0; i < n; i++) density.sample(dt)
}
tick(200, 300)
tick(NaN, 300)
tick(30, 57)
assert.equal(density.scale, 1)
tick(30, 1)
assert.equal(density.scale, 0.9)
tick(35, 600)
assert.equal(density.scale, 0.7)
tick(16, 84)
assert.equal(density.scale, 0.7)
tick(15, 1200)
assert.equal(density.scale, 1)

const laptop = new DensityWindow(.625)
for (let i = 0; i < 500; i++) laptop.sample(24)
assert.equal(laptop.scale, .7)
for (let i = 0; i < 180; i++) laptop.sample(29)
assert.equal(laptop.scale, .625)
for (let i = 0; i < 1200; i++) laptop.sample(15)
assert.equal(laptop.scale, 1)
const stutters = new DensityWindow()
for (let i = 0; i < 16; i++) stutters.sample(16)
for (let i = 0; i < 42; i++) stutters.sample(i % 7 ? 17 : 31)
assert.equal(stutters.scale, 1)
for (let i = 0; i < 42; i++) stutters.sample(i % 7 ? 17 : 31)
assert.equal(stutters.scale, 0.9)
const scenic = new DensityWindow(.625, 30)
for (let i = 0; i < 250; i++) scenic.sample(29)
assert.equal(scenic.scale, 1)
const blocked = new DensityWindow(.625, 30)
blocked.sample(900)
blocked.sample(16)
for (let i = 0; i < 3; i++) blocked.sample(230)
assert.equal(blocked.scale, 1)
blocked.sample(230)
assert.equal(blocked.scale, .8)
for (let i = 0; i < 10; i++) blocked.sample(230)
assert.equal(blocked.scale, .625)
for (let i = 0; i < 42; i++) scenic.sample(38)
assert.equal(scenic.scale, .9)
for (let i = 0; i < 200; i++) scenic.sample(20)
assert.equal(scenic.scale, .9)
for (let i = 0; i < 90; i++) scenic.sample(20)
assert.equal(scenic.scale, 1)

const scene = new Scene()
assert.equal(aerialThreshold(75, false), 0)
assert.equal(aerialThreshold(180, false), 0.008)
assert(aerialThreshold(150, true) > aerialThreshold(150, false))
const geo = new BoxGeometry()
const plain = new MeshPhysicalMaterial()
const clear = new MeshPhysicalMaterial({ clearcoat: 0.6 })
const compare = opaqueOrder({
  properties: { get: (mat: unknown) => ({ currentProgram: { id: mat === plain ? 7 : 2 } }) },
} as unknown as WebGLRenderer)
const first = { material: plain, groupOrder: 0, renderOrder: 0, z: 0, id: 0 } as RenderItem
const second = { ...first, material: clear }
assert(compare(first, second) > 0)
assert(compare(first, { ...second, renderOrder: 1 }) < 0)
assert(compare(first, { ...second, groupOrder: 1 }) < 0)
assert(compare(first, { ...first, z: 1 }) < 0)
const inst = new InstancedMesh(geo, plain, 2)
const tint = new InstancedMesh(geo, plain, 2)
tint.setColorAt(0, new Color('red'))
const custom = plain.clone()
custom.customProgramCacheKey = () => 'leaf-wind'
scene.add(
  new Mesh(geo, plain),
  new Mesh(geo, plain.clone()),
  new Mesh(geo, clear),
  inst,
  tint,
  new Mesh(geo, custom),
)
const variants = collectVariants(scene)
assert.equal(variants.length, 5)
assert(variants.every((m) => m.parent === scene))
assert.equal(scene.children.length, 6)
const programs = new Scene()
const water = new ShaderMaterial({ fragmentShader: 'void main(){gl_FragColor=vec4(0.5);}' })
const sky = new ShaderMaterial({ fragmentShader: 'void main(){gl_FragColor=vec4(1.0);}' })
programs.add(new Mesh(geo, water), new Mesh(geo, sky), new Mesh(geo, sky.clone()))
assert.equal(collectVariants(programs).length, 2)

const radial = radialCascades(CSMShader.lights_fragment_begin)
assert(radial.includes('float linearDepth = length(vViewPosition)'))
assert(!radial.includes('dist / margin'))
for (const time of ['day', 'sunset'] as const) {
  const direction = new Vector3(...ATMOSPHERE_PRESETS[time].sunPos).normalize().negate()
  const light = new DirectionalLight()
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.camera.far = 720
  const eye = new Vector3(130, 3, -120)
  for (const [index, band] of shadowBands.entries()) {
    anchorShadow(light, index, eye, direction)
    const margin = (0.125 * band.split ** 2) / shadowBands[1].split
    const extent = band.split + margin + band.travel
    assert(light.target.position.clone().sub(light.position).distanceTo(direction) < 1e-10)
    const centre = light.position.clone().addScaledVector(direction, band.depth)
    assert(centre.distanceTo(eye) < (band.radius / light.shadow.mapSize.x) * 1.5)
    assert(extent + centre.distanceTo(eye) < light.shadow.camera.right)
    assert(band.depth - extent > light.shadow.camera.near)
    assert(band.depth + extent < light.shadow.camera.far)
  }
}
// Dense stacked leaf cards have less overhead sky than the same cards at the top.
const vp: number[] = []
for (let h = 0; h < 22; h++) {
  for (const [x, z] of [
    [-0.1, -0.1],
    [-0.1, 0.1],
    [0.1, 0.1],
    [0.1, -0.1],
  ])
    vp.push(x, h, z)
}
const cards = new BufferGeometry()
cards.setAttribute('position', new Float32BufferAttribute(vp, 3))
const exposure = canopyExposure(cards)
assert.equal(canopyExposure(cards), exposure)
assert.equal(exposure.count, 88)
assert.equal(exposure.itemSize, 4)
assert(Math.abs(exposure.getZ(0) * 2 - 1) > 0.99)
assert(Math.abs(exposure.getY(0) * 2 - 1) < 0.005)
assert.equal(exposure.getX(87), 1)
assert(exposure.getX(0) < exposure.getX(87))
for (let i = 0; i < 88; i++) assert.equal(exposure.getX(i), exposure.getX(i - (i % 4)))

const tiles = buildTerrainTiles()
// The outer boundary stays finely sampled while a flat interior collapses.
for (const raise of [false, true]) {
  const y = (x: number, z: number) => (raise ? Math.max(0, 2 - Math.abs(x - 8)) : 0) + z / 16
  const g = surface(
    [
      [
        [
          [0, 0],
          [16, 0],
          [16, 16],
          [0, 16],
          [0, 0],
        ],
      ],
    ],
    y,
    0.5,
  )
  const attr = g.attributes.position
  const index = g.index!
  if (!raise) assert(index.count / 3 < 1024)
  const edges = new Map<string, number>()
  let area = 0
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(attr, index.getX(i + j)))
    const centre = a
      .clone()
      .add(b)
      .add(c)
      .multiplyScalar(1 / 3)
    assert(Math.abs(centre.y - y(centre.x, centre.z)) < 1e-5)
    area += b.sub(a).cross(c.sub(a)).y / 2
    for (let j = 0; j < 3; j++) {
      const u = index.getX(i + j),
        v = index.getX(i + ((j + 1) % 3))
      const key = [Math.min(u, v), Math.max(u, v)].join(',')
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }
  assert.equal(area, 256)
  for (const [key, count] of edges) {
    if (count === 2) continue
    const [a, b] = key.split(',').map(Number)
    assert.equal(count, 1)
    assert(
      [0, 16].some(
        (t) => (attr.getX(a) === t && attr.getX(b) === t) || (attr.getZ(a) === t && attr.getZ(b) === t),
      ),
      'unmatched interior edge',
    )
  }
  g.dispose()
}
assert(tiles.length > 1)
const triangles = tiles.reduce((count, tile) => count + tile.index!.count / 3, 0)
assert.equal(triangles, (TERRAIN_XS.length - 1) * (TERRAIN_ZS.length - 1) * 2)
// Neighboring tiles must retain identical heights, shading and texture coordinates.
const seam = new Map<string, number[]>()
let shared = 0
for (const tile of tiles) {
  const { position, normal, uv, color } = tile.attributes
  const width = (tile as import('three').PlaneGeometry).parameters.widthSegments + 1
  for (let i = 0; i < position.count; i++) {
    if (i >= width && i < position.count - width && i % width !== 0 && i % width !== width - 1) continue
    const key = [position.getX(i), position.getZ(i)].join(',')
    const sample = [
      position.getY(i),
      normal.getX(i),
      normal.getY(i),
      normal.getZ(i),
      uv.getX(i),
      uv.getY(i),
      color.getX(i),
      color.getY(i),
      color.getZ(i),
    ]
    const other = seam.get(key)
    if (other) {
      assert.deepEqual(sample, other)
      shared++
    } else seam.set(key, sample)
  }
  tile.dispose()
}
assert(shared > 0)
for (const t of ['day', 'sunset'] as const) {
  const lut = getFilmicLut(t)
  assert.equal(lut, getFilmicLut(t))
  assert.equal(lut.image.width, 32)
  // A neutral ramp must retain detail at both ends after the baked grade.
  const data = lut.image.data as Uint16Array
  const n = lut.image.width
  for (let channel = 0; channel < 3; channel++) {
    let previous = -1
    for (let i = 0; i < n; i++) {
      const value = DataUtils.fromHalfFloat(data[4 * i * (n * n + n + 1) + channel])
      assert(value > previous && value <= 1, `${t} LUT clipped at step ${i}, channel ${channel}`)
      if (i === 0) assert.equal(value, 0)
      previous = value
    }
    assert.equal(previous, 1)
  }
  const hdr = readFileSync('public' + ATMOSPHERE_PRESETS[t].hdri)
  assert.match(hdr.toString('ascii', 0, 100), /-Y 1024 \+X 2048/)
}
for (const [asset, w, h] of [
  ['irradiance', 1024, 768],
  ['cumulus', 4096, 1024],
  ['local', 512, 1024],
] as const) {
  const path = 'public/assets/light/' + asset
  const ktx = readFileSync(path + '.ktx2')
  assert.equal(ktx.subarray(0, 12).toString('hex'), 'ab4b5458203230bb0d0a1a0a')
  assert.equal(ktx.readUInt32LE(20), w)
  assert.equal(ktx.readUInt32LE(24), h)
  assert(ktx.readUInt32LE(40) > 1)
  const png = readFileSync(path + '.png')
  assert.equal(png.readUInt32BE(16), w)
  assert.equal(png.readUInt32BE(20), h)
}
const indexData = readFileSync('public/assets/summer/plant-lod.bin')
let cursor = 0
for (const groups of Object.values(ranges)) {
  let base = 0
  for (const [start, count, full, vertices] of groups) {
    assert.equal(start, cursor)
    assert(count > 0 && count < full && count % 3 === 0)
    for (let i = 0; i < count; i++) {
      const index = indexData.readUInt16LE(2 * (start + i))
      assert(index >= base && index < base + vertices, 'plant LOD index escaped its material group')
    }
    base += vertices
    cursor += count
  }
}
assert.equal(indexData.length, cursor * 2)
const raw = readFileSync('public/assets/summer/structure-lod.bin')
const data = Uint8Array.from(raw).buffer
let offset = 0
for (const [id, group] of Object.entries(structureRanges)) {
  assert.equal(group.start, offset)
  const full = new BufferGeometry()
  full.setAttribute('position', new Float32BufferAttribute(new Float32Array(group.points * 3), 3))
  full.setIndex(Array(group.full).fill(0))
  assert.equal(structureLod(full, id, new ArrayBuffer(0)), full)
  const reduced = structureLod(full, id, data)
  assert.equal(reduced.attributes.position, full.attributes.position)
  assert.equal(reduced.index?.count, group.count)
  assert(group.count > 0 && group.count < group.full && group.count % 3 === 0)
  offset += group.count
}
assert.equal(offset * 4, data.byteLength)

const lake = new Scene(),
  light = new DirectionalLight()
const footprint = new LakeFootprint()
const lakeBounds = new Box3(new Vector3(-18, 0, -68), new Vector3(18, 0, 68))
footprint.set(new Vector3(200, 20, 0), lakeBounds)
// A 20 m roof on the opposite side projects to the lake centre at x = 0.
assert(footprint.intersects(new Vector3(-200, 20, 0), 1))
assert(!footprint.intersects(new Vector3(200, 20, 0), 1))
assert(!footprint.intersects(new Vector3(-200, 20, 178), 1))
footprint.set(new Vector3(-200, 20, 0), lakeBounds)
assert(footprint.intersects(new Vector3(200, 20, 0), 1))
assert(footprint.intersectsBox(new Box3(new Vector3(198, 19, -1), new Vector3(201, 21, 1))))
assert(!footprint.intersectsBox(new Box3(new Vector3(-201, 19, -1), new Vector3(-198, 21, 1))))
const scissor = new LakeScissor()
const reflectedCamera = new PerspectiveCamera(60, 1.6, 0.1, 800)
for (const eye of [new Vector3(-14, -4, 2), new Vector3(10, -36, 230), new Vector3(48, -9, -40)]) {
  reflectedCamera.position.copy(eye)
  reflectedCamera.lookAt(0, 0, 0)
  reflectedCamera.updateMatrixWorld()
  const rect = scissor.get(reflectedCamera, lakeBounds, 768, 480)
  assert(rect.x >= 0 && rect.y >= 0 && rect.x + rect.z <= 768 && rect.y + rect.w <= 480)
  if (eye.z > 200) assert(rect.z < 250 && rect.w < 140)
  for (let x = -18; x <= 18; x += 3) {
    for (let z = -68; z <= 68; z += 4) {
      const p = new Vector3(x, 0, z).project(reflectedCamera)
      if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1) continue
      assert((1 + p.x) * 384 >= rect.x && (1 + p.x) * 384 <= rect.x + rect.z)
      assert((1 + p.y) * 240 >= rect.y && (1 + p.y) * 240 <= rect.y + rect.w)
    }
  }
}
const bridge = new Mesh(geo, plain),
  flowers = bridge.clone(),
  distant = bridge.clone(),
  plane = bridge.clone()
bridge.scale.set(22, 2, 5)
flowers.userData.skipMirror = true
distant.position.x = 500
lake.add(bridge, flowers, distant, plane, light)
lake.updateMatrixWorld()
const reflectors = createReflectionScene()
const mirror = reflectors(lake, new Vector3(0, 10, 0), plane, lakeBounds)
assert.deepEqual(
  mirror.children.map((o) => o.id),
  [bridge.id, light.id],
)
assert(lake.children.every((obj) => obj.parent === lake && obj.visible))
assert.equal(reflectors(lake, new Vector3(500, 24, 0), plane, lakeBounds).children[0], bridge)
assert.equal(lake.children.length, 5)
const trim = new InstancedMesh(geo, plain, 3)
trim.userData.mirrorSizes = new Float32Array([2, 1, 0.01])
lake.add(trim)
const nearEye = new Vector3(0, 10, 0)
reflectors(lake, nearEye, plane, lakeBounds)
assert.equal(trim.count, 2)
reflectors.restore()
assert.equal(trim.count, 3)
console.log(
  'lighting: frame budget, shader variants, terrain seams, plant LOD, mirror culling and light assets passed',
)
