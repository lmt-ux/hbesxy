import { CampusSurface } from '../../engine/components/CampusSurface'
import { useMemo } from 'react'
import { EasternBoundary } from './EasternBoundary'
import { buildTerrainTiles } from './terrain/buildTerrainGeometry'

/**
 * Clean base terrain & distant Enshi mountain backdrop.
 * All outer-campus / hillside trees are removed to minimize draw calls and VRAM;
 * distant mountains blend softly into atmospheric haze & background blur.
 */
export function CampusEnvironmentScene() {
  const terrainGeometry = useMemo(buildTerrainTiles, [])

  return (
    <>
      {terrainGeometry.map((tile) => (
        <mesh geometry={tile} key={tile.uuid} receiveShadow renderOrder={500}>
          <CampusSurface vertices id="leafy_grass" repeat={[0.46, 0.46]} />
        </mesh>
      ))}

      <EasternBoundary />
    </>
  )
}
