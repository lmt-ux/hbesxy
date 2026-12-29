import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  MeshStandardMaterial,
  Vector2,
} from 'three'
import { createNoise2D } from 'simplex-noise'
import { GLSL_CORE } from '../shaderPack/glslCore'
import { BAKED_LIGHT, bakedLight, REFLECTED_SKY } from '../shaderPack/localLighting'
import { SKY_RADIANCE_GLSL, sharedSkyUniforms } from '../../scenes/environment/atmosphere/skyModel'
import { type XYZ } from '../../config/planScale'

// Seamless organic granite/mineral aggregate powered by simplex-noise (eliminates periodic artifacts).
function seededRng(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function grain() {
  const n = 512,
    data = new Uint8Array(n * n * 4)
  const nA = createNoise2D(seededRng(832789))
  const nB = createNoise2D(seededRng(194713))
  function tile(noise: (x: number, y: number) => number, u: number, v: number, freq: number) {
    const x = u * freq,
      y = v * freq
    const c00 = noise(x, y),
      c10 = noise(x - freq, y),
      c01 = noise(x, y - freq),
      c11 = noise(x - freq, y - freq)
    const wx = u,
      wy = v
    return (c00 * (1 - wx) * (1 - wy) + c10 * wx * (1 - wy) + c01 * (1 - wx) * wy + c11 * wx * wy) * 0.5 + 0.5
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n
      const fine = tile(nA, u, v, 32)
      const med = tile(nB, u, v, 12) * 0.65 + tile(nA, u, v, 24) * 0.35
      const macro = tile(nA, u, v, 4) * 0.6 + tile(nB, u, v, 8) * 0.4
      data.set([255 * fine, 255 * med, 255 * macro, 255], 4 * (x + y * n))
    }
  const t = new DataTexture(data, n, n)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 16
  t.needsUpdate = true
  return t
}

export const mineralGrainTexture = grain()
const mineral = mineralGrainTexture
type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]

export function finish(shader: Shader, kind: 'granite' | 'metal' | 'mirror' | 'wall', span?: Vector2) {
  shader.uniforms.uGrain = { value: mineral }
  shader.uniforms.uSpan = { value: span ?? new Vector2(1, 1) }
  shader.vertexShader =
    'varying vec2 vFinish; varying vec3 vArchWorldP; varying vec3 vArchWorldN; uniform vec2 uSpan;\n' +
    shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
 #include <uv_vertex>
 vFinish=uv*uSpan;
 vec4 archWp=vec4(position,1.0);
 vec3 archWn=normal;
 #ifdef USE_INSTANCING
 archWp=instanceMatrix*archWp;
 archWn=mat3(instanceMatrix)*archWn;
 vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))*vec3(1.2,1.,1.2);
 vFinish=uv*(abs(normal.y)>.5?dims.xz:(abs(normal.x)>.5?dims.zy:dims.xy));
 #endif
 vArchWorldP=(modelMatrix*archWp).xyz;
 vArchWorldN=normalize(mat3(modelMatrix)*archWn);
 `,
    )

  shader.fragmentShader =
    'varying vec2 vFinish; varying vec3 vArchWorldP; varying vec3 vArchWorldN; uniform sampler2D uGrain;\n' +
    shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
 #include <roughnessmap_fragment>
 vec3 grit=texture2D(uGrain,vFinish*0.71).rgb-.5;
 float cloud=texture2D(uGrain,vFinish*.085).b-.5;
 ${
   kind === 'granite'
     ? `
 float crystals=grit.r*.71+grit.g*.38+grit.b*.18+cloud*.24;
 diffuseColor.rgb*=max(.2,1.+crystals);
 roughnessFactor=clamp(.74+grit.g*.28+cloud*.18,.48,.97);
 `
     : kind === 'metal'
       ? `
 float streak=texture2D(uGrain,vFinish*vec2(.68,.064)).b-.5;
 diffuseColor.rgb*=1.+grit.r*.14+streak*.23+cloud*.21;
 roughnessFactor=clamp(.42+streak*.28+grit.g*.15,.22,.70);
 `
       : kind === 'mirror'
         ? `
 float streak=texture2D(uGrain,vFinish*vec2(.52,.045)).b-.5;
 float brushed=texture2D(uGrain,vFinish*vec2(3.1,.081)).g-.5;
 float patina=texture2D(uGrain,vFinish*.11).b-.5;
 diffuseColor.rgb*=1.+streak*.17+brushed*.07+patina*.12;
 roughnessFactor=clamp(.16+streak*.14+brushed*.06+patina*.09+grit.g*.05,.07,.40);
 `
         : `
 // Crisp dry-hung sandstone/limestone cladding calibrated 1:1 against real campus photos
 // (01_湖畔楼群.png / 05_05e4c02f.jpg / 06_西门中轴全景.png): light warm cream panels,
 // razor-sharp dark-grey recessed mortar joints, seamless luminance match with SiteKit stone.
 vec3 archN=normalize(vArchWorldN);
 vec3 archAn=abs(archN);
 float archVert=1.0-smoothstep(0.45,0.68,archAn.y);
 float archDist=length(cameraPosition-vArchWorldP);
 float fineFade=1.0-smoothstep(28.0,150.0,archDist);
 vec2 faceXY=(archAn.x>0.55?vArchWorldP.zy:vArchWorldP.xy);

 // Anti-aliased dry-hung ashlar stone panels (1.20m x 0.65m) with razor-thin dark hairline joints
 // matching close-up campus photos (smooth honed cream sandstone, zero blotches)
 vec2 slabUv=faceXY/vec2(1.20,0.65);
 vec2 slabId=floor(slabUv);
 vec2 slabF=fract(slabUv);
 vec2 slabFw=max(fwidth(slabUv),vec2(0.0015));
 float slabRand=fract(sin(dot(slabId,vec2(127.1,311.7)))*43758.5453)-0.5;
 float slabWarm=fract(sin(dot(slabId+vec2(19.3,7.1),vec2(269.5,183.3)))*43758.5453)-0.5;
 float jx=1.0-smoothstep(0.004,0.009+slabFw.x*1.05,min(slabF.x,1.0-slabF.x));
 float jy=1.0-smoothstep(0.007,0.014+slabFw.y*1.05,min(slabF.y,1.0-slabF.y));
 float joint=max(jx,jy)*archVert*fineFade;

 // Fine honed limestone micro-grain (clean & crisp, never noisy or muddy brown)
 float vein=texture2D(uGrain,faceXY*vec2(0.18,0.65)+slabId*0.17).g-0.5;
 float wallMacro=texture2D(uGrain,faceXY*0.042+vec2(0.42,0.73)).b-0.5;
 float microStone=1.0+grit.r*0.045+grit.g*0.03+vein*0.03+wallMacro*0.035;

 // Gentle base plinth grounding (0..0.55m) & subtle natural per-panel shade variation
 float splashAO=mix(1.0,0.92+0.08*smoothstep(0.0,0.55,vArchWorldP.y),archVert);
 vec3 stoneVar=vec3(1.0+slabWarm*0.018,1.0+slabWarm*0.008,1.0-slabWarm*0.015);
 // Patchy runoff starts under the horizontal joints and fades down each panel.
 float runoff=texture2D(uGrain,faceXY*vec2(.92,.064)).g;
 float stain=smoothstep(.55,.85,runoff)*smoothstep(.52,.98,slabF.y)*archVert*fineFade;
 float stoneMod=1.0-.065*stain+archVert*fineFade*(slabRand*0.042)-joint*0.30;

 // Match bright sunlit warm-cream sandstone of real campus photos (01_湖畔楼群 / close-up photos)
 // and blend seamlessly with adjacent SiteKit stone panels
 diffuseColor.rgb*=vec3(1.26,1.24,1.18)*microStone*stoneMod*splashAO*stoneVar;
 roughnessFactor=clamp(0.72+stain*.09+grit.g*0.10+slabRand*0.07*fineFade+joint*0.24,0.56,0.96);
 `
 }
 `,
    )

  if (kind === 'granite')
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
 #include <normal_fragment_maps>
 vec2 cell=fract(vMapUv*8.);
 vec2 edge=smoothstep(vec2(.0),vec2(.022),cell)-smoothstep(vec2(.0),vec2(.022),1.-cell);
 float fade=1.-smoothstep(.01,.12,length(fwidth(vMapUv*8.)));
 vec2 slope=(edge*.18+grit.rg*.14)*fade;
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y));
 `,
    )

  if (kind === 'wall')
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `
 #include <normal_fragment_maps>
 vec3 wNrm=normalize(vArchWorldN);
 vec3 wAbs=abs(wNrm);
 float wVert=1.0-smoothstep(0.45,0.68,wAbs.y);
 float wFade=1.0-smoothstep(16.0,85.0,length(cameraPosition-vArchWorldP));
 // Gentle stone micro-grain relief only (avoids bright specular grid lines on tile seams)
 vec2 microBump=grit.rg*0.12*wVert*wFade;
 vec3 tanW=wAbs.x>0.55?vec3(0.0,0.0,sign(wNrm.x)):vec3(sign(wNrm.z),0.0,0.0);
 vec3 nPerturb=tanW*microBump.x+vec3(0.0,1.0,0.0)*microBump.y;
 vec3 combinedN=normal+mat3(viewMatrix)*nPerturb;
 normal=dot(combinedN,combinedN)>1e-5?normalize(combinedN):normal;
 `,
    )
}

const coatedSteelCompile = (s: Shader) => finish(s, 'metal')
const coatedSteelKey = () => 'painted-steel-v2'
const polishedMetalCompile = (s: Shader) => finish(s, 'mirror')
const polishedMetalKey = () => 'polished-metal-v2'

export function CoatedSteel() {
  return (
    <meshStandardMaterial
      metalness={0.34}
      roughness={0.46}
      envMapIntensity={1.25}
      onBeforeCompile={coatedSteelCompile}
      customProgramCacheKey={coatedSteelKey}
    />
  )
}

// Brushed anodised metal for gutter runs, drip flashings, ridge caps and downpipes.
export function PolishedMetal() {
  return (
    <meshPhysicalMaterial
      metalness={0.93}
      roughness={0.28}
      clearcoat={0.65}
      clearcoatRoughness={0.11}
      envMapIntensity={2.2}
      onBeforeCompile={polishedMetalCompile}
      customProgramCacheKey={polishedMetalKey}
    />
  )
}

function shopReflection(shader: Shader) {
  Object.assign(shader.uniforms, bakedLight, sharedSkyUniforms)
  shader.fragmentShader =
    GLSL_CORE + BAKED_LIGHT + SKY_RADIANCE_GLSL + REFLECTED_SKY +
    shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    #include <lights_fragment_end>
    vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
    vec4 local = localRadiance(p,ray,1.4);
    vec3 shopSky = reflectedSky(p,ray,1.4) * 0.78;
    vec3 shopEnv = mix(shopSky, local.rgb, clamp(local.a * 0.85, 0.0, 1.0));
    float shopFres = 0.055 + 0.945 * pow(max(1.0 - clamp(abs(dot(geometryViewDir, normal)), 0.0, 1.0), 0.0001), 4.2);
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, shopEnv * (0.45 + 0.55 * shopFres), 0.82);
  `,
    )
}
const shopGlassKey = () => 'shop-glass-sky-v3'
export function ShopGlass({ at: _at }: { at: XYZ }) {
  return (
    <meshPhysicalMaterial
      color="#2f4352"
      metalness={0.05}
      roughness={0.022}
      clearcoat={1.0}
      clearcoatRoughness={0.018}
      ior={1.52}
      reflectivity={0.82}
      envMapIntensity={2.05}
      onBeforeCompile={shopReflection}
      customProgramCacheKey={shopGlassKey}
    />
  )
}
