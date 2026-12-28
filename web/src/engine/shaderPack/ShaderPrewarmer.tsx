import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { getFilmicLut } from '../../scenes/environment/lighting/filmicLut'
import { useShaderPackStore } from './shaderPackStore'
import { alternateProbes } from './localLighting'
import { useSceneContext } from '../../context/SceneContext'

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

// Representative objects retain instancing, skinning, UV channels, custom
// onBeforeCompile and CSM hooks. Never reparent a live campus mesh.
export function collectVariants(scene: THREE.Scene) {
  const seen = new Set<string>()
  const variants: THREE.Mesh[] = []
  scene.traverseVisible((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    const mats: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material]
    const features = mats.map((m) => {
      const physical = m as THREE.MeshPhysicalMaterial
      const maps = Object.entries(m)
        .filter(([, t]) => t?.isTexture)
        .map(([id, t]) => id + t.channel)
      return [
        m.type,
        m instanceof THREE.ShaderMaterial ? m.vertexShader : '',
        m instanceof THREE.ShaderMaterial ? m.fragmentShader : '',
        m.customProgramCacheKey(),
        m.side,
        m.transparent,
        m.alphaTest > 0,
        m.alphaToCoverage,
        m.alphaHash,
        m.vertexColors,
        m.toneMapped,
        physical.clearcoat > 0,
        physical.transmission > 0,
        physical.flatShading,
        JSON.stringify(m.defines),
        maps.join(','),
      ].join('|')
    })
    const key = [
      obj.type,
      obj instanceof THREE.InstancedMesh,
      obj instanceof THREE.InstancedMesh && !!obj.instanceColor,
      obj instanceof THREE.SkinnedMesh,
      Object.entries(obj.geometry.morphAttributes)
        .map(([name, attr]) => name + (Array.isArray(attr) ? attr.length : 0))
        .join(','),
      Object.keys(obj.geometry.attributes).join(','),
      ...features,
    ].join(':')
    if (seen.has(key)) return
    seen.add(key)
    variants.push(obj)
  })
  return variants
}

function label(mesh: THREE.Mesh) {
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
  const key = mat.customProgramCacheKey()
  if (key.includes('asphalt')) return '湿滑路面与局部反射'
  if (/leaf|grass|canopy|bark/.test(key)) return '树冠透光与林下遮蔽'
  if (mesh.type === 'Water' || (mat instanceof THREE.ShaderMaterial && mat.uniforms?.mirrorSampler))
    return '湖面折射与波纹'
  if (mat instanceof THREE.MeshPhysicalMaterial) return '建筑、玻璃与车漆'
  return '校园材质与投影'
}

export function ShaderPrewarmer({ skip = false }: { skip?: boolean }) {
  const { gl, scene, camera, invalidate } = useThree()
  const { enableLighting } = useSceneContext()
  const [generation, restart] = useState(0)
  const frames = useRef(0)

  // A positive-priority subscriber owns the frame even while the composer is
  // disabled. This prevents R3F's implicit full-scene render during compilation.
  useFrame(() => {
    const state = useShaderPackStore.getState()
    if (state.contextLost || (!skip && !state.prewarmReady && !state.drawAllowed)) return
    if (!enableLighting) gl.render(scene, camera)
    frames.current++
  }, 2)

  useEffect(() => {
    const canvas = gl.domElement
    let cancelled = false
    const store = useShaderPackStore.getState()
    const lost = (event: Event) => {
      event.preventDefault()
      cancelled = true
      useShaderPackStore.setState({
        contextLost: true,
        prewarmReady: false,
        drawAllowed: false,
        prewarmProgress: 0,
        prewarmDone: 0,
        prewarmTotal: 0,
        prewarmLabel: '等待图形设备恢复…',
      })
    }
    const restored = () => {
      // Cached cascades have automatic updates disabled. Rebuild each map
      // after a reset, even when the camera hasn't moved.
      scene.traverse((obj) => {
        if (obj instanceof THREE.DirectionalLight && obj.castShadow) obj.shadow.needsUpdate = true
      })
      gl.shadowMap.needsUpdate = true
      useShaderPackStore.setState({ contextLost: false })
      restart((n) => n + 1)
      invalidate()
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)

    async function warm() {
      if (store.contextLost) return
      if (skip || store.prewarmReady) {
        store.markPrewarmReady()
        return
      }
      useShaderPackStore.setState({ prewarmReady: false, drawAllowed: false })
      store.setPrewarmStatus(4, '准备环境光与场景材质', 0, 0)
      await nextFrame()
      if (cancelled) return
      scene.updateMatrixWorld(true)
      const variants = collectVariants(scene)
      // compileAsync links programs but doesn't upload off-camera vertex data
      // or bind their texture maps. Cover the horizontal field in small views.
      const sweep =
        camera instanceof THREE.PerspectiveCamera && camera.position.y < 45
          ? [Math.PI / 2, Math.PI, -Math.PI / 2, 0]
          : []
      const total = variants.length + 3 + sweep.length
      const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType })
      try {
        gl.initTexture(getFilmicLut('day', 'cinema'))
        gl.initTexture(getFilmicLut('sunset', 'cinema'))
        store.setPrewarmStatus(8, '日光与黄昏环境贴图', 1, total)
        // Warm Three's per-renderer PMREM cache in an isolated scene.
        // Never swap the live scene's environment during async compilation.
        const alternate = alternateProbes.get(scene)
        if (alternate) {
          await nextFrame()
          if (cancelled) return
          const probe = new THREE.Scene()
          probe.environment = alternate
          const surface = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshStandardMaterial())
          probe.add(surface)
          try {
            await gl.compileAsync(probe, camera)
          } finally {
            surface.material.dispose()
            surface.geometry.dispose()
          }
        }
        // A driver can finish linking the previous batch while the next
        // frame submits work. Bound the queue and report completed batches.
        const parallel = gl.extensions.has('KHR_parallel_shader_compile')
        const queue: { end: number; ready: Promise<unknown> }[] = []
        let count = parallel ? 3 : 1
        for (let i = 0; i < variants.length || queue.length;) {
          if (i === variants.length || queue.length >= (parallel ? 3 : 1)) {
            const { end, ready } = queue.shift()!
            await ready
            if (cancelled) return
            store.setPrewarmStatus(
              8 + Math.round((end / variants.length) * 78),
              label(variants[end - 1]),
              end + 1,
              total,
            )
            continue
          }
          await nextFrame()
          if (cancelled) return
          const batch = new THREE.Group()
          batch.children = variants.slice(i, i + count)
          const previous = gl.getRenderTarget()
          const start = performance.now()
          try {
            if (enableLighting) gl.setRenderTarget(target)
            const ready = parallel
              ? gl.compileAsync(batch, camera, scene)
              : Promise.resolve(gl.compile(batch, camera, scene))
            i += batch.children.length
            queue.push({ end: i, ready })
          } finally {
            gl.setRenderTarget(previous)
          }
          const elapsed = performance.now() - start
          count = elapsed > 5 || !parallel ? 1 : Math.min(5, count + 1)
        }
      } catch (err) {
        if (cancelled) return
        console.warn('部分着色器将随首帧编译', err)
      } finally {
        target.dispose()
      }
      if (cancelled) return
      store.setPrewarmStatus(89, '绘制阴影、光束与首帧', variants.length + 2, total)
      gl.shadowMap.needsUpdate = true
      const baseline = frames.current
      useShaderPackStore.setState({ drawAllowed: true })
      invalidate()
      while (!cancelled && frames.current < baseline + 3) await nextFrame()
      if (cancelled) return
      if (sweep.length) {
        const proxy = new THREE.PerspectiveCamera(86, 1.5, camera.near, camera.far)
        proxy.position.copy(camera.position)
        proxy.layers.mask = camera.layers.mask
        proxy.userData.warming = true
        const heading = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ').y
        const buffer = new THREE.WebGLRenderTarget(24, 16, { type: THREE.HalfFloatType })
        try {
          for (const [i, yaw] of sweep.entries()) {
            store.setPrewarmStatus(90 + i * 2, '上传周围道路、建筑与树冠', variants.length + 2 + i, total)
            await nextFrame()
            if (cancelled) return
            proxy.rotation.set(0, heading + yaw, 0)
            const previous = gl.getRenderTarget()
            const auto = gl.shadowMap.autoUpdate
            const dirty: boolean = gl.shadowMap.needsUpdate
            try {
              gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false
              gl.setRenderTarget(buffer)
              gl.render(scene, proxy)
            } finally {
              gl.shadowMap.autoUpdate = auto
              gl.shadowMap.needsUpdate = dirty
              gl.setRenderTarget(previous)
            }
          }
        } catch (err) {
          if (!cancelled) console.warn('部分远景资源将在漫游时载入', err)
        } finally {
          buffer.dispose()
        }
        await nextFrame()
        if (cancelled) return
      }
      store.setPrewarmStatus(100, '校园已就绪', total, total)
      store.markPrewarmReady()
    }
    void warm()
    return () => {
      cancelled = true
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, scene, camera, invalidate, skip, generation, enableLighting])
  return null
}
