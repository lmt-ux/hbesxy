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
import { metresPerUnit } from '../../../config/planScale'
import { useSceneContext } from '../../../context/SceneContext'
import { getLakeBedTexture, getLakeShoreField } from './water/waterTextures'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { captureUltra, mirrorWidth } from '../../../engine/performance/quality'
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
  const ultra = captureUltra
  const geometry = new ShapeGeometry(shape, 24)
  geometry.computeBoundingBox()
  const initialWidth = mirrorWidth(useShaderPackStore.getState().renderTier, false, ultra)
  const water = new Water(geometry, {
    textureWidth: initialWidth,
    textureHeight: Math.round(initialWidth * .625),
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
      `// Short wind lanes travel across the lake; sheltered patches stay reflective.
      vec2 wPlan = worldPosition.xz / ${metresPerUnit.toFixed(3)};
      vec4 wShoreSample = texture2D( uShore, clamp( ( wPlan - vec2( 296.0, -76.0 ) ) / vec2( 32.0, 114.0 ), 0.001, 0.999 ) );
      float wDepth = wShoreSample.r;
      vec2 flow = wShoreSample.ba * 2.0 - 1.0;
      vec2 wind = normalize(vec2(0.79, 0.48) + flow * 0.18);
      vec2 across = vec2(-wind.y, wind.x);
      vec2 lakeXY = worldPosition.xz - vec2(372.0,-29.0);
      float along = dot(lakeXY, wind), crossLane = dot(lakeXY, across);
      float gustEnvelope = smoothstep(-0.2,0.84,0.62*sin(along*0.32-time*0.43+0.7*sin(crossLane*0.15))
        +0.38*sin(crossLane*0.61+along*0.11-time*0.17));
      float ripplePhase = along*10.1 - time*2.05 + 0.86*sin(crossLane*1.03+time*0.28);
      float detail = 1.0 - smoothstep(0.5,2.85,fwidth(ripplePhase));
      float ripple = (0.006 + 0.043*gustEnvelope) * cos(ripplePhase) * detail;
      float crossRipple = 0.010*cos(crossLane*5.1+along*1.65-time*1.25)*detail;
      vec2 cap = texture2D(normalSampler, lakeXY*0.24+wind*time*0.018).rg*2.0-1.0;
      vec2 slopes = noise.xy*0.048
        + wind*(0.012*cos(along*1.18-time*0.55)+ripple)
        + across*crossRipple + cap*(0.006+0.020*gustEnvelope)*detail;
      vec3 surfaceNormal = normalize(vec3(slopes.x,1.0,slopes.y));`,
    )
    .replace(
      'sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );',
      `sunLight( surfaceNormal, eyeDirection, 184.0, 0.64, 0.34, diffuseLight, specularLight );`,
    )
    .replace(
      'vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );',
      `vec2 reflUv = clamp( mirrorCoord.xy / max( mirrorCoord.w, 0.0001 ) + distortion * 0.71, vec2( 0.002 ), vec2( 0.998 ) );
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
      vec3 refracted = mix( deepBody * ( 0.76 + 0.24 * theta ) + diffuseLight * 0.075, bedLit, bedTransmittance * wShallow );
      refracted *= mix( 0.46, 1.0, shadowMask );

      float foamNoise = texture2D( normalSampler, worldPosition.xz * 0.55 + vec2( time * 0.03, -time * 0.02 ) ).r;
      float shoreFoam = wShoreSample.g * (1.0 - smoothstep(0.0,0.05,wDepth)) * smoothstep(0.55,0.85,foamNoise) * (0.012+0.018*gustEnvelope);

      vec3 reflected = reflectionSample * 0.96 + min( specularLight * shadowMask * ( 0.52 + 0.48 * reflectionSample ), vec3( 2.8 ) );
      vec3 outgoingLight = mix( refracted, reflected, clamp( reflectance * 0.94 + 0.10, 0.0, 0.96 ) );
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
      const { renderTier, qualityPressure } = useShaderPackStore.getState()
      reflectors.resize(mirrorWidth(renderTier, qualityPressure, ultra))
      const lightweight = renderTier === 'performance'
      const contents = reflectors(scene, eye, water, lake, lightweight)
      originalBeforeRender.call(this, renderer, contents, camera, geo, material, group)
    } finally {
      reflectors.restore()
      renderingMirror = false
    }
  }

  water.receiveShadow = true
  water.castShadow = false
  return { water, geometry, disposeMirror: reflectors.dispose }
}

export function LakeWater({ shape }: { shape: Shape }) {
  const { enableLighting } = useSceneContext()
  const timeOfDay = useShaderPackStore((s) => s.timeOfDay)
  const preset = useShaderPackStore(s => s.atmosphere)
  const gain = useShaderPackStore(s => s.sunGain)
  const { water, geometry, disposeMirror } = useMemo(() => buildPlanarLakeWater(shape), [shape])

  useEffect(() => {
    const u = water.material.uniforms

    u.sunDirection.value.set(...preset.sunPos).normalize()
    u.sunColor.value.set(preset.sunColor).multiplyScalar(gain)
    u.waterColor.value.set('#34463b')
    u.uShallowTint.value.set('#64745c')
    u.uBedTint.value.set('#c7bfa8')
    u.distortionScale.value = 0.88
    u.uLinearOutput.value = enableLighting ? 1 : 0
  }, [water, enableLighting, timeOfDay, preset, gain])

  useEffect(
    () => () => {
      disposeMirror()
      geometry.dispose()
      water.material.dispose()
    },
    [water, geometry, disposeMirror],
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
