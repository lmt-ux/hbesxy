import { type MeshStandardMaterial } from 'three'
import { GLSL_CORE } from '../shaderPack/glslCore'
import { CLOUD_UV } from '../shaderPack/localLighting'
import { SKY_RADIANCE_GLSL, sharedSkyUniforms } from '../../scenes/environment/atmosphere/skyModel'

type SurfaceShader = Pick<
  Parameters<MeshStandardMaterial['onBeforeCompile']>[0],
  'vertexShader' | 'fragmentShader'
> & { uniforms?: Record<string, { value: unknown }> }

/** Shared reactive uniforms updated by LightingRig & ShaderPackStore. */
export const mineralDetail = { value: 0.45 }
export const roadWetnessUniform = { value: 0.58 }

// Project only wet reflections above the horizon. Mip selection is explicit
// so rough stone doesn't sparkle as the reflected ray crosses a cloud edge.
const wetSky = /* glsl */ `
${CLOUD_UV}
uniform sampler2D uCloudField;
uniform float uCloudTime;
uniform float uCloudOpacity;
vec3 reflectedSky(vec3 point, vec3 ray, float blur) {
  vec3 sky = skyRadiance(vec3(ray.x, max(ray.y,.015),ray.z),0.);
  if (ray.y > .045 && uCloudOpacity > .001) {
    vec3 field = textureLod(uCloudField,cloudUV(point,ray,uCloudTime),blur).rgb;
    sky = cloudRadiance(sky,field,ray,uSunDir,uCloudOpacity);
  }
  return sky;
}
`

/**
 * Photorealistic rain-kissed asphalt road surface injection:
 * - Declares `vRoadWorld` cleanly at global shader scope (never inside main()).
 * - Uses GLSL_CORE (`safePow`, `safeNormalize`, `softClampHDR`) to bound specular terms on D3D11.
 * - Breaks up long-distance asphalt tiling with multi-scale bitumen aging, micro-cracks & wear.
 * - Adds polished wheel-path sheen + rain-slicked damp sheets & shallow puddles that tighten
 *   roughness and reflect low-angle golden sunlight & sky directly toward the camera (zero SSR cost).
 */
export function injectAsphaltRoadShader(shader: SurfaceShader): void {
  if (shader.uniforms) {
    shader.uniforms.uRoadWetness = roadWetnessUniform
    shader.uniforms.uMineralDetail = mineralDetail
    Object.assign(shader.uniforms, sharedSkyUniforms)
  }

  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vRoadWorld;')
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vec4 roadWp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
   roadWp = instanceMatrix * roadWp;
 #endif
 vRoadWorld = (modelMatrix * roadWp).xyz;`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
 ${GLSL_CORE}
 ${SKY_RADIANCE_GLSL}
 ${wetSky}
 varying vec3 vRoadWorld;
 uniform float uRoadWetness;
 uniform float uMineralDetail;
 float roadHash(vec2 p) {
   vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
   q += dot(q, q.yzx + 33.33);
   return fract((q.x + q.y) * q.z);
 }
 float roadNoise(vec2 p) {
   vec2 i = floor(p), f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   return mix(
     mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), f.x),
     mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), f.x),
     f.y
   );
 }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
 #ifndef FLAT_SHADED
   vec3 roadViewN = safeNormalize(vNormal);
 #else
   vec3 roadViewN = vec3(0.0, 1.0, 0.0);
 #endif
 float roadGrazing = safePow(clamp(1.0 - abs(dot(roadViewN, safeNormalize(vViewPosition))), 0.0001, 1.0), 2.6);
 roughnessFactor = mix(0.62 + 0.30 * roughnessFactor, 0.42, roadPolish * 0.65);
 roughnessFactor = mix(roughnessFactor, 0.21, roadWet * 0.82);
 roughnessFactor = mix(roughnessFactor, 0.048, roadPuddle * 0.96);
 roughnessFactor = mix(roughnessFactor, 0.74, roadCrack * 0.55);
 roughnessFactor = clamp(roughnessFactor * mix(1.0, 0.58, roadGrazing), 0.032, 0.94);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
 {
   float gritFade = closeGritFade * (1.0 - roadPuddle * 0.85);
   vec2 gritSlope = microBitumen.rg * (0.18 + 0.20 * uMineralDetail) * gritFade;
   normal = safeNormalize(normal + mat3(viewMatrix) * vec3(gritSlope.x, 0.0, gritSlope.y));
   // A wide pixel footprint averages many differently oriented facets.
   // Broaden distant highlights instead of letting them flash as the eye moves.
   roughnessFactor = max(roughnessFactor, mix(.045, .23, 1. - closeGritFade));
   roughnessFactor = clamp(roughnessFactor + microBitumen.b * .12 * gritFade * uMineralDetail, .045, 1.);
 }
 normal = safeNormalize(mix(normal, nonPerturbedNormal, clamp(roadWet * 0.22 + roadPuddle * 0.78 - roadCrack * 0.35, 0.0, 0.96)));`,
    )
    .replace(
      '#include <clearcoat_normal_fragment_maps>',
      `#include <clearcoat_normal_fragment_maps>
       #ifdef USE_CLEARCOAT
         // Mirror-calm rainwater sheet in puddle interiors with subtle micro-breeze distortion
         float fill = clamp(roadPuddle,0.,1.);
         vec2 rippleUv = vRoadWorld.xz * 2.4;
         vec2 ripple = vec2(0.);
         if (fill > .001 && closeGritFade > 0.) {
           ripple = vec2(roadNoise(rippleUv) - 0.5, roadNoise(rippleUv + vec2(17.3, 9.1)) - 0.5) * 0.014 * fill * closeGritFade;
         }
         vec3 flatPuddleN = safeNormalize(nonPerturbedNormal + mat3(viewMatrix) * vec3(ripple.x, 0.0, ripple.y));
         clearcoatNormal = safeNormalize(mix(flatPuddleN, normal, 0.44 - 0.38 * fill));
       #endif`,
    )
    .replace(
      '#include <opaque_fragment>',
      `float peak = max3(outgoingLight);
       if (peak > 1.2) outgoingLight *= (1.2 + 3.6*(1.-exp((1.2-peak)*.28)))/peak;
       #include <opaque_fragment>`,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `#include <lights_physical_fragment>
 #ifdef USE_CLEARCOAT
   material.clearcoat = clamp(0.06 + roadPolish * 0.16 + roadWet * 0.68 + roadPuddle * 0.96, 0.0, 0.98);
   material.clearcoatRoughness = clamp(mix(0.32, 0.026, clamp(roadWet * 0.62 + roadPuddle * 0.98, 0.0, 1.0)), 0.024, 0.44);
 #endif`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
 {
   vec3 roadV = safeNormalize(cameraPosition - vRoadWorld);
   vec3 roadN = inverseTransformDirection(normal, viewMatrix);
   #ifdef USE_CLEARCOAT
     roadN = inverseTransformDirection(clearcoatNormal, viewMatrix);
   #endif
   vec3 roadR = reflect(-roadV, roadN);
   float film = clamp(roadWet*.48 + roadPuddle*.88 + roadPolish*.14*uRoadWetness,0.,1.);
   if (film > .012) {
   float fresnel = .024 + .976*safePow(1.-clamp(abs(dot(roadN,roadV)), 0., 1.),5.);
   // Intersect a rough street corridor with the reflected ray. Correct
   // lateral displacement from the centre-line probe at each kerb.
   float lateral = vRoadWorld.z + 120.;
   float span = clamp((15.-sign(roadR.z)*lateral)/max(abs(roadR.z),.055),6.,110.);
   vec3 corrected = roadR*span + vec3(0.,-1.62,lateral)*onAvenue;
   vec3 reflDirW = safeNormalize(corrected);
   vec4 local = localRadiance(vRoadWorld,reflDirW,mix(3.2,.45,roadPuddle));
   // Live physical sky radiance fills open sky reflections so puddles mirror the real sky & sunset
   vec3 skyRefl = reflectedSky(vRoadWorld, roadR, mix(5.,2.,roadPuddle)) * 0.74;
   vec3 envRefl = mix(skyRefl, local.rgb, clamp(local.a * 0.92, 0.0, 1.0));
   float coverage = film * (1.-roadCrack*.46) * mix(0.58, 0.95, roadPuddle);
   reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, envRefl * fresnel, coverage);
   #ifdef USE_CLEARCOAT
     clearcoatSpecularIndirect = mix(clearcoatSpecularIndirect, envRefl * fresnel, coverage);
   #endif
   }
 }`,
    )
}

/**
 * Fragment snippet evaluated inside `#include <map_fragment>` for `asphalt_02`
 * that computes `roadPolish`, `roadWet`, `roadPuddle`, and `roadCrack` once.
 */
export const ASPHALT_ALBEDO_SNIPPET = `
 vec2 roadP = vRoadWorld.xz;
 // Use the already filtered aggregate for fine moisture variation.
 vec2 aggregate = clamp((vec2(detail.r,macroDetail.g)-.102)*6.,vec2(-.5),vec2(.5));
 roadP += .26*(roadNoise(roadP*2.1)-.5)+aggregate*.073;
 float roadMacro = roadNoise(roadP * 0.048);
 float roadMid = roadNoise(roadP * 0.16 + vec2(13.7, 7.3));
 float roadFine = roadNoise(roadP * 0.58 + vec2(31.1, 19.4));
 float roadN = roadMacro * 0.47 + roadMid * 0.33 + roadFine * 0.20 - .054*aggregate.y-.027*aggregate.x;
 float across = abs(roadP.y+120.);
 float onAvenue = (1.-smoothstep(5.6,6.,across))*smoothstep(22.,33.,roadP.x)*(1.-smoothstep(285.,301.,roadP.x));
 float track = abs(abs(across-2.82)-.85);
 float polished = 1.-smoothstep(.12,.56,track+roadFine*.14);
 float roadPolish = mix(roadMid*.61,polished,onAvenue);
 roadN += onAvenue*(.075*polished + .08*smoothstep(3.,5.4,across) - .105*smoothstep(5.48,5.92,across));
 float wetClamped = clamp(uRoadWetness, 0.0, 1.5);
 float wetThresh = mix(0.64, 0.34, clamp(wetClamped, 0.0, 1.0));
 float puddleThresh = mix(0.80, 0.56, clamp(wetClamped, 0.0, 1.0));
 // Wide damp meniscus halo darkens porous asphalt smoothly BEFORE mirror puddle begins
 float roadDamp = smoothstep(wetThresh - 0.14, wetThresh + 0.18, roadN) * clamp(wetClamped, 0.0, 1.15);
 float roadWet = smoothstep(wetThresh, wetThresh + 0.22, roadN) * clamp(wetClamped, 0.0, 1.25);
 float roadPuddle = smoothstep(puddleThresh, puddleThresh + 0.17, roadN) * clamp(wetClamped, 0.0, 1.25);
 float crackN = abs(roadNoise(roadP * 1.15 + vec2(roadMid * 1.4, roadMacro * 1.2)+aggregate.y*.067) - 0.5);
 float crackWidth = max(fwidth(crackN),.006);
 float roadCrack = (1.0 - smoothstep(.002,.008+crackWidth,crackN)) * min(.54,.005/crackWidth);
 float bitumenTone = mix(0.96, 1.16, roadMacro) * mix(1.0, 0.90, roadPolish * 0.5);
 // Filter by projected footprint as well as distance on grazing views.
 vec2 roadDx = dFdx(vRoadWorld.xz), roadDy = dFdy(vRoadWorld.xz);
 float footprint = max(dot(roadDx, roadDx), dot(roadDy, roadDy));
 float closeGritFade = (1. - smoothstep(14.,52.,length(vViewPosition))) *
                       (1. - smoothstep(.0004,.0081,footprint));
 vec3 microBitumen = vec3(0.);
 if (closeGritFade > 0.) {
   microBitumen = textureGrad(uMicroGrain, vRoadWorld.xz * 2.6, roadDx * 2.6, roadDy * 2.6).rgb - .5;
 }
 float gritSparkle = smoothstep(.24,.48,aggregate.x)*.024 + max(microBitumen.r, 0.0) * 0.042 * closeGritFade;
 // Physical wet bitumen darkening + neutral charcoal shift (prevents tan/brown puddle blotches)
 float lumaRoad = dot(diffuseColor.rgb, vec3(0.28, 0.58, 0.14));
 vec3 wetSlate = vec3(lumaRoad) * vec3(0.92, 0.96, 1.05);
 diffuseColor.rgb = mix(diffuseColor.rgb, wetSlate, clamp(roadDamp * 0.48, 0.0, 0.58));
 diffuseColor.rgb *= (1.0 + microBitumen.g * 0.14 * closeGritFade) * bitumenTone * mix(1.0, 0.44, clamp(roadDamp, 0.0, 1.0)) * mix(1.0, 0.80, clamp(roadPuddle, 0.0, 1.0)) * (1.0 - roadCrack * 0.40);
 diffuseColor.rgb += vec3(gritSparkle) * (1.0 - clamp(roadDamp, 0.0, 1.0) * 0.72);
`

/**
 * Rain-kissed stone/concrete paving shader: adds organic damp stone patches,
 * subtle grazing sunlight luster, and wet clearcoat reflections on campus plazas.
 */
export function injectPavingSheenShader(shader: SurfaceShader): void {
  if (shader.uniforms) {
    shader.uniforms.uRoadWetness = roadWetnessUniform
    shader.uniforms.uMineralDetail = mineralDetail
    Object.assign(shader.uniforms, sharedSkyUniforms)
  }

  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPaveWorld;')
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vec4 paveWp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
   paveWp = instanceMatrix * paveWp;
 #endif
 vPaveWorld = (modelMatrix * paveWp).xyz;`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
 ${GLSL_CORE}
 ${SKY_RADIANCE_GLSL}
 ${wetSky}
 varying vec3 vPaveWorld;
 uniform float uRoadWetness;
 uniform float uMineralDetail;
 float paveHash(vec2 p) {
   vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
   q += dot(q, q.yzx + 33.33);
   return fract((q.x + q.y) * q.z);
 }
 float paveNoise(vec2 p) {
   vec2 i = floor(p), f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   return mix(
     mix(paveHash(i), paveHash(i + vec2(1.0, 0.0)), f.x),
     mix(paveHash(i + vec2(0.0, 1.0)), paveHash(i + vec2(1.0, 1.0)), f.x),
     f.y
   );
 }`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
 {
   vec2 dx = dFdx(vPaveWorld.xz), dy = dFdy(vPaveWorld.xz);
   float pixel = max(dot(dx,dx), dot(dy,dy));
   float pDetailFade = (1. - smoothstep(10.,38.,length(vViewPosition))) *
                       (1. - smoothstep(.0004,.0064,pixel));
   if (pDetailFade > 0.) {
     vec3 pGrit = textureGrad(uMicroGrain, vPaveWorld.xz * 2.15, dx * 2.15, dy * 2.15).rgb - .5;
     vec3 pFine = vec3(0.);
     float fine = 1. - smoothstep(.000025,.000625,pixel);
     if (fine > 0.) pFine = (textureGrad(uMicroGrain,vPaveWorld.xz*6.4,dx*6.4,dy*6.4).rgb-.5)*fine;
     diffuseColor.rgb *= clamp(1. + (pGrit.r * .14 + pFine.g * .10) * pDetailFade, .84, 1.18);
     float pores = pDetailFade * (1. - paveWet * .72) * uMineralDetail;
     vec2 pSlope = (pGrit.rg * .31 + pFine.rg * .19) * pores;
     roughnessFactor += (pFine.b * .14 - pGrit.r * .18) * pores;
     normal = safeNormalize(normal + mat3(viewMatrix) * vec3(pSlope.x, 0., pSlope.y));
   }
   roughnessFactor = clamp(roughnessFactor,.16,.96);
 }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
 #ifndef FLAT_SHADED
   vec3 paveViewN = safeNormalize(vNormal);
 #else
   vec3 paveViewN = vec3(0.0, 1.0, 0.0);
 #endif
 float pavePatch = paveNoise(vPaveWorld.xz * 0.085) * 0.65 + paveNoise(vPaveWorld.xz * 0.32 + vec2(7.1, 13.4)) * 0.35;
 // Dark recessed joints retain moisture but don't reflect like polished stone.
 float joint = 1. - smoothstep(.48,.89,brightness);
 float paveWet = smoothstep(.54,.78,pavePatch) * clamp(uRoadWetness * .75,0.,1.) * (1. - .72 * joint);
 diffuseColor.rgb *= 1. - joint * (.07 + .16 * pavePatch * clamp(uRoadWetness,0.,1.));
 float paveGrazing = safePow(clamp(1.0 - abs(dot(paveViewN, safeNormalize(vViewPosition))), 0.0001, 1.0), 2.8);
 roughnessFactor = mix(roughnessFactor, 0.14, paveWet * 0.82);
 roughnessFactor = clamp(roughnessFactor * mix(1.0, 0.62, paveGrazing), 0.12, 0.94);
 roughnessFactor = mix(roughnessFactor, .84, joint * .68);`,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `#include <lights_physical_fragment>
 #ifdef USE_CLEARCOAT
   // Follow the same moisture uniform as asphalt, avoiding a React update per tile.
   float humidity = smoothstep(.24, 1., uRoadWetness);
   material.clearcoat = mix(.08, .32 + .50*paveWet, humidity);
   material.clearcoatRoughness = mix(.39,.135,clamp(.46*humidity + .75*paveWet,0.,1.));
   material.diffuseColor *= 1.-.31*paveWet;
 #endif`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
 {
   if (paveWet > .012) {
   vec3 pV = safeNormalize(cameraPosition - vPaveWorld);
   vec3 pN = inverseTransformDirection(normal, viewMatrix);
   vec3 pR = reflect(-pV, pN);
   vec4 local = localRadiance(vPaveWorld, pR, 2.8);
   vec3 pSky = reflectedSky(vPaveWorld, pR, 4.5) * 0.82;
   vec3 pEnv = mix(pSky, local.rgb, clamp(local.a * 0.9, 0.0, 1.0));
   float pFres = .035+.965*safePow(1.-clamp(abs(dot(pV,pN)), 0., 1.),5.);
   reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, pEnv * pFres, paveWet * 0.85);
   #ifdef USE_CLEARCOAT
     clearcoatSpecularIndirect = mix(clearcoatSpecularIndirect, pEnv * pFres, paveWet * 0.85);
   #endif
   }
 }`,
    )
}
