import { island, deckX, decks } from '../config/lakePlan'
import { courts, tennis, badminton, westStand, eastHall } from '../config/sportsPlan'
import { graniteLane, lowerLoop } from '../config/northRoute'
import { chargingRow, eastWalk } from '../config/marketPlan'
import { marketWalk } from '../config/sitePlan'
import { Maximize2, Minimize2 } from 'lucide-react'
import { useGuide } from '../store/guideStore'
import { landmarks } from './guideData'
import { tours } from '../config/tours'
import { residenceAt } from '../config/residences'
import { metresPerUnit } from '../config/planScale'
import { annexes, mainLibrary } from '../config/axisLevels'
import { local } from '../config/planScale'
import { gate, arc, riverside } from '../scenes/westGate/gatePlan'
import { approach } from '../scenes/westGate/roadPlan'
import { Compass } from 'lucide-react'
import { useSceneContext } from '../context/SceneContext'
import { useTelemetryStore } from '../store/telemetryStore'
import {
  block18,
  classroomWings,
  commercialPods,
  sceneDorms,
  dormLink,
  dining,
  training,
  labBlocks,
  gym,
  track,
  lake,
  Footprint,
  exhibit,
  ring,
  slope,
} from '../config/sitePlan'

const buildings: Footprint[] = [
  ...classroomWings(-1),
  ...classroomWings(1),
  ...mainLibrary,
  ...annexes,
  ...training,
  ...dining,
  ...commercialPods,
  ...Object.values(sceneDorms),
  dormLink,
  ...labBlocks,
  gym,
  ...block18,
  westStand,
  eastHall,
]
const [tx, tz, w, d] = track
export function CampusMinimap() {
  const { selectedItem, selectLandmark } = useSceneContext()
  const { tour, openMap, toggleMap } = useGuide()
  const t = useTelemetryStore()
  return (
    <div className={'glass-card minimap-card' + (openMap ? ' expanded' : '')}>
      <div className="minimap-header">
        <Compass size={14} />
        校园方位{' '}
        <span className="coords">
          {Math.round(t.x)}, {Math.round(t.z)} m
        </span>
        <button title={openMap ? '收起地图' : '展开地图'} className="map-scale" onClick={toggleMap}>
          {openMap ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
      <svg
        onClick={(event) => {
          const svg = event.currentTarget,
            m = svg.getScreenCTM()
          if (!m) return
          const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse())
          const inside = residenceAt(p.x * metresPerUnit, p.y * metresPerUnit, 10)
          const near = [...landmarks].sort(
            (a, b) =>
              Math.hypot(a.position[0] - p.x, a.position[2] - p.y) -
              Math.hypot(b.position[0] - p.x, b.position[2] - p.y),
          )[0]
          if (inside || Math.hypot(near.position[0] - p.x, near.position[2] - p.y) < 32) {
            selectLandmark(inside ?? near, true)
            if (openMap) toggleMap()
          }
        }}
        className="minimap-svg"
        width="194"
        height="148"
        viewBox="-72 -238 747 560"
      >
        <g fill="none" stroke="#839798" strokeWidth="11">
          <polyline points={lowerLoop.map((p) => p.join(',')).join(' ')} />
          <polyline points={graniteLane.map((p) => p.join(',')).join(' ')} />
          <path d="M121 -162H137 M122.8 -152V-117 M249.6 -172V-120" />
          <path d={`M227 ${eastWalk.z} H256 M228 ${eastWalk.z} V-164 H224 V-129`} />
          <path d="M20.25 -100 H400 L450 -53 L477 -20 V117 H316 M477 117 H545.5 M260 -100 V-196 L281 -218 H640 V-70 M91 -100 V-25 M91 25V98 H185 V25 M191 -30V-100 M204 -105V-174 M391 19V113.8 M344 -169V-218 M449 -189V-84H639 M545 -188V-84 M344 -189H449L459 -188H639 M348 -161H449 M348 -127.5H366 M375 -127.5H449 M438 -98V-128 M449 -148H639 M449 -114H639" />
          <rect
            x={chargingRow[0] - chargingRow[2] / 2}
            y={chargingRow[1] - chargingRow[3] / 2}
            width={chargingRow[2]}
            height={chargingRow[3]}
            fill="#94c4bb"
            stroke="none"
          />
          <rect
            x={marketWalk.x - 2}
            y={marketWalk.z}
            width={4}
            height={marketWalk.pitch * marketWalk.bays}
            fill="#c68168"
            stroke="none"
          />
          <path d={`M${slope.entryX} 117 V${slope.top} C403 135.13 383 150.07 383 165 V210 L335 225 L343 247 L400 230 Z`} />
          <path d="M-57 -180V140 M-43 -90V140 M-12 0H10 M13 35V90H91" strokeWidth="8" />
          {[riverside, approach, arc((gate.inner + gate.outer) / 2)].map((line, i) => (
            <polyline key={i} points={line.map((p) => p.join(',')).join(' ')} />
          ))}
          <circle cx={ring[0]} cy={ring[1]} r="13" stroke="#dce1d9" />
        </g>
        <path d="M22 0H226" stroke="#92b889" strokeWidth="34" />
        {/* West Gate south parking lot, driving school court & Zhishan rear road */}
        <rect x="18" y="25.5" width="71" height="40" fill="#a8ada9" opacity="0.72" />
        <rect x="18" y="65.5" width="68" height="22" fill="#5e6469" opacity="0.78" />
        <rect x="24" y="88" width="70" height="26" fill="#9c5a37" opacity="0.58" />
        <path d="M50 91 C58 92 65 96 73 94 C79 98 72 103 62 101 L53 104" fill="none" stroke="#4a4f55" strokeWidth="3.5" />
        <path d="M92.4 89.2 H196" fill="none" stroke="#b9bcb7" strokeWidth="6" />
        <path d="M89 -25V25 M92 -25V25 M95 -25V25" fill="none" stroke="#f1ead6" strokeWidth="1.8" />
        <circle cx="136" cy="0" r="13" fill="#f7da92" />
        <polygon points={lake.map((p) => p.join(',')).join(' ')} fill="#4bb1cb" />
        <polygon points={island.map((p) => p.join(',')).join(' ')} fill="#649259" />
        {decks.map((d) => (
          <polyline
            key={d.from}
            fill="none"
            stroke="#ede4ce"
            strokeWidth="2"
            points={Array.from({ length: d.to - d.from + 1 }, (_, i) =>
              [deckX(d, d.from + i), d.from + i].join(','),
            ).join(' ')}
          />
        ))}
        <rect x="322" y="-10" width="21" height="20" fill="#e1dace" />
        {[courts, tennis, badminton].map((list, i) =>
          list.map(([x, z]) => (
            <rect
              key={x + ':' + z}
              x={x - (i === 2 ? 3 : 6.5)}
              y={z - (i === 2 ? 6 : 12)}
              width={i === 2 ? 6 : 13}
              height={i === 2 ? 12 : 24}
              fill="#238274"
              stroke={z < 0 ? '#d4dbce' : '#d36559'}
              strokeWidth="1.6"
            />
          )),
        )}
        <path
          d={`M${exhibit.x} ${exhibit.z} l${exhibit.dx} ${exhibit.dz} M277 0H467`}
          stroke="#e8e0cd"
          strokeWidth={7}
          fill="none"
        />
        <path d="M348 -14V14 M348 -14H395 M348 14H395" stroke="#b35b47" strokeWidth="4" fill="none" />
        {buildings.map(([x, z, width, depth, a = 0], i) => (
          <rect
            key={i}
            transform={`translate(${x} ${z}) rotate(${(-a * 180) / Math.PI})`}
            x={-width / 2}
            y={-depth / 2}
            width={width}
            height={depth}
            fill="#e0e5dc"
          />
        ))}
        <rect
          x={tx - w / 2 + 4}
          y={tz - d / 2 + 4}
          width={w - 8}
          height={d - 8}
          rx={w / 2}
          fill="#679970"
          stroke="#ce765f"
          strokeWidth="8"
        />
        {tour !== null && (
          <polyline
            points={tours[tour].path.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke="#00efb8"
            strokeWidth={openMap ? 4.2 : 7}
            strokeLinejoin="round"
          />
        )}
        {openMap &&
          landmarks.map((item, i) => (
            <g key={item.id} transform={'translate(' + item.position[0] + ',' + item.position[2] + ')'}>
              <title>{item.name}</title>
              <circle r={10} fill="#0d7772" stroke="#e1fff6" strokeWidth="1.2" />
              <text textAnchor="middle" y="4" fontSize="11" fill="white">
                {i + 1}
              </text>
            </g>
          ))}
        <path d="M540 270v6h83.33v-6" stroke="#fafcfb" strokeWidth="3" fill="none" />
        <text x="580" y="260" fontSize={openMap ? 14 : 27} textAnchor="middle" fill="#e9fffb">
          100 m
        </text>
        {selectedItem && (
          <circle
            cx={selectedItem.position[0]}
            cy={selectedItem.position[2]}
            r="22"
            stroke="#ffcc70"
            strokeWidth="6"
            fill="none"
          />
        )}
        <path
          transform={`translate(${local(t.x)} ${local(t.z)}) rotate(${(t.yaw * 180) / Math.PI})`}
          d={openMap ? 'M0 -14L8 8L0 4L-8 8Z' : 'M0 -30L16 15L0 9L-16 15Z'}
          fill="#ff9849"
          stroke="#243944"
          strokeWidth="4"
        />
      </svg>
      {openMap && (
        <div className="map-key">
          {landmarks.map((item, i) => (
            <button
              key={item.id}
              onClick={() => {
                selectLandmark(item, true)
                toggleMap()
              }}
            >
              {i + 1}　{item.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
