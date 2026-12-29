import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, WebGLRenderTarget, Matrix4, Uniform, Vector2, Vector3, Vector4, Texture, DirectionalLight, WebGLRenderer } from 'three'
import { ATMOSPHERE_PRESETS } from '../../../config/campusConfig'
import type { TimeOfDay } from '../../../domain/scene'
import { GLSL_CORE } from '../../../engine/shaderPack/glslCore'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { useTexture } from '@react-three/drei'
import { useLightingAtlas, CLOUD_UV } from '../../../engine/shaderPack/cloudTexture'
import { ExposureMeter } from './ExposureMeter'
import { BeamBuffer } from './BeamBuffer'
import { SKY_RADIANCE_GLSL, createSkyUniforms } from './skyModel'

const fragmentShader = /* glsl */ `
${GLSL_CORE}
${SKY_RADIANCE_GLSL}
${CLOUD_UV}
uniform sampler2D uCloudField;
uniform sampler2D uBeams;
uniform vec2 uBeamTexel;
uniform float uCloudTime;
uniform float uExposure;
uniform float uClipFar;
uniform sampler2D uMeter;
uniform vec3 uCameraPos;
uniform mat4 uInvProjection;
uniform mat4 uCameraWorld;
uniform vec4 uHaze;
uniform float uShadow;
uniform float uCover;
uniform float uSkyCover;
uniform float uSunScatter;
uniform vec4 uSunScreen;
uniform vec3 uShaftColor;

float viewDistance(float depth) {
  return -perspectiveDepthToViewZ(depth, cameraNear, uClipFar);
}

vec3 resolveBeams(vec2 uv, float depth) {
  if (uSunScreen.z <= .001) return vec3(0.);
  vec2 sum = vec2(0.);
  float d=min(viewDistance(depth),64.);
  for(int i=0;i<4;i++) {
    vec2 corner=vec2(float(i % 2),float(i / 2))-.5;
    vec2 tap=texture2D(uBeams,uv+corner*uBeamTexel).rg;
    float w=1./(1.+abs(tap.g-d)*1.75);
    sum+=vec2(tap.r*w,w);
  }
  return uShaftColor*(sum.x/max(sum.y,.001))*uSunScreen.z*uSunScreen.w;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const float depth, out vec4 outputColor) {
  float gain = texture2D(uMeter, vec2(.5)).r;
  float exposure = uExposure * (gain < .5 ? 1. : gain);
  vec4 view = uInvProjection * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec3 ray = mat3(uCameraWorld) * (view.xyz / max(abs(view.w), 1e-5));
  float dist = length(ray);
  vec3 dir = ray / max(dist, 1e-4);
  if (depth >= 0.999995) {
    // The sky shader already placed the solar aureole behind the cloud deck.
    outputColor = vec4(inputColor.rgb * exposure, inputColor.a);
    return;
  }

  vec3 world = uCameraPos + ray;

  // Preserve campus contrast while letting physical aerial haze layer the outer hills.
  vec2 outsideMin = max(vec2(-96.0, -295.0) - world.xz, vec2(0.0));
  vec2 outsideMax = max(world.xz - vec2(804.0, 375.0), vec2(0.0));
  float outerDist = length(outsideMin + outsideMax);
  float outerHaze = smoothstep(10.0, 145.0, outerDist);
  vec3 base = inputColor.rgb;
  // The sky and the shadow use the same wind, height and world-space coordinates.
  if (uShadow > .001) {
    vec2 uv = cloudUV(world,uSunDir,uCloudTime);
    float cloud = textureLod(uCloudField,uv,3.).r;
    base *= 1. - uShadow*smoothstep(uCover,uCover+.34,cloud);
  }

  // Aerial perspective has zero weight inside 38 m. Avoid the full sky
  // scattering evaluation on the foreground without skipping local shafts.
  vec3 col = base;
  if (dist > 38.) {
  // Physically-tinted exponential height haze + directional Rayleigh/Mie aerial perspective
  // Keeps near & mid-range campus buildings and trees 100% razor-sharp with zero milky wash,
  // while giving distant Enshi mountains rich layered atmospheric depth.
  float k = clamp(-uHaze.y * dir.y * dist, -20.0, 20.0);
  float column = dist * (abs(k) > 1e-3 ? (exp(k) - 1.0) / k : 1.0);
  float opticalDepth = uHaze.z * dist + uHaze.x * exp(-uHaze.y * max(uCameraPos.y, 0.0)) * column;
  float amount = min(1.0 - exp(-opticalDepth), uHaze.w)
    * smoothstep(40.0, mix(245.0, 180.0, outerHaze), dist);
  // Do not add an artificial distance-only grey veil on top of physical extinction.

  vec3 hazeDir = safeNormalize(vec3(dir.x, max(dir.y, 0.03), dir.z));
  vec3 skyScatter = skyRadiance(hazeDir, 0.0);
  float sunAlign = clamp(dot(dir, uSunDir), 0.0001, 1.0);
  float sunElev = clamp(uSunDir.y, 0.0, 1.0);
  float sunsetMix = 1.0 - smoothstep(0.08, 0.29, sunElev);
  // Cool Rayleigh blue distance veil in shaded/anti-solar directions, warm Mie golden mist toward the sun
  vec3 coolScatter = mix(uHorizon * vec3(0.56, 0.72, 0.96), uHorizon * vec3(0.45, 0.36, 0.56), sunsetMix);
  vec3 inScatter = mix(coolScatter, skyScatter * 0.86, 0.48 + 0.28 * smoothstep(0.0, 0.8, sunAlign));
  inScatter += uSunGlow * (uSunScatter * (safePow(sunAlign, 6.0) * 0.55 + safePow(sunAlign, 22.0) * 0.50) * smoothstep(72.0, 320.0, dist));

  col = mix(base, inScatter, amount);
  }
  // Silky bilaterally-denoised Tyndall shafts slice cleanly across deep shadows
  // without bleaching sunlit walls, windows, or foliage.
  if (dist > 4. && dot(dir,uSunDir) > .54 && uSunScreen.z > .001) {
    vec3 godRays = resolveBeams(uv,depth);
    float background = dot(base, vec3(.213,.715,.072));
    col += godRays * smoothstep(4.0, 18.0, dist) * (1.0 - 0.80 * smoothstep(0.08, 0.55, background));
  }

  // Fade to the same sky sampled behind the last visible geometry.
  if (uClipFar < 2200. && dist > uClipFar * .8) {
    vec3 horizon = skyRadiance(dir, 0.);
    if (dir.y > .01 && uSkyCover > 0.) {
      vec3 field = textureLod(uCloudField, cloudUV(uCameraPos,dir,uCloudTime), .22).rgb;
      horizon = cloudRadiance(horizon, field, dir, uSunDir, uSkyCover);
    }
    col = mix(col,softClampHDR(horizon,9.5),smoothstep(.8,.98,dist/uClipFar));
  }
  outputColor = vec4(col*exposure, inputColor.a);
}
`

function createUniforms() {
  const sky = createSkyUniforms(ATMOSPHERE_PRESETS.day, new Vector3(0, 1, 0))
  return new Map<string, Uniform>([
    ['uSunDir', sky.uSunDir],
    ['uHorizon', sky.uHorizon],
    ['uZenith', sky.uZenith],
    ['uSunGlow', sky.uSunGlow],
    ['uHorizonBand', sky.uHorizonBand],
    ['uCameraPos', new Uniform(new Vector3())],
    ['uInvProjection', new Uniform(new Matrix4())],
    ['uCameraWorld', new Uniform(new Matrix4())],
    ['uHaze', new Uniform(new Vector4())],
    ['uShadow', new Uniform(0)],
    ['uSkyCover', new Uniform(0)],
    ['uCover', new Uniform(0.24)],
    ['uSunScatter', new Uniform(0.24)],
    ['uSunScreen', new Uniform(new Vector4(0.5, 0.5, 0, 0))],
    ['uShaftColor', new Uniform(new Vector3(0.95, 0.86, 0.6))],
    ['uCloudField', new Uniform(null)],
    ['uCloudTime', new Uniform(0)],
    ['uMeter', new Uniform(null)],
    ['uClipFar', new Uniform(2200)],
    ['uExposure', new Uniform(1)],
    ['uBeams', new Uniform(null)],
    ['uBeamTexel', new Uniform(new Vector2())],
  ])
}

class AtmosphericPerspectiveEffect extends Effect {
  beams = new BeamBuffer()
  meter = new ExposureMeter()
  setDepthTexture(texture: Texture) {
    this.beams.uniforms.zBuffer.value = texture
  }
  setSize(width: number, height: number) {
    const w = Math.max(1, Math.ceil(width / this.divisor))
    const h = Math.max(1, Math.ceil(height / this.divisor))
    this.beams.setSize(w, h)
    this.uniforms.get('uBeamTexel')!.value.set(1 / w, 1 / h)
  }
  update(renderer: WebGLRenderer, input: WebGLRenderTarget, delta = 1/60) {
    this.uniforms.get('uMeter')!.value = this.meter.measure(
      renderer, input.texture, delta, useShaderPackStore.getState().autoExposure,
    )
    const gain = this.uniforms.get('uSunScreen')!.value as Vector4
    if (gain.z > 0 && !this.beams.draw(renderer)) gain.z = 0
  }
  dispose() {
    this.meter.dispose()
    this.beams.dispose()
    super.dispose()
  }
  constructor(private readonly divisor: number) {
    super('AtmosphericPerspectiveEffect', fragmentShader, {
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      blendFunction: BlendFunction.NORMAL,
      uniforms: createUniforms(),
    })
  }
}

const _camForward = new Vector3()

export function AtmosphericPerspective({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const cloud = useLightingAtlas()
  const jitter = useTexture('/assets/light/jitter.png')
  const tier = useShaderPackStore((s) => s.renderTier)
  const divisor = tier === 'performance' ? 4 : tier === 'balanced' ? 2.5 : 2
  const preset = useShaderPackStore(s => s.atmosphere)
  const effect = useMemo(() => new AtmosphericPerspectiveEffect(divisor), [divisor])

  useEffect(() => {
    const { uniforms } = effect
    uniforms.get('uBeams')!.value = effect.beams.target.texture
    uniforms.get('uCloudField')!.value = cloud
    effect.beams.uniforms.jitterMap.value = jitter
    const sunDir = uniforms.get('uSunDir')!.value as Vector3
    sunDir.set(...preset.sunPos).normalize()
    uniforms.get('uHorizon')!.value.set(...preset.sky.horizon)
    uniforms.get('uZenith')!.value.set(...preset.sky.zenith)
    uniforms.get('uSunGlow')!.value.set(...preset.sky.glow)
    uniforms.get('uHorizonBand')!.value.set(...preset.sky.band)
    uniforms
      .get('uHaze')!
      .value.set(preset.haze.density, preset.haze.falloff, preset.haze.base, preset.haze.max)
    uniforms.get('uCover')!.value = timeOfDay === 'day' ? 0.30 : 0.28
    uniforms.get('uSunScatter')!.value = timeOfDay === 'sunset' ? 0.20 : 0.16
    const shaftColor = uniforms.get('uShaftColor')!.value as Vector3
    const tint = new Color(preset.sunColor)
    shaftColor.set(Math.sqrt(tint.r), Math.sqrt(tint.g), Math.sqrt(tint.b))
  }, [effect, timeOfDay, jitter, cloud, preset])

  useFrame(({ camera, clock, scene }) => {
    const { uniforms } = effect
    camera.updateMatrixWorld()
    uniforms.get('uClipFar')!.value = camera.far
    uniforms.get('uInvProjection')!.value.copy(camera.projectionMatrixInverse)
    uniforms.get('uCameraWorld')!.value.copy(camera.matrixWorld)
    const camPos = uniforms.get('uCameraPos')!.value as Vector3
    camPos.setFromMatrixPosition(camera.matrixWorld)
    uniforms.get('uCloudTime')!.value = clock.elapsedTime

    const state = useShaderPackStore.getState()
    uniforms.get('uExposure')!.value = ATMOSPHERE_PRESETS[timeOfDay].exposure * 2 ** state.exposureBoost
    const sunDir = uniforms.get('uSunDir')!.value as Vector3
    const cover = state.lighting.clouds / 100
    uniforms.get('uSkyCover')!.value = cover
    uniforms.get('uCover')!.value = (timeOfDay === 'day' ? .30 : .28) + 1 - 2*cover
    uniforms.get('uShadow')!.value = Math.min(1,cover*1.76) * Math.min(1,state.sunGain) * (timeOfDay === 'day' ? 0.12 : 0.046)
    const facing = camera.getWorldDirection(_camForward).dot(sunDir)
    const beams = effect.beams
    if (!beams.light?.parent)
      beams.light = scene.children.find(
        (o): o is DirectionalLight => o instanceof DirectionalLight && o.castShadow,
      )
    beams.uniforms.invP.value.copy(camera.projectionMatrixInverse)
    beams.uniforms.cameraWorld.value.copy(camera.matrixWorld)
    beams.uniforms.sun.value.copy(sunDir)
    const gain = uniforms.get('uSunScreen')!.value as Vector4
    const strength = state.godRayIntensity * state.sunGain * (timeOfDay === 'sunset' ? 0.115 : 0.155)
    // Fade during turns and takeoff instead of switching the shafts on in a single frame.
    const facingFade = Math.max(0, Math.min(1, (facing - .24) / .22))
    const altitudeFade = Math.max(0, Math.min(1, (45 - camera.position.y) / 12))
    gain.set(0, 0, strength > .001 ? facingFade * altitudeFade : 0, strength)
  })

  return <primitive object={effect} />
}
