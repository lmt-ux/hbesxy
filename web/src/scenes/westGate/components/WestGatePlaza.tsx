import { CampusSurface } from '../../../engine/components/CampusSurface'
import { courtHeight, westLevel } from '../../../config/westGrade'
import { ShapeGeometry } from 'three'
import { clipPolygons2D } from '../../../service/planarGeometry'
import { useMemo } from 'react'

import { getPbrTextureSet } from '../../../service/pbrTextureService'
import { multiPolygonToGroundShapes } from '../../../service/planarGeometry'
import { textureService } from '../../../service/textureService'
import { surfaces } from '../roadPlan'

const { carriageway, paving, grass, track, island, white, gold } = surfaces
const layers = [
  [carriageway, 0.115, 'asphalt'],
  [paving, 0.128, 'stone'],
  [track, 0.13, 'blue'],
  [grass, 0.095, 'turf'],
  [island, 0.145, 'turf'],
  [white, 0.134, 'white'],
  [gold, 0.134, 'gold'],
] as const
// Split long triangles at the two grade breaks on the exterior road.
const ground = layers.map(([plan, y, kind]) => {
  const cuts = [-80, 150, 201, 290]
  const shapes = cuts.slice(1).flatMap((b, i) => {
    const a = cuts[i]
    return multiPolygonToGroundShapes(
      clipPolygons2D('intersection', plan, [
        [
          [a, -250],
          [b, -250],
          [b, 150],
          [a, 150],
        ],
      ]),
    )
  })
  const geometry = new ShapeGeometry(shapes)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, courtHeight(p.getX(i), -210) - westLevel)
  geometry.computeVertexNormals()
  return { geometry, y, kind }
})

export function WestGatePlaza({ enableLighting }: { enableLighting: boolean }) {
  // ShapeGeometry uses metre coordinates for UVs. Adjacent asphalt shares the
  // same texture origin, including the cutout around the central island.
  const maps = useMemo(
    () => ({
      asphalt: getPbrTextureSet('asphalt_02', 1 / 7, 1 / 7),

      blue: { map: textureService.getBlueTrack(0.4, 0.4) },
    }),
    [enableLighting],
  )
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      {ground.map(({ geometry, y, kind }) => (
        <mesh key={kind + y} position={[0, 0, y]} geometry={geometry} receiveShadow>
          {kind === 'white' || kind === 'gold' ? (
            <meshBasicMaterial
              color={kind === 'white' ? '#f4f3e9' : '#ebb739'}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
          ) : kind === 'turf' ? (
            <CampusSurface id="grass_ground" repeat={[0.58, 0.58]} color="#4f7a30" />
          ) : kind === 'stone' ? (
            <CampusSurface id="large_square_paving" repeat={[0.42, 0.42]} color="#d2cabc" />
          ) : kind === 'asphalt' && enableLighting ? (
            <CampusSurface id="asphalt_02" repeat={[1 / 7, 1 / 7]} color="#5c6268" />
          ) : (
            <meshStandardMaterial
              {...(enableLighting ? maps[kind] : { map: maps[kind].map })}
              color={kind === 'asphalt' ? '#d6def0' : 'white'}
            />
          )}
        </mesh>
      ))}
    </group>
  )
}
