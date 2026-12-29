import { Color, type Scene, type Texture, Uniform } from 'three'

export const alternateProbes = new WeakMap<Scene, Texture>()

// Same deck in the sky, ground shadows and reflected sky rays.
export const CLOUD_UV = /* glsl */ `
// Equirectangular upper hemisphere. Intersect one spherical shell so the
// camera, mirrored eye and ground all see the same cloud in world space.
vec2 cloudUV(vec3 origin, vec3 dir, float t) {
  vec3 p = (origin - vec3(345., 0., -22.)) / 4600.;
  float a = dot(p,dir);
  vec3 ray = p + dir * (sqrt(max(.001,1. - dot(p,p) + a*a)) - a);
  // A steady west wind with slight shear at high elevations.
  ray.xz += ray.y * vec2(.036*sin(t*.043), .028*sin(t*.029));
  ray = safeNormalize(ray);
  float lon = atan(ray.z, abs(ray.x) < 1e-6 ? 1e-6 : ray.x);
  return vec2(.871 + lon*.15915494 + t*.00066, acos(clamp(ray.y,0.,1.))*.63661977);
}

// R = cloud coverage, G = shaded relief, B = bright fringes. Linear RGB.
// The sun is entirely analytic and stays locked to the directional light.
vec3 cloudRadiance(vec3 sky, vec3 field, vec3 ray, vec3 sun, float opacity) {
  float dusk = 1. - smoothstep(.12,.32,sun.y);
  float facing = max(0., dot(ray,sun));
  float scatter = safePow(facing,16.);
  vec3 shade = mix(vec3(.20,.285,.445),vec3(.107,.081,.163),dusk);
  vec3 mid = mix(vec3(.68,.783,.926),vec3(.41,.238,.27),dusk);
  vec3 lit = mix(vec3(1.67,1.65,1.59),vec3(1.35,.585,.24),dusk);
  vec3 cloud = mix(shade,mid,smoothstep(.04,.57,field.g));
  cloud = mix(cloud,lit,smoothstep(.49,1.,field.g));
  vec3 rim = mix(vec3(1.,.945,.815),vec3(1.42,.58,.165),dusk);
  // Forward scattering is strongest in translucent fringes, not the opaque core.
  // At 50% keep the original atlas. Erode thin fringes for clear skies,
  // then fill gaps between the clouds as coverage approaches overcast.
  float density = mix(max(0.,field.r-max(0.,1.-2.*opacity)),1.,max(0.,2.*opacity-1.));
  float fringe = (1.-smoothstep(.38,.94,density)) * (.28+.72*field.b);
  cloud += rim * (field.b*.31 + scatter*.78*fringe);
  // Thick cloud cover diffuses the directional highlights and loses its warm rim.
  cloud = mix(cloud, vec3(.47,.51,.56) + .28*field.g, smoothstep(.62,1.,opacity));
  float column = smoothstep(.028,.168,ray.y)*min(1.,1.76*opacity);
  // Atlas coverage defines extinction at unit column depth; zero opacity stays clear.
  float transmission = exp(log(max(1.-density,.0001))*column);
  return mix(cloud,sky,transmission);
}
`

// Project glazing and wet reflections above the horizon. Mip selection is explicit
// so rough stone doesn't sparkle as the reflected ray crosses a cloud edge.
export const REFLECTED_SKY = /* glsl */ `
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

// Atlas rows run north to south. KTX2 and the PNG fallback both use flipY=false.
export const bakedLight = {
  uBakedStrength: new Uniform(0),
  uGroundLight: new Uniform<Texture | null>(null),
  uLocalAtlas: new Uniform<Texture | null>(null),
  uProbeTint: new Uniform(new Color()),
  uCloudField: new Uniform<Texture | null>(null),
  uCloudTime: new Uniform(0),
  uCloudOpacity: new Uniform(0),
}
export const BAKED_LIGHT = /* glsl */ `
uniform float uBakedStrength;
uniform sampler2D uGroundLight;
uniform sampler2D uLocalAtlas;
uniform vec3 uProbeTint;
float lightZone(vec3 p) {
  vec2 d = abs(p.xz - vec2(144., -60.)) - vec2(173.,125.);
  return uBakedStrength * (1. - smoothstep(0.,18.,max(d.x,d.y)));
}
vec3 groundIrradiance(vec3 p) {
  vec2 uv = (p.xz + vec2(48.,204.)) / vec2(384.,288.);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  float influence = lightZone(p)*(1.-smoothstep(1.,8.,p.y));
  if (influence <= 0.) return vec3(1.);
  vec4 field = textureGrad(uGroundLight,clamp(uv,0.,1.),dx,dy);
  vec3 bounce = clamp(field.rgb*1.21+vec3(.06,.078,.10),vec3(.42),vec3(1.08));
  float contact = mix(clamp(field.a,.54,1.),1.,smoothstep(1.,3.,p.y));
  return mix(vec3(1.), bounce * contact, influence);
}
vec4 localRadiance(vec3 p, vec3 dir, float lod) {
  float zone = max(1.-smoothstep(23.,53.,abs(p.z+120.)),
        (1.-smoothstep(25.,62.,abs(p.z-21.)))*(1.-smoothstep(88.,125.,p.x))) * lightZone(p);
  if (zone <= 0.) return vec4(0.);
  float west = smoothstep(-75.,-40.,p.z);
  float row = mix(clamp((p.x-72.)/108.,0.,2.),3.,west);
  float angle = dot(dir.xz, dir.xz) > 1.e-8 ? atan(dir.x,-dir.z) : 0.;
  vec2 uv = vec2(angle*0.15915494+.5,clamp(.5-asin(clamp(dir.y,-1.,1.))*.31830989,.045,.955));
  vec4 sampleLight = textureLod(uLocalAtlas,vec2(uv.x,(uv.y+floor(row))*.25),lod);
  if (fract(row) > 0.) {
    vec4 b = textureLod(uLocalAtlas,vec2(uv.x,(uv.y+ceil(row))*.25),lod);
    sampleLight = mix(sampleLight,b,fract(row));
  }
  return vec4(sampleLight.rgb*uProbeTint, sampleLight.a*zone);
}
`
