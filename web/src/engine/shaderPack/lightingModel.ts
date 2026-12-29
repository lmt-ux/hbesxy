import { Color } from 'three'
import { ATMOSPHERE_PRESETS, type SceneAtmospherePreset } from '../../config/campusConfig'
import type { TimeOfDay } from '../../domain/scene'

export const lightFields = {
  azimuth: ['太阳方位角', 0, 360, .1, '°'],
  elevation: ['太阳高度角', 3, 90, .1, '°'],
  power: ['阳光强度', 0, 200, 1, '%'],
  kelvin: ['阳光色温', 2500, 9000, 1, 'K'],
  ambient: ['环境光强度', 0, 150, 1, '%'],
  softness: ['阴影柔和度', 0, 100, 1, '%'],
  clouds: ['云层覆盖率', 0, 100, 1, '%'],
  wetness: ['路面湿度', 0, 100, 1, '%'],
} as const
export type LightKey = keyof typeof lightFields
export type LightValues = Record<LightKey, number>
export const lightKeys = Object.keys(lightFields) as LightKey[]
const rad = Math.PI / 180

export function limitLight(key: LightKey, value: number) {
  const [,min,max,step] = lightFields[key]
  return Number((Math.round(Math.min(max,Math.max(min,value))/step)*step).toFixed(1))
}

function defaults(time: TimeOfDay): LightValues {
  const [x,y,z] = ATMOSPHERE_PRESETS[time].sunPos
  return {
    azimuth: limitLight('azimuth', (Math.atan2(x,-z)/rad+360)%360),
    elevation: limitLight('elevation', Math.atan2(y,Math.hypot(x,z))/rad),
    power: 100, kelvin: time === 'day' ? 5000 : 2500, ambient: 100, softness: 35,
    clouds: 50, wetness: time === 'day' ? 24 : 100,
  }
}
export const lightDefaults = { day: defaults('day'), sunset: defaults('sunset') }

// Approximate colour-temperature ramp, anchored to the two existing art-directed colours.
const stops: [number,string][] = [
  [2500,'#ff9d47'], [3200,'#ffbb7c'], [4000,'#ffd1a1'], [5000,'#ffe8c2'],
  [5800,'#fff3e2'], [6500,'#fffefa'], [7500,'#e5eeff'], [9000,'#cfdeff'],
]
export function sunlightColor(k: number) {
  const i = Math.max(1, stops.findIndex(([t]) => t>=k))
  const [a,c] = stops[i-1], [b,d] = stops[i]
  return '#' + new Color(c).lerp(new Color(d), (k-a)/(b-a)).getHexString()
}

export function resolveLight(timeOfDay: TimeOfDay, input: LightValues = lightDefaults[timeOfDay]) {
  const base = ATMOSPHERE_PRESETS[timeOfDay], initial = lightDefaults[timeOfDay]
  const lighting = {...initial}
  for(const key of lightKeys) if(Number.isFinite(input[key])) lighting[key]=limitLight(key,input[key])
  const { azimuth, elevation, power, kelvin, ambient, clouds } = lighting
  const a = (azimuth%360)*rad, h = elevation*rad
  const radius = Math.hypot(...base.sunPos)
  const horizontal = radius*Math.cos(h)
  // +X east, -Z north. Keep the original preset exactly when editing other fields.
  const sunPos: SceneAtmospherePreset['sunPos'] =
    azimuth===initial.azimuth && elevation===initial.elevation ? base.sunPos :
    [horizontal*Math.sin(a), radius*Math.sin(h), -horizontal*Math.cos(a)]
  const sunColor = sunlightColor(kelvin)
  const sunGain = power/100 * (1 - .86 * Math.max(0,clouds/50-1)**2)
  const tint = new Color(sunColor), original = new Color(base.sunColor)
  const glow = base.sky.glow.map((v,i) => v*Math.sqrt(tint.toArray()[i]/original.toArray()[i])*sunGain) as SceneAtmospherePreset['sky']['glow']
  const atmosphere: SceneAtmospherePreset = {
    ...base, sunPos, sunColor, sunIntensity: base.sunIntensity*sunGain,
    ambientIntensity: base.ambientIntensity*ambient/100,
    lightHemiIntensity: base.lightHemiIntensity*ambient/100,
    envIntensity: base.envIntensity*ambient/100,
    sky: {...base.sky,glow},
  }
  // Fade the blue sky and its diffuse contribution together under thick clouds.
  if (clouds > 50) {
    const cover = (clouds-50)/50
    const blend = (color:string, target:string) => '#'+new Color(color).lerp(new Color(target), cover).getHexString()
    atmosphere.hemiSky = blend(base.hemiSky, '#e4ebef')
    atmosphere.hemiGround = blend(base.hemiGround, '#827e72')
    atmosphere.fog = blend(base.fog, '#c1c9d0')
    atmosphere.haze = {...base.haze, density:base.haze.density*(1+cover)}
    const skyBlend = (key:'horizon'|'zenith', target:SceneAtmospherePreset['sky']['horizon']) =>
      base.sky[key].map((v,i)=>v+(target[i]-v)*cover) as typeof target
    atmosphere.sky.horizon = skyBlend('horizon',[.62,.67,.73])
    atmosphere.sky.zenith = skyBlend('zenith',[.38,.44,.52])
  }
  return {timeOfDay, lighting, atmosphere, sunGain}
}

export type LightPreset = { name:string; timeOfDay:TimeOfDay; lighting:LightValues }
// Overcast changes only the light quality. Keep both coordinates editable.
export const lightingPresets = [
  {name:'清晨', timeOfDay:'day', lighting:{azimuth:100,elevation:15,power:90,kelvin:3500,ambient:118,softness:60,clouds:31,wetness:15}},
  {name:'上午', timeOfDay:'day', lighting:{azimuth:135,elevation:38,power:106,kelvin:5850,ambient:111,softness:51,clouds:22,wetness:12}},
  {name:'正午', timeOfDay:'day', lighting:{azimuth:180,elevation:70,power:106,kelvin:6300,ambient:108,softness:40,clouds:18,wetness:8}},
  {name:'下午', timeOfDay:'day', lighting:{azimuth:225,elevation:42,power:110,kelvin:5520,ambient:112,softness:63,clouds:23,wetness:19}},
  {name:'黄昏', timeOfDay:'sunset', lighting:{azimuth:265,elevation:8,power:100,kelvin:2600,ambient:113,softness:58,clouds:47,wetness:40}},
  {name:'阴天', timeOfDay:'day', lighting:{power:42,kelvin:6700,ambient:148,softness:95,clouds:100,wetness:18}},
] as const

export function presetLighting(preset: typeof lightingPresets[number], current: LightValues): LightValues {
  return {...current, ...preset.lighting}
}

const storageKey = 'hbesxy.lighting.v1'
export function loadLights(): LightPreset[] {
  try {
    const raw:unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter(p => p && typeof p.name==='string' && p.name.trim() &&
      (p.timeOfDay==='day'||p.timeOfDay==='sunset') &&
      lightKeys.every(k=>Number.isFinite(p.lighting?.[k])))
      .map(p=>({name:p.name,timeOfDay:p.timeOfDay,lighting:resolveLight(p.timeOfDay,p.lighting).lighting}))
  } catch { return [] }
}
export function saveLights(presets:LightPreset[]) {
  try { localStorage.setItem(storageKey,JSON.stringify(presets)); return true }
  catch { return false }
}
