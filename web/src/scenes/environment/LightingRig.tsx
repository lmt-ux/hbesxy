import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { Environment } from '@react-three/drei'
import { useFrame, useThree, useLoader } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect } from 'react'
import * as THREE from 'three'
import type { TimeOfDay } from '../../domain/scene'
import { alternateProbes, bakedLight } from '../../engine/shaderPack/localLighting'
import { ATMOSPHERE_PRESETS } from '../../config/campusConfig'
import { useSceneContext } from '../../context/SceneContext'
import {
  summerTime,
  sunDirUniform,
  sunSssColorUniform,
  sunSssStrengthUniform,
} from '../../engine/schoolKit/wind'
import { profiles } from '../../engine/performance/quality'
import { mineralDetail, roadWetnessUniform } from '../../engine/surface/roadShader'
import { useShaderPackStore } from '../../engine/shaderPack/shaderPackStore'
import { SummerSky } from './SummerSky'
import { CascadedSunLight } from './lighting/CascadedSunLight'
import { FallbackSun } from './lighting/FallbackSun'
import { PostFX } from './lighting/PostFX'
import { useSunDisc } from './lighting/SunDisc'

import { syncSharedSkyUniforms } from './atmosphere/skyModel'

function SkyProbe({ time }: { time: TimeOfDay }) {
  const scene = useThree((s) => s.scene)
  const [day, sunset] = useLoader(RGBELoader, [ATMOSPHERE_PRESETS.day.hdri, ATMOSPHERE_PRESETS.sunset.hdri])
  day.mapping = sunset.mapping = THREE.EquirectangularReflectionMapping
  const texture = time === 'day' ? day : sunset
  const preset = useShaderPackStore(s => s.atmosphere)
  useLayoutEffect(() => {
    alternateProbes.set(scene, time === 'day' ? sunset : day)
    return () => {
      alternateProbes.delete(scene)
    }
  }, [scene, day, sunset, time])
  // Solar peak in each equirectangular panorama.
  const u = time === 'day' ? 2459.5 / 4096 : 1231.5 / 2048
  const yaw = (u - 0.5) * 2 * Math.PI - Math.atan2(preset.sunPos[2], preset.sunPos[0])
  return (
    <Environment
      map={texture}
      background={false}
      environmentRotation={[0, yaw, 0]}
      environmentIntensity={preset.envIntensity}
    />
  )
}

// Sky radiance supplies the indirect light and the glass/wet-asphalt reflections.
// The directional source, wet-road specular river, and leaf transmission share one sun vector.
export function LightingRig({ overcast = false }: { overcast?: boolean }) {
  const { enableLighting } = useSceneContext()
  const timeOfDay = useShaderPackStore((s) => s.timeOfDay)
  const preset = useShaderPackStore(s => s.atmosphere)
  const sunGain = useShaderPackStore(s => s.sunGain)
  const ambient = useShaderPackStore(s => s.lighting.ambient / 100)
  const tier = useShaderPackStore((s) => s.renderTier)
  const userWetness = useShaderPackStore((s) => s.lighting.wetness / 100)
  const { gl, invalidate } = useThree()
  const hq = enableLighting && !overcast

  // SummerSky draws the limb-darkened solar disc physically occluded by the cloud atlas,
  // so the legacy floating SunDisc mesh is no longer overlaid on top of the cloud deck.
  const sunDisc = useSunDisc({
    sunPos: preset.sunPos,
    sunColor: preset.sunColor,
    timeOfDay,
    visible: false,
  })

  useFrame(({ clock }) => {
    summerTime.value = clock.elapsedTime
  })

  useEffect(() => {
    gl.toneMapping = enableLighting ? THREE.NoToneMapping : THREE.AgXToneMapping
    gl.toneMappingExposure = enableLighting || overcast ? 1 : preset.exposure
    const evening = timeOfDay === 'sunset'
    bakedLight.uProbeTint.value.set(evening ? '#e6ad92' : '#cbe0ff').multiplyScalar(ambient)
    sunDirUniform.value.set(...preset.sunPos).normalize()
    syncSharedSkyUniforms(preset)

    sunSssColorUniform.value.set('#c6de68').multiply(new THREE.Color(preset.sunColor).lerp(new THREE.Color(0xffffff), .22))
    sunSssStrengthUniform.value = (overcast ? 0.3 : 0.92) * sunGain
    mineralDetail.value = profiles[tier].detail
    roadWetnessUniform.value = overcast && userWetness === .24 ? .3 : userWetness
    invalidate()
  }, [gl, enableLighting, invalidate, overcast, userWetness, tier, timeOfDay, preset, ambient, sunGain])

  return (
    <>
      {overcast && <color attach="background" args={['#d2dce0']} />}
      {!hq && (
        <fog
          attach="fog"
          args={overcast ? ['#d2dce0', 58, 300] : [preset.fog, preset.fogNear, preset.fogFar]}
        />
      )}

      {overcast ? (
        <Suspense fallback={null}>
          <Environment
            background={false}
            files="/assets/hdri/summer_overcast.hdr"
            environmentIntensity={0.72 * ambient}
          />
        </Suspense>
      ) : (
        <SkyProbe time={timeOfDay} />
      )}

      {!overcast && <SummerSky timeOfDay={timeOfDay} linearOutput={enableLighting} />}

      {hq && <primitive object={sunDisc} />}

      {/* Retain soft sky fill on shaded facades and beneath canopies. */}
      <ambientLight intensity={preset.ambientIntensity} />
      <hemisphereLight
        args={[preset.hemiSky, preset.hemiGround, overcast ? 0.58 * ambient : preset.lightHemiIntensity * 1.30]}
      />

      {hq ? (
        <CascadedSunLight sunPos={preset.sunPos} sunColor={preset.sunColor} intensity={preset.sunIntensity} />
      ) : (
        <FallbackSun
          sunPos={preset.sunPos}
          sunColor={preset.sunColor}
          intensity={overcast ? 1.15 * sunGain : preset.sunIntensity}
          overcast={overcast}
          timeOfDay={timeOfDay}
          enableLighting={enableLighting}
        />
      )}

      {enableLighting && <PostFX hq={hq} timeOfDay={timeOfDay} preset={preset} />}
    </>
  )
}
