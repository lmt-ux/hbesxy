import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CSM } from 'three/examples/jsm/csm/CSM.js'
import {
  attachCascadedMaterial,
  detachCascadedMaterial,
  isCascadedMaterial,
} from '../../../service/cascadedMaterial'
import { aerialBand, anchorShadow, campusCenter, radialCascades, shadowBands } from './shadowCache'
import { captureUltra, profiles } from '../../../engine/performance/quality'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { useRefreshPulse } from './refreshPulse'

const ORIGINAL_LIGHTS_FRAGMENT_BEGIN = THREE.ShaderChunk.lights_fragment_begin
const ORIGINAL_LIGHTS_PARS_BEGIN = THREE.ShaderChunk.lights_pars_begin

// Cache near and far cascades independently. Large moves and changes of sun direction
// invalidate both shadow maps. Ultra mode uses four cascades.
export function CascadedSunLight({
  sunPos,
  sunColor,
  intensity,
  onGodraysLight,
}: {
  sunPos: [number, number, number]
  sunColor: string
  intensity: number
  onGodraysLight?: (light: THREE.DirectionalLight | null) => void
}) {
  const { camera, scene, gl } = useThree()
  const tier = useShaderPackStore((s) => s.renderTier)
  const ultra = captureUltra && tier === 'ultra'
  const softness = useShaderPackStore(s => s.lighting.softness)
  const initialSun = useRef({ sunPos, sunColor, intensity })
  const last = useMemo(
    () => ({
      aerial: false,
      fov: -1,
      aspect: -1,
      near: -1,
      far: -1,
      scanTime: 0,
      farPos: new THREE.Vector3(Infinity, Infinity, Infinity),
      scansDone: 0,
      frameTick: 0,
      shadowDirty: true,
      pos: new THREE.Vector3(Infinity, Infinity, Infinity),
    }),
    [],
  )
  const csmRef = useRef<CSM | null>(null)
  const patchedRef = useRef<Set<THREE.Material>>(new Set())
  const skippedRef = useRef<WeakSet<THREE.Material>>(new WeakSet())
  const applyRef = useRef<() => boolean>(() => false)
  const programsRef = useRef(-1)

  useRefreshPulse(() => {
    last.shadowDirty = true
  })

  useLayoutEffect(() => {
    const { sunPos: initPos, sunColor: initCol, intensity: initInt } = initialSun.current
    const dir = new THREE.Vector3(-initPos[0], -initPos[1], -initPos[2]).normalize()
    const cascades = ultra ? 4 : 2
    const csm = new CSM({
      maxFar: ultra ? 510 : shadowBands[1].split,
      cascades,
      mode: 'custom',
      customSplitsCallback: (_, _near, _far, breaks) => {
        if (ultra) breaks.push(0.057, 0.18, 0.44, 1)
        else breaks.push(shadowBands[0].split / _far, 1)
      },
      parent: scene,
      shadowMapSize: Math.min(ultra ? 4096 : 2048, gl.capabilities.maxTextureSize),
      lightDirection: dir,
      lightIntensity: initInt,
      lightMargin: ultra ? 385 : 128,
      lightFar: ultra ? 1560 : 720,
      shadowBias: -0.000012,
      camera: camera as THREE.PerspectiveCamera,
    })
    csm.fade = true
    if (!ultra)
      THREE.ShaderChunk.lights_fragment_begin = radialCascades(THREE.ShaderChunk.lights_fragment_begin)
    const color = new THREE.Color(initCol)
    const normalBiases = ultra ? [0.009, 0.023, 0.052, 0.105] : [0.014, 0.072]
    const depthBiases = ultra ? [0.006, 0.014, 0.034, 0.074] : [0.008, 0.036]
    csm.lights.forEach((light, index) => {
      light.color.copy(color)
      light.shadow.normalBias = normalBiases[index] ?? 0.068
      light.shadow.bias = -(depthBiases[index] ?? 0.044) / csm.lightFar
      light.shadow.autoUpdate = ultra
      light.shadow.needsUpdate = true
    })

    // Default quality refreshes only dirty shadows.
    const prevAutoUpdate = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = ultra
    gl.shadowMap.needsUpdate = true

    last.aerial = false
    last.fov = -1
    last.scanTime = 0
    last.scansDone = 0
    last.frameTick = 0
    last.shadowDirty = true
    last.pos.set(Infinity, Infinity, Infinity)
    csmRef.current = csm
    onGodraysLight?.(csm.lights[1] ?? csm.lights[0] ?? null)

    const patched = patchedRef.current
    patched.clear()
    const skipped = new WeakSet<THREE.Material>()
    skippedRef.current = skipped

    const applyToScene = () => {
      let added = false
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const mat of mats) {
          if (!mat || skipped.has(mat) || isCascadedMaterial(mat)) continue
          if (!(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) {
            skipped.add(mat)
            continue
          }
          attachCascadedMaterial(csm, mat)
          patched.add(mat)
          added = true
        }
      })
      return added
    }
    applyRef.current = applyToScene
    applyToScene()
    const catchUpTimer = window.setTimeout(() => {
      if (applyToScene()) {
        last.shadowDirty = true
      }
    }, 1800)

    return () => {
      window.clearTimeout(catchUpTimer)
      gl.shadowMap.autoUpdate = prevAutoUpdate
      gl.shadowMap.needsUpdate = true
      onGodraysLight?.(null)
      applyRef.current = () => false
      for (const light of csm.lights) light.shadow.dispose()
      csm.remove()
      csm.dispose()
      patched.forEach(detachCascadedMaterial)
      patched.clear()
      THREE.ShaderChunk.lights_fragment_begin = ORIGINAL_LIGHTS_FRAGMENT_BEGIN
      THREE.ShaderChunk.lights_pars_begin = ORIGINAL_LIGHTS_PARS_BEGIN
      csmRef.current = null
    }
  }, [camera, scene, gl, last, onGodraysLight, ultra])

  // Keep the material hooks and shaders intact when only the texel budget changes.
  useLayoutEffect(() => {
    if (ultra) return
    csmRef.current?.lights.forEach(({ shadow }, index) => {
      const size = Math.min(profiles[tier].shadow[index], gl.capabilities.maxTextureSize)
      if (shadow.mapSize.x === size) return
      shadow.mapSize.set(size, size)
      shadow.map?.setSize(size, size)
      shadow.needsUpdate = true
      gl.shadowMap.needsUpdate = last.shadowDirty = true
    })
  }, [tier, gl, last, ultra])

  // PCF filters the existing depth texture. A radius edit needs no new shadow map.
  useLayoutEffect(() => {
    csmRef.current?.lights.forEach(light => { light.shadow.radius = softness / 35 })
  }, [softness, ultra, gl, camera, scene])

  useEffect(() => {
    const csm = csmRef.current
    if (!csm) return
    csm.lightDirection.set(-sunPos[0], -sunPos[1], -sunPos[2]).normalize()
    csm.lightIntensity = intensity
    const color = new THREE.Color(sunColor)
    for (const light of csm.lights) {
      light.color.copy(color)
      light.intensity = intensity
      light.shadow.needsUpdate = true
    }
    camera.updateMatrixWorld()
    if (csm.cascades > 2) csm.update()
    gl.shadowMap.needsUpdate = true
    last.shadowDirty = true
    last.fov = -1
  }, [sunPos[0], sunPos[1], sunPos[2], sunColor, intensity, last, camera, gl, ultra])

  useFrame(() => {
    const csm = csmRef.current
    if (!csm) return
    last.frameTick++

    const now = performance.now()
    const programs = gl.info.programs?.length ?? 0
    if (programs !== programsRef.current || (last.scansDone < 5 && now - last.scanTime > 900)) {
      programsRef.current = programs
      last.scanTime = now
      last.scansDone++
      if (applyRef.current()) {
        last.shadowDirty = true
      }
    }

    if (csm.cascades === 2) {
      // Hysteresis prevents two expensive redraws when hovering near the boundary.
      const aerial = camera.position.y > (last.aerial ? 65 : 85)
      const range = aerial ? aerialBand.split : shadowBands[1].split
      if (range !== csm.maxFar) {
        last.aerial = aerial
        csm.maxFar = range
        last.fov = -1
        const shadow = csm.lights[1].shadow
        shadow.normalBias = aerial ? 0.17 : 0.072
        shadow.bias = aerial ? -0.09 / 1320 : -0.036 / 720
      }
    }
    const { fov, aspect, near, far: clipFar } = camera as THREE.PerspectiveCamera
    if (last.fov !== fov || last.aspect !== aspect || last.near !== near || last.far !== clipFar) {
      csm.updateFrustums()
      Object.assign(last, { fov, aspect, near, far: clipFar })
      last.shadowDirty = true
    }

    // Periodic initial settle passes while Suspense assets finish streaming in
    if (last.frameTick === 2) {
      last.shadowDirty = true
    }

    if (csm.cascades > 2) {
      camera.updateMatrixWorld()
      csm.update()
      last.shadowDirty = false
      return
    }

    if (last.aerial) {
      if (last.shadowDirty) {
        anchorShadow(csm.lights[0], 0, camera.position, csm.lightDirection)
        anchorShadow(csm.lights[1], 1, campusCenter, csm.lightDirection, true)
        gl.shadowMap.needsUpdate = true
        last.shadowDirty = false
      }
      return
    }

    const nearSq = last.pos.distanceToSquared(camera.position)
    const farSq = last.farPos.distanceToSquared(camera.position)
    const refreshNear = last.shadowDirty || nearSq >= shadowBands[0].travel ** 2
    // Stagger the far refresh except when arriving in a new area.
    const far = last.shadowDirty || farSq > 32 ** 2 || (!refreshNear && farSq >= shadowBands[1].travel ** 2)
    if (refreshNear) {
      anchorShadow(csm.lights[0], 0, camera.position, csm.lightDirection)
      last.pos.copy(camera.position)
    }
    if (far) {
      anchorShadow(csm.lights[1], 1, camera.position, csm.lightDirection)
      last.farPos.copy(camera.position)
    }
    if (refreshNear || far) gl.shadowMap.needsUpdate = true
    last.shadowDirty = false
  })

  return null
}
