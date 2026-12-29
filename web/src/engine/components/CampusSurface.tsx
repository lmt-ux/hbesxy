import { DoubleSide, FrontSide, MeshStandardMaterial, Vector2 } from 'three'
import { getPbrTextureSet, PbrMaterialId } from '../../service/pbrTextureService'
import {
  PBR_AVERAGE_LUMINANCE,
  PBR_CHROMA_MIX,
  PBR_DETAIL_MIX,
  PBR_NORMAL_STRENGTH,
  surfaceAoMix,
  surfaceClearcoat,
  surfaceClearcoatRoughness,
  surfaceEnvIntensity,
  surfaceRoughness,
  usesRoughnessMap,
} from '../surface/pbrPresets'
import {
  ASPHALT_ALBEDO_SNIPPET,
  injectAsphaltRoadShader,
  injectPavingSheenShader,
} from '../surface/roadShader'
import { injectLawnShader, LAWN_ALBEDO_SNIPPET } from '../surface/lawnShader'
import { BAKED_LIGHT, bakedLight } from '../shaderPack/localLighting'
import { finish, mineralGrainTexture } from './SurfaceFinish'

type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]

const PAVING_IDS = new Set<PbrMaterialId>([
  'precast_stone_paving',
  'large_square_paving',
  'concrete_pavement',
  'concrete_pavers',
  'stone_tiles',
])
const LAWN_IDS = new Set<PbrMaterialId>(['grass_ground', 'leafy_grass', 'grass_worn', 'sparse_grass'])

const stableProps = new Map<
  PbrMaterialId,
  {
    userData: { campusPbrId: PbrMaterialId; campusAo?: unknown }
    normalScale: Vector2
    onBeforeCompile: (this: MeshStandardMaterial, shader: Shader) => void
    customProgramCacheKey: () => string
  }
>()

function propsFor(id: PbrMaterialId) {
  let entry = stableProps.get(id)
  if (!entry) {
    const ns = PBR_NORMAL_STRENGTH[id]
    entry = {
      userData: { campusPbrId: id },
      normalScale: new Vector2(ns, ns),
      onBeforeCompile(shader) {
        Object.assign(shader.uniforms, bakedLight)
        shader.uniforms.uCampusAo = { value: this.userData.campusAo ?? null }
        shader.uniforms.uMicroGrain = { value: mineralGrainTexture }
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D uCampusAo;\nuniform sampler2D uMicroGrain;\n#define USE_CAMPUS_AO',
        )
        prepareSurface(shader, id)
        shader.fragmentShader =
          BAKED_LIGHT +
          shader.fragmentShader.replace(
            '#include <aomap_fragment>',
            `#include <aomap_fragment>
          vec3 receiver = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
          vec3 fieldNormal = inverseTransformDirection(normal, viewMatrix);
          reflectedLight.indirectDiffuse *= groundIrradiance(receiver + fieldNormal*.68);`,
          )
        if (id === 'beige_wall_001') finish(shader, 'wall')
      },
      customProgramCacheKey: () => 'campus-v22-' + id,
    }
    stableProps.set(id, entry)
  }
  return entry
}

export function prepareSurface(
  shader: Pick<Shader, 'vertexShader' | 'fragmentShader'> & { uniforms?: Shader['uniforms'] },
  id: PbrMaterialId,
) {
  const road = id === 'asphalt_02'
  const lawn = LAWN_IDS.has(id)
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
 #include <uv_vertex>
 #ifdef USE_INSTANCING
   vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec2 span=abs(normal.y)>.5?extent.xz:(abs(normal.x)>.5?extent.zy:extent.xy);
   vMapUv*=span;
   #ifdef USE_NORMALMAP
    vNormalMapUv*=span;
   #endif
   #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv*=span;
   #endif
   #ifdef USE_BUMPMAP
    vBumpMapUv*=span;
   #endif
 #endif
 `,
  )

  if (id === 'grass_ground') {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=.8+.19*roughnessFactor;',
    )
  }

  const lum = PBR_AVERAGE_LUMINANCE[id].toFixed(3)
  const dMix = PBR_DETAIL_MIX[id].toFixed(2)
  const cMix = PBR_CHROMA_MIX[id].toFixed(2)
  const clampLo = id === 'beige_wall_001' ? '0.79' : lawn ? '0.48' : '0.45'
  const clampHi = id === 'beige_wall_001' ? '1.21' : lawn ? '1.58' : '1.52'
  const aoMix = surfaceAoMix(id).toFixed(2)

  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `
 vec3 detail=texture2D(map,vMapUv).rgb;
 mat2 antiRot=mat2(0.819,-0.574,0.574,0.819);
 vec3 macroDetail=texture2D(map,antiRot*vMapUv*0.173+vec2(0.37,0.71)).rgb;
 ${road ? `
 // Cross-fade two aggregate orientations over world-space patches.
 // Preserve fine grains while suppressing regularly spaced deep fissures.
 vec3 alternate=texture2D(map,antiRot*vMapUv*1.137+vec2(.16,.42)).rgb;
 float patchMix=smoothstep(.22,.78,roadNoise(vRoadWorld.xz*.28));
 detail=mix(detail,alternate,.18+.64*patchMix);
 detail=max(detail,vec3(.045));
 ` : ''}
 vec3 combined=${PAVING_IDS.has(id) ? 'detail' : 'mix(detail,macroDetail,0.24)'};
 float brightness=dot(combined,vec3(.2126,.7152,.0722))/${lum};
 float shade=mix(1.,clamp(brightness,${clampLo},${clampHi}),${dMix});
 vec3 chromaNorm=clamp(combined/max(dot(combined,vec3(.2126,.7152,.0722)),0.001),0.45,1.55);
 ${id === 'grass_ground' ? '\n#ifdef USE_COLOR\n shade*=.96+.05*sin(vMapUv.y*.45+sin(vMapUv.x*.36)*3.)*sin(vMapUv.x*.57+vMapUv.y*.21);\n#else\n shade*=.96+.038*sin(vMapUv.y*2.47+sin(vMapUv.x*.17))+.032*sin(vMapUv.x*.57+vMapUv.y*.82);\n#endif\n' : ''}
 diffuseColor.rgb*=shade*mix(vec3(1.),chromaNorm,${cMix});
 ${id === 'grass_ground' ? 'diffuseColor.rgb*=vec3(0.95,1.03,0.86);' : ''}
 ${road ? ASPHALT_ALBEDO_SNIPPET : ''}
 ${lawn ? 'const float lawnMean = ' + lum + ';\n' + LAWN_ALBEDO_SNIPPET : ''}
 `,
  )

  // Physical indirect ambient + Lagarde specular occlusion (never darkens direct sunlight).
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <aomap_fragment>',
    `#include <aomap_fragment>
 #ifdef USE_CAMPUS_AO
   float campusAo = mix(1.0, texture2D(uCampusAo, vMapUv).r, ${aoMix});
   reflectedLight.indirectDiffuse *= campusAo;
   #if defined( USE_CLEARCOAT )
     clearcoatSpecularIndirect *= campusAo;
   #endif
   #if defined( USE_ENVMAP ) && defined( STANDARD )
     float campusDotNV = saturate( dot( geometryNormal, geometryViewDir ) );
     reflectedLight.indirectSpecular *= computeSpecularOcclusion( campusDotNV, campusAo, material.roughness );
   #endif
 #endif`,
  )

  if (road) {
    injectAsphaltRoadShader(shader)
  } else if (lawn) {
    if (!shader.uniforms) shader.uniforms = {}
    injectLawnShader(shader as Pick<Shader, 'vertexShader' | 'fragmentShader' | 'uniforms'>)
  } else if (PAVING_IDS.has(id)) {
    injectPavingSheenShader(shader)
  }
}

export function CampusSurface({
  id,
  repeat,
  color = '#ffffff',
  double = false,
  vertices = false,
  emissive = '#000000',
  intensity = 0,
}: {
  id: PbrMaterialId
  repeat: [number, number]
  color?: string
  double?: boolean
  vertices?: boolean
  emissive?: string
  intensity?: number
}) {
  const maps = getPbrTextureSet(id, ...repeat)
  const stable = propsFor(id)
  stable.userData.campusAo = maps.aoMap
  return (
    <meshPhysicalMaterial
      key={id}
      userData={stable.userData}
      map={maps.map}
      color={color}
      emissive={emissive}
      emissiveIntensity={intensity}
      vertexColors={vertices}
      side={double ? DoubleSide : FrontSide}
      roughness={surfaceRoughness(id)}
      metalness={id === 'metal_plate' ? 0.72 : 0.0}
      ior={id === 'asphalt_02' ? 1.46 : 1.5}
      reflectivity={LAWN_IDS.has(id) ? 0.19 : 0.5}
      clearcoat={surfaceClearcoat(id, false)}
      clearcoatRoughness={surfaceClearcoatRoughness(id, false)}
      envMapIntensity={surfaceEnvIntensity(id)}
      normalMap={maps.normalMap}
      normalScale={stable.normalScale}
      roughnessMap={usesRoughnessMap(id) ? maps.roughnessMap : undefined}
      onBeforeCompile={stable.onBeforeCompile}
      customProgramCacheKey={stable.customProgramCacheKey}
    />
  )
}
