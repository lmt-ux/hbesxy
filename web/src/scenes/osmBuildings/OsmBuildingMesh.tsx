import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { OsmBuilding } from '../../domain/campus'
import { PBRTextureSet } from '../../domain/scene'
import { textureService } from '../../service/textureService'

interface OsmBuildingMeshProps {
  building: OsmBuilding
  isSelected: boolean
  showLabels: boolean
  isNight: boolean
  enableLighting: boolean
  tilePBR: PBRTextureSet
  onSelect: () => void
}

export function OsmBuildingMesh({
  building,
  isSelected,
  showLabels,
  isNight,
  enableLighting,
  tilePBR,
  onSelect,
}: OsmBuildingMeshProps) {
  const [hovered, setHovered] = useState(false)

  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    building.polygon.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z)
      else shape.lineTo(x, -z)
    })
    shape.closePath()

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: building.height,
      bevelEnabled: false,
    })
    geom.rotateX(-Math.PI / 2)
    geom.computeVertexNormals()
    return geom
  }, [building.polygon, building.height])

  const roofOverhangGeo = useMemo(() => {
    const shape = new THREE.Shape()
    const [cx, cz] = building.centroid
    building.polygon.forEach(([x, z], idx) => {
      const ox = cx + (x - cx) * 1.045
      const oz = cz + (z - cz) * 1.045
      if (idx === 0) shape.moveTo(ox, -oz)
      else shape.lineTo(ox, -oz)
    })
    shape.closePath()

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 1.1,
      bevelSize: 0.9,
      bevelSegments: 2,
    })
    geom.rotateX(-Math.PI / 2)
    geom.computeVertexNormals()
    return geom
  }, [building.polygon, building.centroid])

  const facadeTex = useMemo(
    () => textureService.getAcademicFacade('#e2d5be', building.floors, isNight, 0.045),
    [building.floors, isNight]
  )

  const emissiveColor = isSelected ? '#3b82f6' : hovered ? '#1d4ed8' : '#000000'
  const emissiveIntensity = isSelected ? 0.28 : hovered ? 0.14 : 0

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <mesh geometry={geometry} castShadow={enableLighting} receiveShadow={enableLighting}>
        {enableLighting ? (
          <>
            <meshStandardMaterial
              attach="material-0"
              color="#2c3846"
              roughness={0.7}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
            <meshStandardMaterial
              attach="material-1"
              map={facadeTex}
              roughness={0.68}
              metalness={0.06}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </>
        ) : (
          <>
            <meshLambertMaterial
              attach="material-0"
              color="#2c3846"
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
            <meshLambertMaterial
              attach="material-1"
              map={facadeTex}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </>
        )}
      </mesh>

      <mesh
        geometry={roofOverhangGeo}
        position={[0, building.height + 0.1, 0]}
        castShadow={enableLighting}
        receiveShadow={enableLighting}
      >
        {enableLighting ? (
          <meshPhysicalMaterial
            map={tilePBR.map}
            normalMap={tilePBR.normalMap}
            roughnessMap={tilePBR.roughnessMap}
            roughness={0.48}
            metalness={0.18}
            clearcoat={0.35}
          />
        ) : (
          <meshLambertMaterial map={tilePBR.map} />
        )}
      </mesh>

      {showLabels && (
        <Html
          position={[building.centroid[0], building.height + 6.5, building.centroid[1]]}
          center
          distanceFactor={170}
          style={{ pointerEvents: 'none' }}
        >
          <div className={`landmark-tag ${isSelected ? 'active' : ''}`}>
            {building.name}
          </div>
        </Html>
      )}
    </group>
  )
}
