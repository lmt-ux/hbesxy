import { ChevronLeft, ChevronRight } from 'lucide-react'
import { tours } from '../config/tours'
import { useGuide } from '../store/guideStore'
import { byId } from './guideData'
import { ExternalLink, Navigation, X } from 'lucide-react'
import { VR_TOUR_URL } from '../config/campusConfig'
import { useSceneContext } from '../context/SceneContext'

export function LandmarkDetailCard() {
  const { mode, selectedItem, clearSelected, flyTo, selectLandmark } = useSceneContext()
  const tour = useGuide((s) => s.tour)
  const steps = tour === null ? [] : tours[tour].stops
  const index = steps.indexOf(selectedItem?.id ?? '')
  if (!selectedItem) return null

  return (
    <div className="glass-card detail-card">
      <div className="detail-header">
        <div>
          <div className="detail-title">{selectedItem.name}</div>
          <div className="detail-sub">{selectedItem.subtitle}</div>
        </div>
        <button className="icon-btn" onClick={clearSelected}>
          <X size={16} />
        </button>
      </div>
      <p className="detail-desc">{selectedItem.description}</p>
      {index >= 0 && (
        <div className="tour-move">
          <button disabled={!index} onClick={() => selectLandmark(byId.get(steps[index - 1])!, true)}>
            <ChevronLeft size={13} />
            上一站
          </button>
          <span>
            {index + 1} / {steps.length}
          </span>
          <button
            disabled={index === steps.length - 1}
            onClick={() => selectLandmark(byId.get(steps[index + 1])!, true)}
          >
            下一站
            <ChevronRight size={13} />
          </button>
        </div>
      )}
      <div className="detail-actions">
        <button
          className="primary-btn"
          onClick={() => flyTo(selectedItem.viewPoint, selectedItem.position, selectedItem.aerialOffset)}
        >
          <Navigation size={14} />
          <span>{mode === 'first-person' ? '瞬移到此处' : '飞往此处'}</span>
        </button>
        <a
          href={selectedItem.vrUrl ?? VR_TOUR_URL}
          target="_blank"
          rel="noreferrer"
          className="secondary-btn"
        >
          <ExternalLink size={14} />
          <span>720° 实景</span>
        </a>
      </div>
    </div>
  )
}
