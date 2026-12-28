import { westLevel } from '../../../config/westGrade'
import { useMemo } from 'react'
import * as THREE from 'three'
import { textureService } from '../../../service/textureService'

interface ArchSculptureProps {
  enableLighting: boolean
}

// Four arch sculpture. Building footprints live in NorthCourt.
export function ArchSculpture({ enableLighting }: ArchSculptureProps) {
  const cortenTex = useMemo(() => textureService.getCortenSteel(), [])

  const fourArchArcadeGeo = useMemo(() => {
    const bayW = 2.65
    const totalW = bayW * 4
    const halfTotal = totalW / 2
    const topH = 3.65
    const archSpringH = 2.25
    const archR = 0.94

    const shape = new THREE.Shape()
    shape.moveTo(-halfTotal, 0)
    shape.lineTo(-halfTotal, topH)
    shape.lineTo(halfTotal, topH)
    shape.lineTo(halfTotal, 0)

    for (let i = 3; i >= 0; i--) {
      const cx = -halfTotal + (i + 0.5) * bayW
      shape.lineTo(cx + archR, 0)
      shape.lineTo(cx + archR, archSpringH)
      shape.absarc(cx, archSpringH, archR, 0, Math.PI, false)
      shape.lineTo(cx - archR, 0)
    }
    shape.lineTo(-halfTotal, 0)
    shape.closePath()

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.48,
      bevelEnabled: false,
      curveSegments: 24,
    })
    geom.translate(0, 0, -0.24)
    geom.rotateY(Math.PI / 2)
    geom.computeVertexNormals()
    return geom
  }, [])

  return (
    <group>
      {/* 1. Signature Flat-Topped 4-Arch Corten Steel Sculpture at SW Bend Park */}
      <mesh
        geometry={fourArchArcadeGeo}
        position={[-10.2, westLevel + 0.09, -79]}
        rotation={[0, -0.22, 0]}
        castShadow={enableLighting}
      >
        <meshLambertMaterial map={cortenTex} />
      </mesh>
    </group>
  )
}
