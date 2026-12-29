import { useEffect, useMemo } from 'react'
import { useGLTF, useTexture } from '@react-three/drei'
import * as T from 'three'
import type { Plant } from './TreeStand'
import { metresPerUnit } from '../../config/planScale'
import { canopyExposure } from '../schoolKit/canopyExposure'
import { structureLod, useStructureIndices } from '../performance/structureLod'
import { windMaterial } from '../schoolKit/wind'
interface Props {
  plants: Plant[]
  id: string
}
// Orient the baked silhouette about its root. Select a canopy view above
// tree level so the rows keep their full projected area from the air.
const farGeo = new T.PlaneGeometry(1.18, 1).translate(0, 0.5, 0)
function stand(geo: T.BufferGeometry, mat: T.Material, plants: Plant[], size: T.Vector3, leaf: boolean) {
  const mesh = new T.InstancedMesh(geo, mat, plants.length),
    o = new T.Object3D(),
    color = new T.Color()
  plants.forEach(([x, y, z, h, w, a], i) => {
    o.position.set(x, y - 0.04, z)
    o.rotation.y = a
    const s = w / size.x / metresPerUnit
    o.scale.set(s, h / size.y, s)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    if (leaf)
      mesh.setColorAt(
        i,
        color.setRGB(0.86 + 0.1 * Math.sin(a), 0.97 + 0.07 * Math.cos(a * 3), 0.79 + 0.13 * Math.sin(a * 5)),
      )
  })
  mesh.userData.ignoreRuler = leaf
  mesh.receiveShadow = mesh.castShadow = true
  mesh.computeBoundingSphere()
  return mesh
}
function shadeSilhouette(
  original: T.MeshStandardMaterial['onBeforeCompile'],
): T.MeshStandardMaterial['onBeforeCompile'] {
  return function (this: T.MeshStandardMaterial, shader, renderer) {
    original.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 leafUV=vec2(fract(vMapUv.x*3.),vMapUv.y);
      float edge=length((leafUV-vec2(.48,.69))*vec2(1.8,2.3));
      float light=.4+.34*leafUV.y+.13*sin(leafUV.y*13.+leafUV.x*8.)+.14*edge;
      float detail=sin(leafUV.x*31.+sin(leafUV.y*45.))*sin(leafUV.y*27.+leafUV.x*7.);
      // Avoid invented high-frequency stipple on subpixel distant crowns.
      float detailWeight=1.-smoothstep(.55,2.2,max(fwidth(leafUV.x)*31.,fwidth(leafUV.y)*45.));
      diffuseColor.rgb*=vec3(.62,.88,.55)*(light+.16*detail*detailWeight);
   `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      outgoingLight = totalDiffuse + totalSpecular*.025 + diffuseColor.rgb*.13;
      #include <opaque_fragment>
    `,
      )
  }
}
const atlasDepth = new WeakMap<T.Texture, T.MeshDepthMaterial>()
const atlasMats = new WeakMap<T.Texture, T.MeshStandardMaterial>()
export function Silhouette({ plants, id }: Props) {
  const tex = useTexture('/assets/summer/' + id + '.webp')
  const mesh = useMemo(() => {
    tex.colorSpace = T.SRGBColorSpace
    if (!atlasMats.has(tex)) {
      const m = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.52, roughness: 0.86, side: T.DoubleSide })
      m.customProgramCacheKey = () => 'canopy-atlas'
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace(
            '#include <begin_vertex>',
            `
         #include <begin_vertex>
         vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-instanceMatrix[3].xyz;
         vec3 ray=normalize(eye);
         float yaw=atan(ray.x,ray.z);
         float side=step(0.,instanceMatrix[0].x);
         vec2 axis=normalize(vec2(cos(yaw),-sin(yaw)));
         bool above=ray.y>.78;
         vec3 local=vec3(axis.x*position.x,position.y,axis.y*position.x);
         if(above)local=vec3(position.x,.7,(.5-position.y)*1.18);
         vec2 offset=local.xz*length(instanceMatrix[0].xz);
         local.xz=inverse(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*offset;
         transformed=local;
         vMapUv.x=(clamp(uv.x,.015,.985)+(above?2.:side))/3.;
       `,
          )
          .replace(
            '#include <defaultnormal_vertex>',
            `
         #include <defaultnormal_vertex>
         transformedNormal=mat3(viewMatrix)*normalize(vec3(position.x,.86+position.y*.35,position.y-.55));
       `,
          )
      }
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: tex,
        alphaTest: 0.45,
        side: T.DoubleSide,
      })
      depth.onBeforeCompile = m.onBeforeCompile
      depth.customProgramCacheKey = () => 'shadow-atlas'
      atlasDepth.set(tex, depth)
      m.onBeforeCompile = shadeSilhouette(m.onBeforeCompile)
      atlasMats.set(tex, m)
    }
    const mesh = stand(farGeo, atlasMats.get(tex)!, plants, new T.Vector3(1, 1, 1), true)
    mesh.customDepthMaterial = atlasDepth.get(tex)
    // Far billboard silhouettes sit outside near shadow focus; disabling shadow casting
    // eliminates thousands of alpha-tested shadow quads across all CSM cascades.
    mesh.castShadow = false
    mesh.receiveShadow = false
    return mesh
  }, [plants, tex])
  useEffect(
    () => () => {
      mesh.dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} />
}
function template(root: T.Group, mid: boolean) {
  const wood = root.getObjectByName('Bark') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  const crown = root.getObjectByName('Summer') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  const box = new T.Box3().setFromObject(root),
    size = box.getSize(new T.Vector3())
  size.x = Math.max(size.x, size.z)
  const leaves = crown.geometry.clone()
  const mat = crown.material.clone()
  if (mat.map) mat.map.anisotropy = 4
  mat.alphaTest = 0.42
  mat.alphaToCoverage = true
  mat.roughness = 0.72
  mat.envMapIntensity = 0.56
  mat.side = T.DoubleSide
  leaves.setAttribute('canopyExposure', canopyExposure(crown.geometry))
  windMaterial(mat, true, true)
  // The shadow pass must use the same alpha cutout and wind deformation
  // as the visible leaves. A static depth pass leaves the canopy swimming.
  const depth = new T.MeshDepthMaterial({
    map: mat.map,
    alphaTest: mat.alphaTest,
    side: T.DoubleSide,
    depthPacking: T.RGBADepthPacking,
  })
  windMaterial(depth, true)
  // Each six indices form a complete leaf card. Retain whole clusters and
  // enlarge the surviving cards around their own centre for the middle LOD.
  const pos = leaves.attributes.position,
    normal = leaves.attributes.normal
  const indices: number[] = [],
    v = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < pos.count; i += 4) {
    // Thin whole cards, not individual triangles, leaving openings for sunlight.
    if (mid ? (i / 4) % 5 !== 0 : (i / 4) % 3 === 1) continue
    c.set(0, 0, 0)
    for (let j = i; j < i + 4; j++) c.add(v.fromBufferAttribute(pos, j))
    c.multiplyScalar(0.25)
    for (let j = i; j < i + 4; j++) {
      v.fromBufferAttribute(pos, j)
      v.sub(c)
        .multiplyScalar(mid ? 1.78 : 0.98) // 1/5 * 1.78² ≈ 2/3 * .98²: retain projected leaf area
        .add(c)
      pos.setXYZ(j, v.x, v.y, v.z)
      // Mix a twig-scale normal with the overall crown. Keep the lower
      // leaves soft instead of giving every card a flat upward normal.
      v.set(
        v.x + (v.x - c.x) * 1.8,
        0.52 + (v.y - size.y * 0.55) * 0.68 + (v.y - c.y) * 1.8,
        v.z + (v.z - c.z) * 1.8,
      ).normalize()
      normal.setXYZ(j, v.x, v.y, v.z)
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  leaves.setIndex(indices)
  leaves.computeBoundingSphere()
  return { wood, leaves, mat, depth, size }
}
const variants = new Map<string, ReturnType<typeof template>>()
// Root-collar ground contact shadow & subtle damp moss for ALL trunks, plus
// optional campus limewash paint following the bark vertices.
const styledBark = new WeakMap<T.MeshStandardMaterial, Map<boolean, T.MeshStandardMaterial>>()
function styleBark(source: T.MeshStandardMaterial, limewash: boolean) {
  let byMode = styledBark.get(source)
  if (!byMode) {
    byMode = new Map()
    styledBark.set(source, byMode)
  }
  const cached = byMode.get(limewash)
  if (cached) return cached
  const material = source.clone()
  material.roughness = Math.max(material.roughness ?? 0.88, 0.86)
  if (material.normalScale) material.normalScale.set(1.45, 1.45)
  material.customProgramCacheKey = () => (limewash ? 'tree-bark-lime-v3' : 'tree-bark-root-v3')
  material.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 barkLocalPos;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      barkLocalPos = position;
      #ifdef USE_INSTANCING
        barkLocalPos.y *= length(instanceMatrix[1].xyz);
      #endif`,
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      // Organic root-collar ground contact darkening + subtle damp moss near soil
      float rootWave = 0.08 * sin(barkLocalPos.x * 29.0 + barkLocalPos.z * 23.0);
      float ridge = dot(barkLocalPos.xz,vec2(167.,211.)) + 2.6*sin(barkLocalPos.y*4.+rootWave);
      float barkFade = 1.-smoothstep(.55,2.6,fwidth(ridge));
      diffuseColor.rgb *= 1.+.085*barkFade*sin(ridge);
      float rootAO = 0.46 + 0.54 * smoothstep(0.0, 0.92 + rootWave, barkLocalPos.y);
      float mossMask = (1.0 - smoothstep(0.08, 0.72 + rootWave, barkLocalPos.y)) * 0.32;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.84, 0.62), mossMask) * rootAO;
      ${
        limewash
          ? `float top = 0.72 + 0.036 * sin(barkLocalPos.x * 94.0) + 0.025 * cos(barkLocalPos.z * 113.0);
      float paint = 1.0 - smoothstep(top - 0.045, top + 0.023, barkLocalPos.y);
      float grain = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 lime = vec3(0.64, 0.63, 0.54) * (0.73 + 0.27 * smoothstep(0.03, 0.25, grain));
      float soil = smoothstep(0.02, 0.24, barkLocalPos.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(lime * 0.55, lime, soil), paint * 0.88);`
          : ''
      }`,
      )
  }
  byMode.set(limewash, material)
  return material
}
export function NaturalStand({
  plants,
  id,
  mid,
  limewash = false,
}: Props & { mid: boolean; limewash?: boolean }) {
  const { scene } = useGLTF('/assets/summer/' + id + '.glb')
  const indices = useStructureIndices()
  const { trunk, crown } = useMemo(() => {
    const key = id + mid
    if (!variants.has(key)) variants.set(key, template(scene, mid))
    const { wood, leaves, mat, depth, size } = variants.get(key)!
    const crown = stand(leaves, mat, plants, size, true)
    crown.customDepthMaterial = depth
    return {
      trunk: stand(
        mid ? structureLod(wood.geometry, id, indices) : wood.geometry,
        styleBark(wood.material, limewash),
        plants,
        size,
        false,
      ),
      crown,
    }
  }, [scene, plants, id, mid, limewash, indices])
  useEffect(
    () => () => {
      trunk.dispose()
      crown.dispose()
    },
    [trunk, crown],
  )
  return (
    <>
      <primitive object={trunk} />
      <primitive object={crown} />
    </>
  )
}
