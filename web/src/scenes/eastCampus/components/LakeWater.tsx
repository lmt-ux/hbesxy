import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  Box3,
  Color,
  Frustum,
  Matrix4,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  TextureLoader,
  Uniform,
  Vector3,
} from 'three'
import { Water } from 'three/examples/jsm/objects/Water.js'
import { shore } from '../../../config/axisLevels'
import { ATMOSPHERE_PRESETS } from '../../../config/campusConfig'
import { metresPerUnit } from '../../../config/planScale'
import { useSceneContext } from '../../../context/SceneContext'
import { getLakeBedTexture, getLakeShoreField } from './water/waterTextures'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { createReflectionScene } from './water/reflectionScene'

const loader = new TextureLoader()
let waterNormalsCache: ReturnType<TextureLoader['load']> | null = null

function getWaterNormals() {
  if (!waterNormalsCache) {
    waterNormalsCache = loader.load('/assets/water/waternormals.jpg')
    waterNormalsCache.wrapS = waterNormalsCache.wrapT = RepeatWrapping
    waterNormalsCache.minFilter = LinearMipmapLinearFilter
    waterNormalsCache.magFilter = LinearFilter
    waterNormalsCache.generateMipmaps = true
    waterNormalsCache.anisotropy = 4
  }
  return waterNormalsCache
}

function buildPlanarLakeWater(shape: Shape) {
  const ultra =
    typeof location !== 'undefined' && new URLSearchParams(location.search).get('preset') === 'ultra'
  const geometry = new ShapeGeometry(shape, 24)
  geometry.computeBoundingBox()
  const water = new Water(geometry, {
    textureWidth: ultra ? 1280 : 768,
    textureHeight: ultra ? 800 : 480,
    waterNormals: getWaterNormals(),
    sunDirection: new Vector3(-213, 135, -148).normalize(),
    sunColor: 0xfff0d4,
    waterColor: 0x0b3330,
    distortionScale: 1.55,
    fog: false,
  })

  const mat = water.material
  mat.uniforms.size.value = 3.6
  mat.uniforms.uShore = new Uniform(getLakeShoreField())
  mat.uniforms.uBed = new Uniform(getLakeBedTexture())
  mat.uniforms.uBedTint = new Uniform(new Color('#d8d0b8'))
  mat.uniforms.uShallowTint = new Uniform(new Color('#1d5e57'))
  mat.uniforms.uLinearOutput = new Uniform(1)

  mat.fragmentShader = mat.fragmentShader
    .replace(
      'uniform vec3 waterColor;',
      `uniform vec3 waterColor;
      uniform sampler2D uShore;
      uniform sampler2D uBed;
      uniform vec3 uBedTint;
      uniform vec3 uShallowTint;
      uniform float uLinearOutput;`,
    )
    .replace(
      'vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );',
      `// Dual-scale calm lake swell + fine cross-wind capillary micro-ripples
      vec2 fineUvA = worldPosition.xz * 0.28 + vec2( time * 0.045, -time * 0.032 );
      vec2 fineUvB = worldPosition.xz * 0.62 + vec2( -time * 0.038, time * 0.052 );
      vec3 capA = texture2D( normalSampler, fineUvA ).xyz * 2.0 - 1.0;
      vec3 capB = texture2D( normalSampler, fineUvB ).xyz * 2.0 - 1.0;
      vec3 surfaceNormal = normalize( noise.xzy * vec3( 0.58, 2.25, 0.58 ) + ( capA.xzy * 0.16 + capB.xzy * 0.09 ) );`,
    )
    .replace(
      'sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );',
      `sunLight( surfaceNormal, eyeDirection, 220.0, 1.65, 0.34, diffuseLight, specularLight );`,
    )
    .replace(
      'vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );',
      `vec2 reflUv = clamp( mirrorCoord.xy / max( mirrorCoord.w, 0.0001 ) + distortion * 0.36, vec2( 0.002 ), vec2( 0.998 ) );
      vec3 reflectionSample = texture2D( mirrorSampler, reflUv ).rgb;`,
    )
    .replace(
      `float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
\t\t\t\t\tfloat rf0 = 0.3;
\t\t\t\t\tfloat reflectance = rf0 + ( 1.0 - rf0 ) * pow( ( 1.0 - theta ), 5.0 );
\t\t\t\t\tvec3 scatter = max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor;
\t\t\t\t\tvec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), ( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight ), reflectance);
\t\t\t\t\tvec3 outgoingLight = albedo;
\t\t\t\t\tgl_FragColor = vec4( outgoingLight, alpha );`,
      `float theta = clamp( dot( eyeDirection, surfaceNormal ), 0.0, 1.0 );
      float rf0 = 0.0204;
      float reflectance = rf0 + ( 1.0 - rf0 ) * pow( max( 1.0 - theta, 0.0001 ), 5.0 );

      vec2 wPlan = worldPosition.xz / ${metresPerUnit.toFixed(3)};
      vec4 wShoreSample = texture2D( uShore, clamp( ( wPlan - vec2( 296.0, -76.0 ) ) / vec2( 32.0, 114.0 ), 0.001, 0.999 ) );
      float wDepth = wShoreSample.r;
      float wShallow = 1.0 - smoothstep( 0.02, 0.74, wDepth );
      vec2 refractedUv = wPlan * vec2( 1.9, 1.45 ) + surfaceNormal.xz * 0.075;
      vec3 wPebbles = texture2D( uBed, refractedUv ).rgb;

      // Animated underwater solar caustics dancing on shallow pebbles
      vec2 cUv1 = worldPosition.xz * 0.36 + vec2( time * 0.055, time * 0.032 );
      vec2 cUv2 = worldPosition.xz * 0.44 - vec2( time * 0.042, -time * 0.048 );
      float cWave1 = texture2D( normalSampler, cUv1 ).z;
      float cWave2 = texture2D( normalSampler, cUv2 ).z;
      float caustics = pow( clamp( cWave1 * cWave2 * 1.45, 0.0001, 1.0 ), 4.2 ) * 0.85;
      float shadowMask = getShadowMask();
      vec3 bedLit = uBedTint * wPebbles * ( 0.84 + sunColor * caustics * shadowMask * wShallow );

      vec3 deepBody = mix( waterColor, uShallowTint, smoothstep( 0.0, 0.75, 1.0 - wDepth ) );
      vec3 bedTransmittance = exp(-vec3(3.1, 2.0, 2.6) * wDepth / max(theta, 0.16));
      vec3 refracted = mix( deepBody * ( 0.76 + 0.24 * theta ) + sunColor * diffuseLight * 0.075, bedLit, bedTransmittance * wShallow );
      refracted *= mix( 0.46, 1.0, shadowMask );

      float foamNoise = texture2D( normalSampler, worldPosition.xz * 0.55 + vec2( time * 0.03, -time * 0.02 ) ).r;
      float shoreFoam = ( 1.0 - smoothstep( 0.0, 0.065, wDepth ) ) * smoothstep( 0.35, 0.78, foamNoise ) * 0.28;

      vec3 reflected = reflectionSample * 0.96 + min( specularLight * ( 0.52 + 0.48 * reflectionSample ), vec3( 2.8 ) );
      vec3 outgoingLight = mix( refracted, reflected, clamp( reflectance * 0.94 + 0.064, 0.0, 0.96 ) );
      outgoingLight = mix( outgoingLight, vec3( 0.92, 0.95, 0.96 ) * mix( 0.5, 1.0, shadowMask ), shoreFoam );
      gl_FragColor = vec4( outgoingLight, alpha );`,
    )
    .replace(
      `#include <tonemapping_fragment>
\t\t\t\t\t#include <colorspace_fragment>`,
      `if ( uLinearOutput < 0.5 ) {
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    )

  const originalBeforeRender = water.onBeforeRender
  const reflectors = createReflectionScene(ultra)
  let renderingMirror = false
  const eye = new Vector3()
  const lake = new Box3()
  const frustum = new Frustum()
  const projection = new Matrix4()
  water.onBeforeRender = function (renderer, scene, camera, geo, material, group) {
    if (
      renderingMirror ||
      camera.userData.warming ||
      scene.overrideMaterial !== null ||
      !(camera as { isPerspectiveCamera?: boolean }).isPerspectiveCamera
    ) {
      return
    }
    // The lake is very long. Three's bounding sphere can overlap the view
    // even when all of the water is offscreen. Never reuse an old capture.
    lake.copy(geometry.boundingBox!).applyMatrix4(water.matrixWorld)
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!frustum.setFromProjectionMatrix(projection).intersectsBox(lake)) return
    eye.setFromMatrixPosition(camera.matrixWorld)
    renderingMirror = true
    try {
      const lightweight = useShaderPackStore.getState().renderTier === 'performance'
      const contents = reflectors(scene, eye, water, lake, lightweight)
      originalBeforeRender.call(this, renderer, contents, camera, geo, material, group)
    } finally {
      reflectors.restore()
      renderingMirror = false
    }
  }

  water.receiveShadow = true
  water.castShadow = false
  return { water, geometry }
}

export function LakeWater({ shape }: { shape: Shape }) {
  const { enableLighting } = useSceneContext()
  const timeOfDay = useShaderPackStore((s) => s.timeOfDay)
  const { water, geometry } = useMemo(() => buildPlanarLakeWater(shape), [shape])

  useEffect(() => {
    const preset = ATMOSPHERE_PRESETS[timeOfDay]
    const u = water.material.uniforms

    u.sunDirection.value.set(...preset.sunPos).normalize()
    u.sunColor.value.set(timeOfDay === 'sunset' ? preset.sunColor : '#fff0c8')
    u.waterColor.value.set('#18474b')
    u.uShallowTint.value.set('#437868')
    u.uBedTint.value.set('#d6cca8')
    u.distortionScale.value = 1.02
    u.uLinearOutput.value = enableLighting ? 1 : 0
  }, [water, enableLighting, timeOfDay])

  useEffect(
    () => () => {
      geometry.dispose()
      water.material.dispose()
    },
    [water, geometry],
  )

  useFrame((_, delta) => {
    water.material.uniforms.time.value += Math.min(delta, 0.05) * 0.78
  })

  return (
    <group position={[0, shore.water, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <primitive object={water} />
    </group>
  )
}
