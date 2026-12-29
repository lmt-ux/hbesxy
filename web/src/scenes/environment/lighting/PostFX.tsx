import {
  Bloom,
  EffectComposer,
  LUT,
  N8AO,
  SMAA,
  SSR,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing'
import { BloomEffect, SMAAPreset, ToneMappingMode } from 'postprocessing'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { EffectComposer as Composer } from 'postprocessing'
import * as THREE from 'three'
import type { SceneAtmospherePreset } from '../../../config/campusConfig'
import type { TimeOfDay } from '../../../domain/scene'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { aoSamplesFor, captureUltra, profiles } from '../../../engine/performance/quality'
import { AtmosphericPerspective } from '../atmosphere/AtmosphericPerspective'
import { CasSharpen } from './CasSharpen'
import { getFilmicLut } from './filmicLut'

// A lone NaN/Inf in a half-float scene target can poison every mip of bloom.
// Sanitize the existing bright-pass output, before the first downsample. Finite
// highlights (including HDR values above one) stay untouched; no extra pass.
const guardedBloom = new WeakSet<BloomEffect>()
function guardBloomExtraction(effect: unknown) {
  if (!(effect instanceof BloomEffect) || guardedBloom.has(effect)) return
  const material = effect.luminanceMaterial
  material.fragmentShader = `#define main originalBloomBrightPass
${material.fragmentShader}
#undef main
void main() {
  originalBloomBrightPass();
  if (any(isnan(gl_FragColor)) || any(isinf(gl_FragColor))) gl_FragColor = vec4(0.0);
}`
  material.needsUpdate = true
  guardedBloom.add(effect)
}

// Keep the lighting buffer linear through occlusion, volumetric rays, haze and bloom.
// Apply AgX tone mapping and filmic 3D LUT only once after all HDR operations.
export function PostFX({
  hq,
  timeOfDay,
  preset,
}: {
  hq: boolean
  timeOfDay: TimeOfDay
  preset: SceneAtmospherePreset
}) {
  const composer = useRef<Composer>(null)
  const lastDpr = useRef(0)
  const drawAllowed = useShaderPackStore((s) => s.drawAllowed)
  const contextLost = useShaderPackStore((s) => s.contextLost)
  useFrame(({ size, viewport }) => {
    if (lastDpr.current !== viewport.dpr && composer.current) {
      composer.current.setSize(size.width, size.height)
      lastDpr.current = viewport.dpr
    }
  })
  const isSunset = timeOfDay === 'sunset'
  const renderTier = useShaderPackStore((s) => s.renderTier)
  const ultra = captureUltra && renderTier === 'ultra'
  const profile = profiles[renderTier]
  const pressure = useShaderPackStore((s) => s.qualityPressure) && !ultra
  const fullAo = renderTier === 'ultra' && !pressure
  const filmFilter = useShaderPackStore((s) => s.filmFilter)
  const neutral = filmFilter === 'neutral'
  const lut = useMemo(() => filmFilter === 'neutral' ? null : getFilmicLut(timeOfDay, filmFilter), [timeOfDay, filmFilter])
  const useAo = hq && profile.ao > 0

  const aoColor = isSunset ? '#18101c' : '#0e1926'

  // addPass reads WebGL context attributes even when a composer is disabled.
  if (contextLost) return null

  return (
    <EffectComposer
      ref={composer}
      enabled={drawAllowed}
      multisampling={ultra ? 4 : 0}
      frameBufferType={THREE.HalfFloatType}
    >
      <>
        {useAo && (
          <N8AO
            halfRes={!fullAo}
            aoRadius={0.78}
            intensity={1.55}
            distanceFalloff={0.75}
            aoSamples={aoSamplesFor(renderTier, pressure, ultra)}
            denoiseSamples={fullAo ? 8 : renderTier === 'high' ? 6 : 4}
            denoiseRadius={fullAo ? 6 : 4}
            color={aoColor}
          />
        )}
        {hq && ultra && (
          <SSR
            temporalResolve
            temporalResolveMix={0.88}
            temporalResolveCorrectionMix={0.4}
            maxSamples={0}
            ENABLE_BLUR
            blurMix={0.36}
            blurSharpness={0.62}
            blurKernelSize={2}
            intensity={isSunset ? 1.15 : 0.85}
            maxRoughness={isSunset ? 0.58 : 0.44}
            ENABLE_JITTERING
            jitter={0.1}
            jitterSpread={0.16}
            jitterRough={0.1}
            MAX_STEPS={48}
            NUM_BINARY_SEARCH_STEPS={8}
            maxDepthDifference={8}
            maxDepth={1}
            thickness={0.02}
            ior={1.45}
            USE_MRT
            USE_ROUGHNESSMAP
            USE_NORMALMAP
          />
        )}
        {hq && <AtmosphericPerspective timeOfDay={timeOfDay} />}
        {!neutral && (
          <Bloom
            ref={guardBloomExtraction}
            mipmapBlur
            luminanceThreshold={isSunset ? 1.18 : 1.28}
            luminanceSmoothing={0.26}
            intensity={preset.bloomIntensity}
            radius={0.62}
          />
        )}
        <ToneMapping mode={ToneMappingMode.AGX} />
        {lut && <LUT lut={lut} tetrahedralInterpolation={fullAo} />}
        {!neutral && <Vignette eskil={false} offset={0.28} darkness={isSunset ? 0.12 : 0.07} />}
        <SMAA
          preset={
            fullAo ? SMAAPreset.ULTRA : renderTier === 'high' ? SMAAPreset.HIGH : renderTier === 'performance' ? SMAAPreset.LOW : SMAAPreset.MEDIUM
          }
        />
        <CasSharpen sharpness={renderTier === 'performance' ? 0.34 : 0.52} />
      </>
    </EffectComposer>
  )
}
