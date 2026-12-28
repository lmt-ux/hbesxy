import { useLayoutEffect, useRef } from 'react'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { library } from '../../../config/axisLevels'
import { Box3, BoxGeometry, Color, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'
import { registerCameraLod } from '../../../engine/performance/CameraLodManager'
import { mineralGrainTexture } from '../../../engine/components/SurfaceFinish'

type Block = [x: number, y: number, z: number, w: number, h: number, d: number, angle: number, color: string]
const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.014)
const distantBlock = new BoxGeometry()

// Full-depth stone reveals. Keep the joints aligned through the window heads.
export class Courses {
  blocks: Block[] = []
  face(x: number, z: number, angle: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    return (
      start: number,
      end: number,
      base: number,
      top: number,
      cols: number,
      rows: number,
      depth = 0.42,
      color = '#e4d8c1',
    ) => {
      const w = (end - start) / cols,
        h = (top - base) / rows
      for (let i = 0; i < cols; i++) {
        const u = start + w * (i + 0.5)
        for (let j = 0; j < rows; j++)
          this.blocks.push([
            x + c * u - (s * depth) / 2,
            base + h * (j + 0.5),
            z - s * u - (c * depth) / 2,
            w - 0.012,
            h - 0.013,
            depth,
            angle,
            color,
          ])
      }
    }
  }
}

function stoneFinish(
  shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0],
  night: boolean,
  stairs: boolean,
) {
  shader.uniforms.uGrain = { value: mineralGrainTexture }
  shader.vertexShader =
    'varying vec3 vStone; varying vec3 vUnit;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vStone = (modelMatrix * instanceMatrix * vec4(position,1.)).xyz;
    vUnit = position;
  `,
    )
  shader.fragmentShader =
    'varying vec3 vStone; varying vec3 vUnit; uniform sampler2D uGrain;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 p = vec2(vStone.x+vStone.z,vStone.y+vStone.x*.34);
    vec3 grain = texture2D(uGrain,p*.67).rgb-.5;
    float shade = 1.+dot(grain,vec3(.19,.14,.12)) + .09*(texture2D(uGrain,p*.097).b-.5);
    float joint = max(abs(vUnit.x),abs(vUnit.y));
    diffuseColor.rgb *= shade * (1.-.23*smoothstep(.48,.50,joint));
    ${stairs ? 'diffuseColor.rgb *= .81+.19*smoothstep(-.5,-.16,vUnit.y);' : ''}
  `,
    )
  if (night)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    ${
      stairs
        ? `
      float pool=pow(.5+.5*cos(vStone.z*.46),3.);
      float wash=(.56+.63*pool+.13*cos(vStone.z*.57))*(1.0-.26*smoothstep(1.4,${library.y.toFixed(2)},vStone.y));
      wash*=mix(.32,1.,smoothstep(245.,260.,vStone.x));
      totalEmissiveRadiance += diffuseColor.rgb*vec3(.95,.98,1.)*wash;
    `
        : `
      float wallY=max(0.,vStone.y-${library.y.toFixed(2)});
      float graze=.094+.17*exp(-.085*wallY)+.07*pow(max(0.,cos((vStone.x+vStone.z)*.89)),4.)*exp(-.13*wallY);
      totalEmissiveRadiance += diffuseColor.rgb*vec3(1.,.92,.79)*graze;
    `
    }
  `,
    )
}

// Stable identities: React Three Fiber re-applies any prop whose identity
// changed, and re-assigning onBeforeCompile would drop the cascaded shadow hook.
type StoneShader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]
const stoneCompile = [false, true].map((night) =>
  [false, true].map((stairs) => ({
    onBeforeCompile: (shader: StoneShader) => stoneFinish(shader, night, stairs),
    customProgramCacheKey: () => 'library-stone-' + night + stairs,
  })),
)

export function LibraryStone({
  courses,
  night,
  stairs = false,
}: {
  courses: Courses
  night: boolean
  stairs?: boolean
}) {
  const mesh = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = mesh.current,
      obj = new Object3D(),
      color = new Color()
    courses.blocks.forEach(([x, y, z, w, h, d, yaw, tint], i) => {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.y = yaw
      obj.updateMatrix()
      m.setMatrixAt(i, obj.matrix)
      m.setColorAt(i, color.set(tint).multiplyScalar(1 + 0.036 * Math.sin(i * 24.658 + y * 311.4)))
    })
    m.instanceMatrix.needsUpdate = true
    m.instanceColor!.needsUpdate = true
    m.computeBoundingSphere()
    m.computeBoundingBox()
    const box = new Box3()
    return registerCameraLod((pos) => {
      const distance = box.copy(m.boundingBox!).applyMatrix4(m.matrixWorld).distanceToPoint(pos)
      m.geometry = distance > (m.geometry === block ? 72 : 65) ? distantBlock : block
    })
  }, [courses])
  const stable = stoneCompile[Number(night)][Number(stairs)]
  return (
    <instancedMesh ref={mesh} args={[block, undefined, courses.blocks.length]} castShadow receiveShadow>
      <meshStandardMaterial
        key={Number(night)}
        roughness={stairs ? 0.54 : 0.71}
        onBeforeCompile={stable.onBeforeCompile}
        customProgramCacheKey={stable.customProgramCacheKey}
      />
    </instancedMesh>
  )
}
