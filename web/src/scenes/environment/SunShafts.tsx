import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { easing } from 'maath'
import { metresPerUnit, world } from '../../config/planScale'
import { shore } from '../../config/axisLevels'
import { terrainService } from '../../service/terrainService'

/**
 * 丁达尔效应（Tyndall / crepuscular rays）:
 * - 屏幕空间真实光束交给后期 GodRays（太阳入镜时被建筑/树冠遮挡自然成束）；
 * - 少量极宽、极柔的散射光幕只在镜头朝向太阳时淡入，模拟湿润空气中的体积散射，
 *   太阳在身后/侧面时完全消失，避免“预设平行线”的贴片感；
 * - drei Sparkles 悬浮尘埃微粒，在逆光中闪烁。
 */
const shaftVert = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uLengthScale;
  attribute vec3 aBase;
  attribute float aLength;
  attribute float aWidth;
  attribute float aSeed;
  attribute float aGain;
  varying vec2 vUv;
  varying float vSeed;
  varying float vGain;
  varying float vFade;
  void main() {
    vec3 axis = normalize(uSunDir);
    float len = aLength * uLengthScale;
    vec3 center = aBase + axis * (uv.y * len);
    vec3 toCam = cameraPosition - center;
    float dist = length(toCam);
    vec3 viewDir = toCam / max(dist, 0.001);
    vec3 right = cross(axis, viewDir);
    float rLen = length(right);
    right = rLen > 0.001 ? right / rLen : normalize(cross(axis, vec3(0.0, 1.0, 0.0)));
    vec3 wp = center + right * ((uv.x - 0.5) * aWidth);
    // 只有镜头朝向太阳（逆光）时才出现：太阳在身后或侧面时衰减为 0
    float sunAlign = dot(-viewDir, axis);
    vFade = smoothstep(0.32, 0.94, sunAlign);
    vFade *= smoothstep(2.5, 14.0, dist);
    vUv = uv;
    vSeed = aSeed;
    vGain = aGain;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`
const shaftFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  varying float vGain;
  varying float vFade;
  float hash(float n) { return fract(sin(n) * 43758.5453123); }
  float vnoise(float x) {
    float i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
  }
  void main() {
    float x = vUv.x * 2.0 - 1.0;
    // 宽而柔的高斯散射幕，没有细亮“激光芯”
    float profile = exp(-x * x * 2.1);
    float ends = smoothstep(0.0, 0.26, vUv.y) * (1.0 - smoothstep(0.48, 1.0, vUv.y));
    // 缓慢流动的雾气浓淡，让光幕自然消散而不是几何条带
    float vapor = 0.68 + 0.32 * vnoise(vUv.x * 1.35 + vSeed * 11.0 + uTime * 0.035);
    float drift = 0.88 + 0.12 * sin(vUv.y * 5.0 - uTime * 0.25 + vSeed * 19.0);
    float a = profile * ends * vapor * drift * vGain * vFade * uOpacity;
    if (a < 0.001) discard;
    gl_FragColor = vec4(uColor * a, a);
  }
`

function buildShaftGeometry(sunset: boolean) {
  let seed = 20261224
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  // 逐区少量放置：湖面水汽、中央草坪、双至大道林荫、东区
  const zones = [
    { x0: 298, x1: 331, z0: -56, z1: 28, n: 6 },
    { x0: 62, x1: 168, z0: -26, z1: 26, n: 5 },
    { x0: 58, x1: 176, z0: -110, z1: -93, n: 5 },
    { x0: 344, x1: 430, z0: -44, z1: 38, n: 4 },
  ]
  const count = zones.reduce((sum, z) => sum + z.n, 0)
  const base = new Float32Array(count * 3)
  const length = new Float32Array(count)
  const width = new Float32Array(count)
  const phase = new Float32Array(count)
  const gain = new Float32Array(count)
  let i = 0
  for (const zone of zones) {
    for (let j = 0; j < zone.n; j++, i++) {
      const px = zone.x0 + rnd() * (zone.x1 - zone.x0)
      const pz = zone.z0 + rnd() * (zone.z1 - zone.z0)
      const ground = Math.max(terrainService.getHeight(px, pz), shore.water)
      base[i * 3] = px * metresPerUnit
      base[i * 3 + 1] = ground + 0.3 + rnd() * 2.0
      base[i * 3 + 2] = pz * metresPerUnit
      length[i] = 18 + rnd() * 14
      width[i] = (sunset ? 3.8 : 4.8) + rnd() * (sunset ? 3.6 : 4.4)
      phase[i] = rnd()
      gain[i] = 0.5 + rnd() * 0.5
    }
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
      3,
    ),
  )
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.instanceCount = count
  geometry.setAttribute('aBase', new THREE.InstancedBufferAttribute(base, 3))
  geometry.setAttribute('aLength', new THREE.InstancedBufferAttribute(length, 1))
  geometry.setAttribute('aWidth', new THREE.InstancedBufferAttribute(width, 1))
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(phase, 1))
  geometry.setAttribute('aGain', new THREE.InstancedBufferAttribute(gain, 1))
  return geometry
}

export function SunShafts({
  sunPos,
  sunset = false,
}: {
  sunPos: [number, number, number]
  sunset?: boolean
}) {
  const sunDir = useMemo(() => new THREE.Vector3(...sunPos).normalize(), [sunPos])
  const geometry = useMemo(() => buildShaftGeometry(sunset), [sunset])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSunDir: { value: new THREE.Vector3(0, 1, 0) },
          uColor: { value: new THREE.Color() },
          uOpacity: { value: 0 },
          uTime: { value: 0 },
          uLengthScale: { value: 1 },
        },
        vertexShader: shaftVert,
        fragmentShader: shaftFrag,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  )
  useEffect(() => {
    const u = material.uniforms
    u.uSunDir.value.copy(sunDir)
    u.uLengthScale.value = sunset ? 1.28 : 1
    if (sunset) u.uColor.value.setRGB(1.0, 0.62, 0.34).multiplyScalar(0.95)
    else u.uColor.value.setRGB(1.0, 0.9, 0.72).multiplyScalar(0.62)
  }, [material, sunDir, sunset])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  useFrame(({ clock }, delta) => {
    material.uniforms.uTime.value = clock.elapsedTime
    easing.damp(material.uniforms.uOpacity, 'value', sunset ? 0.24 : 0.14, 0.45, Math.min(delta, 0.08))
  })
  const motes = useMemo(
    () => [
      { position: world([86, 8, 0]), scale: [66, 15, 66], count: 150 },
      { position: world([112, 4.5, -101]), scale: [96, 7, 16], count: 100 },
      { position: world([306, 1.6, -12]), scale: [38, 8, 66], count: 120 },
      { position: world([372, 6, 8]), scale: [76, 13, 76], count: 110 },
    ],
    [],
  )
  return (
    <>
      <mesh
        geometry={geometry}
        material={material}
        frustumCulled={false}
        renderOrder={4}
        raycast={() => null}
      />
      {motes.map((m, i) => (
        <Sparkles
          key={i}
          position={m.position}
          scale={m.scale as [number, number, number]}
          count={m.count}
          size={sunset ? 2.0 : 1.6}
          speed={0.2}
          opacity={sunset ? 0.4 : 0.28}
          noise={0.7}
          color={sunset ? '#ffd19a' : '#fff2d4'}
        />
      ))}
    </>
  )
}
