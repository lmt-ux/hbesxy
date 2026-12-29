import { GLSL_CORE } from '../shaderPack/glslCore'
import * as THREE from 'three'
import type { MeshDepthMaterial, MeshStandardMaterial } from 'three'

export const summerTime = { value: 0 }
export const sunDirUniform = { value: new THREE.Vector3(-213, 135, -148).normalize() }
export const sunSssColorUniform = { value: new THREE.Color('#c8f24d') }
export const sunSssStrengthUniform = { value: 1.0 }

/**
 * Shared wind-sway + physical sun-driven Subsurface Scattering (SSS) translucency
 * for tree canopies, shrubs, and instanced grass blades.
 *
 * When sunlight passes through foliage toward the camera (backlit or side-lit),
 * outer/upper leaves glow with vivid translucent chartreuse-green (day) or warm
 * amber-green (sunset), while inner lower foliage retains deep grounded volume.
 */
export function windMaterial(mat: MeshStandardMaterial | MeshDepthMaterial, tree: boolean, canopy = false) {
  mat.customProgramCacheKey = () =>
    canopy ? 'leaf-canopy-sky-v6' : tree ? 'leaf-summer-sss-v5' : 'grass-summer-sss-v4'
  mat.onBeforeCompile = (s) => {
    s.uniforms.summerTime = summerTime
    s.uniforms.uSunDir = sunDirUniform
    s.uniforms.uSssColor = sunSssColorUniform
    s.uniforms.uSssStrength = sunSssStrengthUniform

    const isDepth = mat.type === 'MeshDepthMaterial'

    s.vertexShader =
      `uniform float summerTime;
${canopy ? 'attribute vec4 canopyExposure; varying vec2 vCanopy;' : ''}
${!isDepth ? 'varying vec3 vFoliageWorld;\nvarying vec3 vFoliageNormalW;\nvarying float vFoliageHeight;\n' : ''}` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
  #include <begin_vertex>
  vec4 fWp = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    fWp = instanceMatrix * fWp;
  #endif
  vec3 fWorld = (modelMatrix * fWp).xyz;
  #ifdef USE_INSTANCING
    float phase = fWorld.x * 0.43 + fWorld.z * 0.58 + summerTime * 1.3;
    float gustX = sin(phase) * 0.64 + sin(phase * 1.82 + position.x * 1.5) * 0.36;
    float gustZ = cos(phase * 0.86 + fWorld.z * 0.31) * 0.52 + sin(phase * 1.55 + position.z * 1.7) * 0.28;
    float swayAmp = ${tree ? 'smoothstep(1.4, 8.0, position.y) * 0.088' : 'position.y * position.y * 0.22'};
    // Keep the base still while the crown responds to slower travelling gusts.
    ${tree ? 'swayAmp *= .88 + .28*sin(summerTime*.68+dot(fWorld.xz,vec2(.12,.09)));' : ''}
    transformed.x += gustX * swayAmp;
    transformed.z += gustZ * swayAmp * 0.62;
  #endif
  ${
    !isDepth
      ? `vFoliageWorld = fWorld;
  ${
    canopy
      ? `vCanopy.x = canopyExposure.x;
  // The lighting normal is deliberately rounded around the crown. Use
  // the true card plane only for rejection of razor-thin grazing strips.
  vec3 cardN = canopyExposure.yzw * 2. - 1.;
  #ifdef USE_INSTANCING
    mat3 axes = mat3(instanceMatrix);
    cardN = axes * (cardN / max(vec3(dot(axes[0],axes[0]), dot(axes[1],axes[1]),
                                      dot(axes[2],axes[2])), vec3(1.e-7)));
  #endif
  cardN = normalMatrix * cardN;
  vec3 eyeRay = (viewMatrix * vec4(fWorld, 1.)).xyz;
  vCanopy.y = abs(dot(cardN, eyeRay)) * inversesqrt(max(1.e-10, dot(cardN, cardN) * dot(eyeRay, eyeRay)));`
      : ''
  }
  vec3 fN = normal;
  #ifdef USE_INSTANCING
    fN = mat3(instanceMatrix) * fN;
  #endif
  vFoliageNormalW = normalize(mat3(modelMatrix) * fN);
  vFoliageHeight = position.y;`
      : ''
  }`,
      )

    if (isDepth) return

    s.fragmentShader =
      `${GLSL_CORE}
${canopy ? 'varying vec2 vCanopy;' : ''}
uniform vec3 uSunDir;
uniform vec3 uSssColor;
uniform float uSssStrength;
varying vec3 vFoliageWorld;
varying vec3 vFoliageNormalW;
varying float vFoliageHeight;
` +
      s.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          canopy
            ? 'diffuseColor.a *= mix(.08, 1., smoothstep(.055, .28, vCanopy.y));\n#include <alphatest_fragment>'
            : '#include <alphatest_fragment>',
        )
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif',
        )
        .replace(
          '#include <opaque_fragment>',
          tree
            ? `
    // Volumetric canopy core occlusion + physical backlit sun subsurface translucency (SSS)
    vec3 fViewW = safeNormalize(cameraPosition - vFoliageWorld);
    vec3 fNormW = safeNormalize(vFoliageNormalW);
    vec3 fLightDir = uSunDir;
    float fBack = safePow(dot(fViewW, -safeNormalize(fLightDir + fNormW * 0.28)), 2.8);
    float fWrap = clamp(dot(fNormW, fLightDir) * 0.5 + 0.5, 0.0, 1.0);
    float fCrownTop = smoothstep(0.5, 5.4, vFoliageHeight);
    float fRim = pow(clamp(1.0 - abs(dot(fViewW, fNormW)), 0.0001, 1.0), 2.3);
    float canopySky = ${canopy ? 'smoothstep(.18, .92, vCanopy.x)' : 'fCrownTop'};
    float fVisibility = smoothstep(.018,.36,dot(reflectedLight.directDiffuse,vec3(.25,.65,.10)) /
      max(.02,dot(diffuseColor.rgb,vec3(.25,.65,.10))));
    // Deep cool sky-shaded canopy interior vs warm sunlit outer foliage.
    // Restrict specular highlight to sunlit outer waxy leaf cuticles to eliminate chalky wash.
    vec3 leafFill = mix(vec3(.46,.58,.79),vec3(1.04,1.02,.98),canopySky);
    vec3 leafSun = mix(vec3(.84,.93,.81),vec3(1.26,1.09,.86),canopySky);
    float waxySpec = (.14 + .38 * canopySky * fVisibility) * (0.55 + 0.45 * fWrap);
    outgoingLight = reflectedLight.indirectDiffuse * leafFill +
        reflectedLight.directDiffuse * leafSun + totalSpecular * waxySpec + totalEmissiveRadiance;
    // Saturated chlorophyll subsurface translucency on sunlit & backlit thin outer leaves
    float fThin = clamp(.66*canopySky + .22*fRim + .12*fWrap,0.,1.);
    float fSss = (fBack * 1.12 + fWrap*fCrownTop*.18 + fRim*fWrap*.14) * uSssStrength;
    vec3 chloroTint = diffuseColor.rgb * uSssColor * vec3(1.42, 1.06, 0.80);
    outgoingLight += chloroTint * fSss * (.04 + fThin*(.38 + 1.78*fVisibility));
    outgoingLight += diffuseColor.rgb * vec3(.018,.034,.048) * (.22 + .78*canopySky);
    #include <opaque_fragment>`
            : `
    // Subtle backlit sunlight glow on grass blades and small garden plants (softly clamped)
    vec3 fViewW = safeNormalize(cameraPosition - vFoliageWorld);
    vec3 fLightDir = normalize(uSunDir);
    float fBack = pow(clamp(dot(fViewW, -fLightDir), 0.0001, 1.0), 2.5);
    float fTip = smoothstep(0.0, 0.42, vFoliageHeight);
    outgoingLight *= mix(0.72, 1.04, fTip);
    outgoingLight += min(diffuseColor.rgb * uSssColor * (fBack * 0.26 + 0.05) * fTip * uSssStrength, vec3(0.18));
    #include <opaque_fragment>`,
        )
  }
}
