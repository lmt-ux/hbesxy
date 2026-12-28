import { residenceAt } from '../../config/residences'
import { local } from '../../config/planScale'
import { NorthCourt } from './components/NorthCourt'
import { Html } from '@react-three/drei'
import { useSceneContext } from '../../context/SceneContext'
import { SHUANGZHI_LANDMARKS } from './shuangzhiAvenue.config'
import { AvenueRoadway } from './components/AvenueRoadway'
import { AvenueGrassSlope } from './components/AvenueGrassSlope'
import { ArchSculpture } from './components/ArchSculpture'
import { AvenueProps } from './components/AvenueProps'
import { SummerGroundCover, type GroundPatch } from '../../engine/schoolKit/GroundCover'

// 双至大道两侧草坪的夏季草叶分布（避开路口、环岛与铺装）
const avenueLawnAreas: GroundPatch[] = [
  { x: 53, offset: 0.084, z: -89.35, w: 58, d: 2.7, tufts: 1500, scale: 0.128, seed: 3 },
  { x: 150, z: -89.35, w: 80, d: 2.7, tufts: 2100, scale: 0.128, seed: 5 },
  { x: 228, z: -89.35, w: 24, d: 2.7, tufts: 700, scale: 0.128, seed: 7 },
  { x: 55, offset: 0.084, z: -110.85, w: 52, d: 2.4, tufts: 1300, scale: 0.128, seed: 11 },
  { x: 150, z: -110.85, w: 92, d: 2.4, tufts: 2300, scale: 0.128, seed: 13 },
  { x: 231, z: -110.85, w: 22, d: 2.4, tufts: 600, scale: 0.128, seed: 17 },
]

export function ShuangzhiAvenueScene() {
  const { selectedItem, showLabels, enableLighting, selectLandmark } = useSceneContext()
  const isNight = false

  function pick(x: number, z: number) {
    if (x >= 279 && x <= 331 && z <= -181) {
      selectLandmark(SHUANGZHI_LANDMARKS.find((p) => p.id === 'theme-post')!)
      return
    }
    const id =
      x > 226 && x < 254 && z < -174
        ? 'charging-court'
        : x > 220 && x < 228 && z < -149
          ? 'market-arcade'
          : z < -111 && x < 206
            ? 'dorm-15-17'
            : z < -110 && x >= 206 && x < 256
              ? 'box-plaza'
              : x >= 266 && z < -104
                ? 'canteen'
                : x < 100
                  ? 'shuangzhi-avenue'
                  : x < 232
                    ? 'zhijing-north'
                    : 'shuangzhi-roundabout'
    selectLandmark(SHUANGZHI_LANDMARKS.find((p) => p.id === id)!)
  }
  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        if (
          local(e.point.x) > 131 &&
          local(e.point.x) < 141 &&
          local(e.point.z) > -126 &&
          local(e.point.z) < -113 &&
          e.point.y < 0.3
        ) {
          selectLandmark(SHUANGZHI_LANDMARKS.find((p) => p.id === 'parcel-station')!)
          return
        }
        const dorm = residenceAt(e.point.x, e.point.z, e.point.y)
        if (dorm) selectLandmark(dorm)
        else pick(local(e.point.x), local(e.point.z))
      }}
    >
      <AvenueRoadway enableLighting={enableLighting} />
      <NorthCourt night={isNight} enableLighting={enableLighting} />
      <AvenueGrassSlope />
      <ArchSculpture enableLighting={enableLighting} />
      <SummerGroundCover patches={avenueLawnAreas} />
      <AvenueProps isNight={isNight} />

      {showLabels && (
        <>
          <Html zIndexRange={[12, 1]} position={[45, 9, -100]} center style={{ pointerEvents: 'none' }}>
            <div className={`landmark-tag ${selectedItem?.id === SHUANGZHI_LANDMARKS[0].id ? 'active' : ''}`}>
              双至大道
            </div>
          </Html>
          <Html zIndexRange={[12, 1]} position={[145, 9, -100]} center style={{ pointerEvents: 'none' }}>
            <div className={selectedItem?.id === 'zhijing-north' ? 'landmark-tag active' : 'landmark-tag'}>
              双至大道北段
            </div>
          </Html>
          {SHUANGZHI_LANDMARKS.slice(3).map((p) => (
            <Html
              key={p.id}
              zIndexRange={[12, 1]}
              position={[p.position[0], p.id === 'dorm-15-17' ? 22 : 16, p.position[2]]}
              center
              style={{ pointerEvents: 'none' }}
            >
              <div className={selectedItem?.id === p.id ? 'landmark-tag active' : 'landmark-tag'}>
                {p.name}
              </div>
            </Html>
          ))}
          <Html zIndexRange={[12, 1]} position={[260, 9, -100]} center style={{ pointerEvents: 'none' }}>
            <div className={`landmark-tag ${selectedItem?.id === SHUANGZHI_LANDMARKS[2].id ? 'active' : ''}`}>
              罗汉松环岛
            </div>
          </Html>
        </>
      )}
    </group>
  )
}
