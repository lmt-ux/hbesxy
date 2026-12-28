import assert from 'node:assert/strict'
import { DirectionalLight, Vector3 } from 'three'
import { densityFor, initialTier, profiles, tiers } from '../src/engine/performance/quality'
import { aerialBand, anchorShadow, campusCenter, shadowBands } from '../src/scenes/environment/lighting/shadowCache'
import { useShaderPackStore } from '../src/engine/shaderPack/shaderPackStore'
import { MENU_TABS, useUiStore } from '../src/store/uiStore'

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
