import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Group, Vector3 } from 'three'
import { useShaderPackStore } from '../shaderPack/shaderPackStore'
import { useSceneContext } from '../../context/SceneContext'
import { registerCameraLod } from '../performance/CameraLodManager'
import { NaturalStand, Silhouette } from './RealisticTree'
import { treeTrunkSolids,registerVisualEntities } from '../../service/physicalEntityCollision'

export type Plant = [x: number, y: number, z: number, height: number, spread: number, angle: number]
export type Species = 'Aspen Small' | 'Ash Small' | 'Lakeside'
interface Props {
  plants: Plant[]
  species?: Species
  range?: number
  limewash?: boolean
  /** Keep distant/outer-mountain trees strictly as lightweight silhouettes (zero 3D GLB/shadow cost). */
  silhouetteOnly?: boolean
}

function Cell({ plants, species, range, limewash, silhouetteOnly }: Props) {
  const { enableLighting } = useSceneContext()
  const id = species === 'Aspen Small' ? 'avenue' : species === 'Lakeside' ? 'lakeside' : 'garden'
  const root = useRef<Group>(null!)
  const [lod, set] = useState(2)
  const lodRef = useRef(2)
  lodRef.current = lod

  const center = useMemo(() => {
    const c = new Vector3()
    for (const [x, y, z, h] of plants) c.add(new Vector3(x, y + h * 0.5, z))
    return c.divideScalar(plants.length)
  }, [plants])

  const v = useMemo(() => new Vector3(), [])

  useLayoutEffect(()=>{
    if(silhouetteOnly||!root.current)return
    root.current.updateWorldMatrix(true,false)
    return registerVisualEntities(treeTrunkSolids(plants,id,root.current.matrixWorld))
  },[plants,id,silhouetteOnly])

  useEffect(() => {
    if (silhouetteOnly) return
    return registerCameraLod((cameraPos, cameraAlt, detail) => {
      if (!root.current) return
      const d = v.copy(center).applyMatrix4(root.current.matrixWorld).distanceTo(cameraPos)
      const cur = lodRef.current
      const aerial = cameraAlt > 95
      const light = useShaderPackStore.getState().renderTier === 'performance'
      const nearCut = enableLighting ? (light ? 25 : 38) : 22
      const midCut = enableLighting
        ? Math.min((range ?? 100) * 1.65, light ? 72 : aerial ? 105 : 110)
        : Math.min(range ?? 92, 66)
      const next = d < nearCut * detail + (cur === 0 ? 5 : 0) ? 0 : d < midCut * detail + (cur !== 2 ? 8 : 0) ? 1 : 2
      if (cur !== next) {
        lodRef.current = next
        set(next)
      }
    })
  }, [center, enableLighting, range, silhouetteOnly, v])

  const far = <Silhouette plants={plants} id={id} />
  return (
    <group ref={root}>
      <Suspense fallback={null}>
        {silhouetteOnly || lod === 2 ? (
          far
        ) : (
          <Suspense fallback={far}>
            <NaturalStand id={id} plants={plants} mid={lod === 1} limewash={limewash} />
          </Suspense>
        )}
      </Suspense>
    </group>
  )
}

export function TreeStand({ plants, species = 'Ash Small', range, limewash, silhouetteOnly }: Props) {
  const cells = useMemo(() => {
    const map = new Map<string, Plant[]>()
    const size = plants.length > 500 ? 128 : 32
    for (const plant of plants) {
      const key = Math.floor(plant[0] / size) + ',' + Math.floor(plant[2] / size)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(plant)
    }
    return Array.from(map)
  }, [plants])
  return (
    <>
      {cells.map(([key, group]) => (
        <Cell
          key={key}
          plants={group}
          species={species}
          range={range}
          limewash={limewash}
          silhouetteOnly={silhouetteOnly}
        />
      ))}
    </>
  )
}
