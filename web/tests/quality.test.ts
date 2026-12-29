import assert from 'node:assert/strict'
import { DirectionalLight, Vector3 } from 'three'
import { aoSamplesFor, clarityFloor, densityFor, initialTier, mirrorWidth, profiles, tiers } from '../src/engine/performance/quality'
import { aerialBand, anchorShadow, campusCenter, shadowBands } from '../src/scenes/environment/lighting/shadowCache'
import { useShaderPackStore } from '../src/engine/shaderPack/shaderPackStore'
import { MENU_TABS, useUiStore } from '../src/store/uiStore'

// Clipping, detail LOD and adaptive resolution are independent user controls.
const pack = useShaderPackStore.getState()
pack.setViewRange('walkFar', 304)
pack.setViewRange('walkDetail', 999)
assert.equal(useShaderPackStore.getState().walkFar, 300)
assert.equal(useShaderPackStore.getState().walkDetail, 200)
pack.setDynamicResolution(false)
assert.equal(useShaderPackStore.getState().walkFar, 300)
pack.setViewRange('walkFar', Number.NaN)
assert.equal(useShaderPackStore.getState().walkFar, 2200)
assert.equal(useShaderPackStore.getState().walkDetail, 200)
pack.resetPack()
assert.equal(useShaderPackStore.getState().walkDetail, 100)
assert.equal(useShaderPackStore.getState().dynamicResolution, true)

assert.equal(initialTier(), 'balanced')
assert.equal(densityFor('balanced', 1920, 1080, 1), 1)
assert.equal(densityFor('ultra', 1920, 1080, 1), 1.5)
for (const [w, h, display] of [[1920, 1080, 1], [1536, 960, 2], [5120, 2880, 2]]) {
  let last = 0
  for (const tier of tiers) {
    const dpr = densityFor(tier, w, h, display)
    assert(dpr >= last && w * h * dpr ** 2 <= profiles[tier].maxPixels + 1)
    last = dpr
    useShaderPackStore.getState().setRenderTier(tier)
    assert.equal(useShaderPackStore.getState().renderTier, tier)
  }
}

// The clarity-first modes protect the main image before secondary effects.
assert.equal(clarityFloor('performance', 1200), .625)
assert.equal(clarityFloor('balanced', 1200) * 1200, 900)
assert.equal(clarityFloor('high', 1200) * 1200, 1080)
assert.equal(clarityFloor('ultra', 720), 1)
for (const t of tiers) {
  assert(mirrorWidth(t, true, false) <= mirrorWidth(t, false, false))
  assert.equal(mirrorWidth(t, true, true), 1280)
  for (const h of [480, 720, 960, 1440, 2160]) assert(clarityFloor(t,h)>0 && clarityFloor(t,h)<=1)
}
assert.equal(mirrorWidth('high', false, false), 1024)
assert.equal(mirrorWidth('high', true, false), 768)
assert.equal(aoSamplesFor('performance', true, false), 0)
assert.equal(aoSamplesFor('high', false, false), 12)
assert.equal(aoSamplesFor('high', true, false), 6)
assert.equal(aoSamplesFor('ultra', true, true), 24)

const sun = new DirectionalLight()
const dir = new Vector3(285, -118, 165).normalize()
sun.shadow.mapSize.set(2048, 2048)
anchorShadow(sun, 1, campusCenter, dir, true)
assert.equal(sun.shadow.camera.right, aerialBand.radius)
assert(sun.shadow.camera.far > aerialBand.depth + aerialBand.radius)
assert(aerialBand.split > new Vector3(186, 215, 252).distanceTo(campusCenter))
anchorShadow(sun, 1, new Vector3(18, 2, -40), dir)
assert.equal(sun.shadow.camera.right, shadowBands[1].radius)
assert.equal(sun.shadow.camera.far, 720)

const ui = useUiStore.getState()
assert.equal(ui.activeTab, 'map')
ui.cycleTab(-1)
assert.equal(useUiStore.getState().activeTab, 'tools')
ui.cycleTab(1)
assert.equal(useUiStore.getState().activeTab, MENU_TABS[0].id)
ui.setActiveTab('graphics')
ui.setLivePreviewGraphics(true)
ui.cycleTab(1)
assert.equal(useUiStore.getState().livePreviewGraphics, false)
assert.equal(useUiStore.getState().activeTab, 'controls')
console.log('PASS: quality budgets, aerial and ground shadow coverage, menu wrap and preview cleanup.')
