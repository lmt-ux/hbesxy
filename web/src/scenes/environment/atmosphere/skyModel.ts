import { Uniform, Vector3 } from 'three'
import { ATMOSPHERE_PRESETS, type SceneAtmospherePreset } from '../../../config/campusConfig'

/**
 * Physically-inspired Rayleigh + Mie + Ozone Chappuis analytic sky radiance,
 * shared by the sky dome, atmospheric perspective haze, wet road puddles, and
 * architectural glazing so every reflection and horizon fade matches the sky.
 *
 * `sunDisc` scales the limb-darkened solar disc term — the sky dome draws it
 * (attenuated by volumetric cloud transmittance), while haze & ambient fill pass 0.
 */
export const SKY_RADIANCE_GLSL = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uSunGlow;
uniform vec3 uHorizonBand;

vec3 skyRadiance(vec3 dir, float sunDisc) {
  float h = max(0.0, dir.y);
  float muSigned = clamp(dot(uSunDir, dir), -1.0, 1.0);
  float sunElev = clamp(uSunDir.y, 0.0, 1.0);
  float sunsetFactor = 1.0 - smoothstep(0.08, 0.29, sunElev);

  // Air-mass optical depth curve: deeper zenith saturation + bright luminous horizon limb
  float rayleighT = 1.0 - exp(-pow(h, 0.72) * mix(5.0, 4.3, sunsetFactor));
  // Azimuthal Rayleigh asymmetry: deeper cooler sky opposite the sun, warmer aerosol lift toward sun
  float antiSolar = 1.0 - smoothstep(-0.75, 0.35, muSigned);
  vec3 zenithCol = uZenith * mix(vec3(1.0), vec3(0.76, 0.84, 1.06), antiSolar * 0.48);
  vec3 horizonCol = mix(
    uHorizon * mix(vec3(0.78, 0.88, 1.06), vec3(0.42, 0.46, 0.72), sunsetFactor),
    uHorizon * mix(vec3(1.08, 1.02, 0.94), vec3(1.22, 0.96, 0.82), sunsetFactor),
    smoothstep(-0.55, 0.82, muSigned)
  );
  vec3 sky = mix(horizonCol, zenithCol, rayleighT);

  // Ozone Chappuis absorption belt (adds authentic violet-rose twilight transition at sunset,
  // and subtle azure purity in daytime mid-sky)
  float bandDistance = (h - 0.19) / 0.17;
  float chappuisBand = exp(-bandDistance * bandDistance);
  vec3 twilightOzone = mix(vec3(0.20, 0.14, 0.34), vec3(0.56, 0.24, 0.32), smoothstep(-0.2, 0.75, muSigned));
  sky = mix(sky, sky + twilightOzone * (0.34 + 0.18 * (1.0 - antiSolar)), chappuisBand * sunsetFactor);

  // Luminous atmospheric horizon mist band concentrated under the solar azimuth
  float horizonAzimuth = 0.45 + 0.55 * smoothstep(-0.35, 0.88, muSigned);
  sky += uHorizonBand * exp(-9.5 * h) * horizonAzimuth;

  // Compact forward scatter: measure angle via chord length so the tail
  // approaches zero without bleaching clear blue sky several degrees away.
  float chord = length(dir - uSunDir);
  float nearSun = exp(-chord * 130.0);
  float localMist = exp(-chord * 48.0);
  sky += uSunGlow * (mix(.45,.60,sunsetFactor)*nearSun + mix(.055,.095,sunsetFactor)*localMist);

  // Limb-darkened physical solar disc (only when requested, attenuated externally by cloud transmittance)
  if (sunDisc > 0.001) {
    // Filter the solar limb over a pixel; a continuous aureole bridges it to the sky.
    float r = length(dir - uSunDir) / mix(.0062,.0072,sunsetFactor);
    float aa = clamp(fwidth(r), .09, .65);
    float discMask = 1. - smoothstep(.76-aa, 1.10+aa, r);
    float limb = sqrt(max(0.,1.-min(r*r,1.)));
    vec3 coreTint = mix(vec3(1.0,0.97,0.90), vec3(1.0,0.84,0.52), sunsetFactor);
    float aureole = 1.15*exp(-1.45*r) + .16*exp(-.62*r);
    sky += coreTint * (discMask*(.55+.45*limb)*5.2 + aureole) * sunDisc;
  }

  return sky;
}
`

export interface SkyUniforms {
  uSunDir: Uniform<Vector3>
  uHorizon: Uniform<Vector3>
  uZenith: Uniform<Vector3>
  uSunGlow: Uniform<Vector3>
  uHorizonBand: Uniform<Vector3>
}

export function createSkyUniforms(preset: SceneAtmospherePreset, sunDir: Vector3): SkyUniforms {
  return {
    uSunDir: new Uniform(sunDir.clone()),
    uHorizon: new Uniform(new Vector3(...preset.sky.horizon)),
    uZenith: new Uniform(new Vector3(...preset.sky.zenith)),
    uSunGlow: new Uniform(new Vector3(...preset.sky.glow)),
    uHorizonBand: new Uniform(new Vector3(...preset.sky.band)),
  }
}

/**
 * Reactive singleton sky uniforms synced by LightingRig so wet roads,
 * architectural glass, and shopfront windows reflect the exact live sky.
 */
export const sharedSkyUniforms: SkyUniforms = createSkyUniforms(
  ATMOSPHERE_PRESETS.day,
  new Vector3(...ATMOSPHERE_PRESETS.day.sunPos).normalize(),
)

export function syncSharedSkyUniforms(preset: SceneAtmospherePreset) {
  sharedSkyUniforms.uSunDir.value.set(...preset.sunPos).normalize()
  sharedSkyUniforms.uHorizon.value.set(...preset.sky.horizon)
  sharedSkyUniforms.uZenith.value.set(...preset.sky.zenith)
  sharedSkyUniforms.uSunGlow.value.set(...preset.sky.glow)
  sharedSkyUniforms.uHorizonBand.value.set(...preset.sky.band)
}
