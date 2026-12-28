import { useMemo } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { OsmPitch } from '../../domain/campus'

interface PitchMeshProps {
  pitch: OsmPitch
  showLabels: boolean
  isSelected: boolean
  enableLighting: boolean
  onSelect: () => void
}

export function PitchMesh({
  pitch,
  showLabels,
  isSelected,
  enableLighting,
  onSelect,
}: PitchMeshProps) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    pitch.polygon.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z)
      else shape.lineTo(x, -z)
    })
    shape.closePath()
    const geom = new THREE.ShapeGeometry(shape)
    geom.rotateX(-Math.PI / 2)
    return geom
  }, [pitch.polygon])

  const surfaceColor =
    pitch.sport === 'soccer'
      ? '#3a8c40'
      : pitch.sport === 'basketball'
        ? '#2e6f95'
        : pitch.sport === 'tennis'
          ? '#2f855a'
          : '#b44638'

  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {pitch.sport === 'soccer' && (
        <mesh
          geometry={geometry}
          position={[pitch.centroid[0] * -0.14, 0.06, pitch.centroid[1] * -0.14]}
          scale={[1.14, 1, 1.14]}
          receiveShadow={enableLighting}
        >
          {enableLighting ? (
            <meshStandardMaterial color="#b44638" roughness={0.85} />
          ) : (
            <meshLambertMaterial color="#b44638" />
          )}
        </mesh>
      )}

      <mesh geometry={geometry} position={[0, 0.12, 0]} receiveShadow={enableLighting}>
        {enableLighting ? (
          <meshStandardMaterial
            color={surfaceColor}
            roughness={0.88}
            emissive={isSelected ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected ? 0.25 : 0}
          />
        ) : (
          <meshLambertMaterial
            color={surfaceColor}
            emissive={isSelected ? '#38bdf8' : '#000000'}
            emissiveIntensity={isSelected ? 0.25 : 0}
          />
        )}
      </mesh>

      {showLabels && (
        <Html
          position={[pitch.centroid[0], 7, pitch.centroid[1]]}
          center
          distanceFactor={170}
          style={{ pointerEvents: 'none' }}
        >
          <div className={`landmark-tag ${isSelected ? 'active' : ''}`}>
            {pitch.name}
          </div>
        </Html>
      )}
    </group>
  )
}
