import type { Group } from 'three'
import { registerKitSolids } from '../../service/modelCollision'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { routeNetwork } from '../../service/landscapeGeometry'
import { CampusSurface } from './CampusSurface'
import { TreeStand } from './TreeStand'
import { Kit, SITE_ASPHALT } from '../siteKit/kitBuilder'
import { KitBatch } from '../siteKit/KitBatch'

export { Kit }

export function SiteKit({ kit }: { kit: Kit }) {
  const group = useRef<Group>(null)
  useLayoutEffect(() => {
    if (!group.current) return
    group.current.updateWorldMatrix(true, false)
    return registerKitSolids(kit,group.current.matrixWorld)
  }, [kit])
  const routes = useMemo(() => routeNetwork(kit.routes, kit.height), [kit])

  return (
    <group ref={group}>
      {routes.map(({ color, geometry }, i) => (
        <mesh key={i} geometry={geometry} receiveShadow>
          <CampusSurface
            id={color === SITE_ASPHALT ? 'asphalt_02' : 'precast_stone_paving'}
            color={color}
            repeat={color === SITE_ASPHALT ? [0.15, 0.15] : [0.39, 0.39]}
          />
        </mesh>
      ))}
      {!!kit.trees.length && <TreeStand plants={kit.trees} />}
      {!!kit.glass.length && <KitBatch items={kit.glass} kind="glass" reflection={kit.reflection} />}
      {!!kit.steel.length && <KitBatch items={kit.steel} kind="steel" />}
      {!!kit.metal.length && <KitBatch items={kit.metal} kind="metal" />}
      {!!kit.lit.length && <KitBatch items={kit.lit} kind="lit" />}
      {!!kit.walls.length && <KitBatch items={kit.walls} kind="wall" />}
      {!!kit.roads.length && <KitBatch items={kit.roads} kind="road" />}
      {!!kit.paving.length && <KitBatch items={kit.paving} kind="paver" />}
      {!!kit.boxes.length && <KitBatch items={kit.boxes} kind="box" />}
      {!!kit.cylinders.length && <KitBatch items={kit.cylinders} kind="cylinder" />}
      {!!kit.stones.length && <KitBatch items={kit.stones} kind="stone" />}
      {!!kit.turf.length && <KitBatch items={kit.turf} kind="turf" />}
      {!!kit.foliage.length && <KitBatch items={kit.foliage} kind="leaf" />}
      {!!kit.disks.length && <KitBatch items={kit.disks} kind="disk" />}
    </group>
  )
}
