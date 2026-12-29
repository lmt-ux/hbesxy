import { island, deckX, decks } from '../../config/lakePlan'
import { courts, tennis, badminton, westStand, eastHall } from '../../config/sportsPlan'
import { graniteLane, lowerLoop } from '../../config/northRoute'
import { chargingRow, eastWalk } from '../../config/marketPlan'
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
  marketWalk,
} from '../../config/sitePlan'
import { annexes, mainLibrary } from '../../config/axisLevels'
import { local, metresPerUnit } from '../../config/planScale'
import { gate, arc, riverside } from '../../scenes/westGate/gatePlan'
import { approach } from '../../scenes/westGate/roadPlan'
import { residenceAt } from '../../config/residences'
import { tours } from '../../config/tours'
import { contours } from './contours'
import { memo } from 'react'
import { guidePlaces } from '../guideData'
import type { SelectedLandmark } from '../../domain/campus'
import { useTelemetryStore } from '../../store/telemetryStore'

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

const [tx, tz, tw, td] = track

interface CampusVectorMapProps {
  mode: 'radar' | 'full'
  pan?: { x: number; y: number }
  zoom?: number
  showResidences?: boolean
  tourIndex: number | null
  selectedId: string | null
  hoveredId?: string | null
  visibleLandmarkIds?: Set<string>
  onPickLandmark?: (landmark: SelectedLandmark) => void
  onHoverLandmark?: (landmark: SelectedLandmark | null) => void
  className?: string
}

/**
 * Shared GTA VI Neo-Miami high-contrast vector campus map.
 * Used both in the compact bottom-left HUD radar and the interactive fullscreen Map tab.
 */
export function CampusVectorMap({
  mode,
  zoom = 1,
  pan = { x: 0, y: 0 },
  showResidences = false,
  tourIndex,
  selectedId,
  hoveredId = null,
  visibleLandmarkIds,
  onPickLandmark,
  onHoverLandmark,
  className,
}: CampusVectorMapProps) {
  const t = useTelemetryStore()
  const isFull = mode === 'full'

  function handleSvgClick(event: React.MouseEvent<SVGSVGElement>) {
    if (!onPickLandmark) return
    const svg = event.currentTarget
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    const inside = residenceAt(pt.x * metresPerUnit, pt.y * metresPerUnit, 10)
    const near = guidePlaces.filter(item => !visibleLandmarkIds || visibleLandmarkIds.has(item.id)).sort(
      (a, b) =>
        Math.hypot(a.position[0] - pt.x, a.position[2] - pt.y) -
        Math.hypot(b.position[0] - pt.x, b.position[2] - pt.y),
    )[0]
    if (inside && (!visibleLandmarkIds || visibleLandmarkIds.has(inside.id))) onPickLandmark(inside)
    else if (near && Math.hypot(near.position[0] - pt.x, near.position[2] - pt.y) < 24) onPickLandmark(near)
  }

  const px = local(t.x)
  const pz = local(t.z)
  const deg = (t.yaw * 180) / Math.PI

  return (
    <svg
      onClick={handleSvgClick}
      className={className}
      viewBox={(isFull
        ? [301.5 + pan.x - 373.5 / zoom, 19 + pan.y - 280 / zoom, 747 / zoom, 560 / zoom]
        : [px - 158, pz - 103, 316, 206]).join(' ')}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="player-cone" cx="50%" cy="100%" r="100%">
          <stop offset="0%" stopColor="#5ce1e6" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#5ce1e6" stopOpacity="0" />
        </radialGradient>
        <filter id="vice-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <Ground isFull={isFull} />

      {/* Active walking tour route */}
      {tourIndex !== null && tours[tourIndex] && (
        <polyline
          points={tours[tourIndex].path.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke="#ffffff"
          strokeWidth={isFull ? 5 : 8}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#vice-glow)"
        />
      )}

      {/* Landmark pins in Full Map mode */}
      {isFull &&
        guidePlaces.map((item, idx) => {
          if (visibleLandmarkIds && !visibleLandmarkIds.has(item.id)) return null
          const isSelected = selectedId === item.id
          const isHovered = hoveredId === item.id
          if (!showResidences && item.id.startsWith('residence-') && !isSelected && !isHovered) return null
          return (
            <g
              key={item.id}
              transform={`translate(${item.position[0]}, ${item.position[2]}) scale(${1 / Math.sqrt(zoom)})`}
              className="cursor-pointer"
              onMouseEnter={() => onHoverLandmark?.(item)}
              onMouseLeave={() => onHoverLandmark?.(null)}
              onClick={(e) => {
                e.stopPropagation()
                onPickLandmark?.(item)
              }}
            >
              <title>{item.name}</title>
              {(isSelected || isHovered) && (
                <circle
                  r={isSelected ? 22 : 17}
                  fill="none"
                  stroke={isSelected ? '#ffffff' : '#5ce1e6'}
                  strokeWidth="2.5"
                  opacity="0.85"
                />
              )}
              <circle
                r={isSelected ? 12.5 : isHovered ? 11.5 : 9}
                fill={isSelected ? '#ffffff' : isHovered ? '#5ce1e6' : 'rgba(13, 21, 34, 0.92)'}
                stroke={isSelected ? '#fff5eb' : 'rgba(255,255,255,0.72)'}
                strokeWidth="1.6"
              />
              <text
                textAnchor="middle"
                y="3.8"
                fontSize="9.5"
                fontWeight="700"
                fill={isSelected || isHovered ? '#091118' : '#f8fafc'}
                style={{ pointerEvents: 'none' }}
              >
                {idx + 1}
              </text>
            </g>
          )
        })}

      {/* Selected landmark pulse ring in Radar mode */}
      {!isFull &&
        selectedId &&
        (() => {
          const sel = guidePlaces.find((l) => l.id === selectedId)
          if (!sel) return null
          return (
            <circle
              cx={sel.position[0]}
              cy={sel.position[2]}
              r="22"
              stroke="#ffffff"
              strokeWidth="6"
              fill="rgba(255, 126, 103, 0.18)"
            />
          )
        })()}

      {/* Scale bar (only in full interactive map so it never collides with radar footer) */}
      {isFull && (
        <g opacity="0.72">
          <path d="M540 248v6h83.33v-6" stroke="#e2e8f0" strokeWidth="2.4" fill="none" />
          <text
            x="581"
            y="241"
            fontSize={13}
            fontWeight="600"
            textAnchor="middle"
            fill="#e2e8f0"
          >
            100 m
          </text>
        </g>
      )}

      {/* Player live position + GTA 6 FOV cone */}
      <g pointerEvents="none" transform={`translate(${px} ${pz}) rotate(${deg})`}>
        <path
          d={isFull ? 'M0 0 L-26 -58 A64 64 0 0 1 26 -58 Z' : 'M0 0 L-44 -96 A104 104 0 0 1 44 -96 Z'}
          fill="url(#player-cone)"
        />
        <path
          d={isFull ? 'M0 -13 L8.5 8 L0 4 L-8.5 8 Z' : 'M0 -17 L11 11 L0 6 L-11 11 Z'}
          fill="#ffffff"
          stroke="#0a101b"
          strokeWidth={isFull ? 2.4 : 3}
          filter="url(#vice-glow)"
        />
      </g>
    </svg>
  )
}

/** The directory reuses the plan geometry without subscribing to the live camera. */
export function PlacePlan({ position }: { position: SelectedLandmark['position'] }) {
  return (
    <svg className="place-plan" viewBox="-215 -96 430 192" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g style={{ transform: 'translate(' + -position[0] + 'px,' + -position[2] + 'px)' }}>
        <Ground isFull={false} />
      </g>
      <circle r="16" fill="#fff" opacity=".22" />
      <circle r="7" stroke="white" strokeWidth="3" fill="#151515" />
    </svg>
  )
}

const Ground = memo(function Ground({ isFull }: { isFull: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id="vice-lake-grad" x2="100%" y2="100%">
          <stop stopColor="#548aa0" />
          <stop offset="1" stopColor="#34576b" />
        </linearGradient>
        <pattern id="map-grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M50 0H0V50" fill="none" stroke="#fff" strokeOpacity=".09" strokeWidth="1.2" />
        </pattern>
        <radialGradient id="map-base">
          <stop stopColor="#495853" />
          <stop offset=".55" stopColor="#364542" />
          <stop offset="1" stopColor="#252e31" />
        </radialGradient>
      </defs>
      <rect x="-330" y="-552" width="1260" height="1140" fill="url(#map-base)" />
      {isFull && <path d={contours()} stroke="#b7ddc1" strokeWidth=".85" opacity=".22" fill="none" />}
      <rect x="-1400" y="-1200" width="3400" height="2400" fill="url(#map-grid)" />
      <path d="M-39 -113 L18 -132 79 -111 88 -173 139 -186 228 -181 271 -225 657 -231 651 -53 612 -44 627 105 536 164 441 127 422 254 316 271 279 138 202 130 119 144 -7 117Z" fill="#a2c19e" opacity=".23" />
      <path d="M-32 -107H257V-214H650V-76H455L482 -30V113H-32Z" fill="#92adb1" opacity=".21" />
      {/* Road network (sleek slate base + luminous hairline center) */}
      <g fill="none" stroke="#a1bdaf" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={lowerLoop.map((p) => p.join(',')).join(' ')} />
        <polyline points={graniteLane.map((p) => p.join(',')).join(' ')} />
        <path d="M121 -162H137 M122.8 -152V-117 M249.6 -172V-120" />
        <path d={`M227 ${eastWalk.z} H256 M228 ${eastWalk.z} V-164 H224 V-129`} />
        <path d="M20.25 -100 H400 L450 -53 L477 -20 V117 H316 M477 117 H545.5 M260 -100 V-196 L281 -218 H640 V-70 M91 -100 V-25 M91 25V98 H185 V25 M191 -30V-100 M204 -105V-174 M391 19V113.8 M344 -169V-218 M449 -189V-84H639 M545 -188V-84 M344 -189H449L459 -188H639 M348 -161H449 M348 -127.5H366 M375 -127.5H449 M438 -98V-128 M449 -148H639 M449 -114H639" />
        <path d={`M${slope.entryX} 117 V${slope.top} C403 135.13 383 150.07 383 165 V210 L335 225 L343 247 L400 230 Z`} />
        <path d="M-57 -180V140 M-43 -90V140 M-12 0H10 M13 35V90H91" strokeWidth="8" />
        {[riverside, approach, arc((gate.inner + gate.outer) / 2)].map((line, i) => (
          <polyline key={i} points={line.map((p) => p.join(',')).join(' ')} />
        ))}
        <circle cx={ring[0]} cy={ring[1]} r="13" stroke="rgba(255,255,255,0.45)" />
      </g>

      {/* Subtle cyan/sunset arterial road highlights */}
      <g fill="none" stroke="#eef9ec" strokeWidth="1.6" strokeLinecap="round">
        <path d="M20.25 -100 H400 L450 -53 L477 -20 V109 H316" />
        <path d="M260 -100 V-196 L281 -218 H640 V-70" />
      </g>

      {/* Green central avenue & specialty strips */}
      <path d="M22 0H226" stroke="rgba(64, 168, 132, 0.34)" strokeWidth="34" />
      <rect
        x={chargingRow[0] - chargingRow[2] / 2}
        y={chargingRow[1] - chargingRow[3] / 2}
        width={chargingRow[2]}
        height={chargingRow[3]}
        fill="rgba(92, 225, 230, 0.35)"
      />
      <rect
        x={marketWalk.x - 2}
        y={marketWalk.z}
        width={4}
        height={marketWalk.pitch * marketWalk.bays}
        fill="rgba(255, 138, 112, 0.45)"
      />

      {/* West Gate south lot & driving court */}
      <rect x="18" y="25.5" width="71" height="40" fill="rgba(148,163,184,0.22)" />
      <rect x="18" y="65.5" width="68" height="22" fill="rgba(100,116,139,0.28)" />
      <rect x="24" y="88" width="70" height="26" fill="rgba(217,119,87,0.24)" />
      <path d="M92.4 89.2 H196" fill="none" stroke="rgba(180,192,205,0.34)" strokeWidth="5" />
      <path d="M89 -25V25 M92 -25V25 M95 -25V25" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />

      {/* Sundial plaza */}
      <circle cx="136" cy="0" r="13" fill="rgba(248, 198, 126, 0.52)" stroke="rgba(255, 225, 178, 0.65)" strokeWidth="1.5" />

      {/* Ruqin Lake & island */}
      <polygon
        points={lake.map((p) => p.join(',')).join(' ')}
        fill="url(#vice-lake-grad)"
        stroke="rgba(92, 225, 230, 0.55)"
        strokeWidth="2"
      />
      <polygon points={island.map((p) => p.join(',')).join(' ')} fill="rgba(54, 130, 108, 0.68)" />
      {decks.map((d) => (
        <polyline
          key={d.from}
          fill="none"
          stroke="rgba(248, 226, 192, 0.55)"
          strokeWidth="2"
          points={Array.from({ length: d.to - d.from + 1 }, (_, i) =>
            [deckX(d, d.from + i), d.from + i].join(','),
          ).join(' ')}
        />
      ))}

      {/* Courts */}
      <rect x="322" y="-10" width="21" height="20" fill="rgba(226,232,240,0.32)" />
      {[courts, tennis, badminton].map((list, i) =>
        list.map(([x, z]) => (
          <rect
            key={x + ':' + z}
            x={x - (i === 2 ? 3 : 6.5)}
            y={z - (i === 2 ? 6 : 12)}
            width={i === 2 ? 6 : 13}
            height={i === 2 ? 12 : 24}
            fill="rgba(36, 152, 146, 0.52)"
            stroke={z < 0 ? 'rgba(205, 220, 235, 0.45)' : 'rgba(255, 126, 103, 0.55)'}
            strokeWidth="1.4"
          />
        )),
      )}

      {/* Exhibition walk & brick arcade */}
      <path
        d={`M${exhibit.x} ${exhibit.z} l${exhibit.dx} ${exhibit.dz} M277 0H467`}
        stroke="rgba(245, 236, 220, 0.4)"
        strokeWidth={6}
        fill="none"
      />
      <path d="M348 -14V14 M348 -14H395 M348 14H395" stroke="rgba(244, 130, 108, 0.55)" strokeWidth="3.5" fill="none" />

      {/* Building footprints */}
      {buildings.map(([x, z, width, depth, a = 0], i) => (
        <rect
          key={i}
          transform={`translate(${x} ${z}) rotate(${(-a * 180) / Math.PI})`}
          x={-width / 2}
          y={-depth / 2}
          width={width}
          height={depth}
          rx="1.5"
          fill="#c8d4d3"
          stroke="#f1f7ec"
          strokeWidth="0.8"
        />
      ))}

      {/* Stadium track */}
      <rect
        x={tx - tw / 2 + 4}
        y={tz - td / 2 + 4}
        width={tw - 8}
        height={td - 8}
        rx={tw / 2}
        fill="rgba(45, 132, 106, 0.56)"
        stroke="rgba(255, 134, 106, 0.75)"
        strokeWidth="7.5"
      />


      <g transform={'translate(' + tx + ' ' + tz + ')'} fill="none" stroke="#edfff6" strokeWidth="1" opacity=".65">
        <rect x="-24" y="-45" width="48" height="90" />
        <circle r="8" />
        <path d="M-24 0H24 M-13 -45v12h26v-12 M-13 45v-12h26v12" />
      </g>
      {isFull && (
        <g pointerEvents="none" fill="#edfff6" fontSize="13" fontWeight="600" textAnchor="middle" letterSpacing="4" opacity=".85">
          <text x="136" y="132">教学区</text>
          <text x="461" y="-235">学生公寓</text>
          <text x="564" y="111">运动区</text>
          <text x="307" y="73">如琴湖</text>
          <text x="638" y="235" letterSpacing="0">N</text>
          <path d="M638 241l-7 21 7 -4 7 4Z" />
        </g>
      )}
    </>
  )
})
