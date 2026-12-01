import { useEffect, useState } from 'react'
import { descentView, LEVELS } from './useDescent'
import './journey.css'

const CAPTION_SECONDS = 6 // how long a level's caption stays after you arrive

// What the journey draws over the scene: the level's caption when you arrive and the
// dark fade while a move switches scenes. The caption is a glass strip at the top:
//   ● 02 · the bay │ Light gets trapped. Enclosed lagoons hold the plankton…
// The levels themselves are in the depth gauge (ui/Gauge.tsx).
export function JourneyOverlay() {
  const [view, setView] = useState({ fade: 0, caption: -1, show: false })

  // Copy the per-frame values into the DOM a few times a second
  useEffect(() => {
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const show = descentView.caption >= 0 && performance.now() - descentView.captionAt < CAPTION_SECONDS * 1000
      setView((v) =>
        Math.abs(v.fade - descentView.fade) < 0.01 && v.caption === descentView.caption && v.show === show
          ? v
          : { fade: descentView.fade, caption: descentView.caption, show },
      )
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <>
      <div className="journey-fade" style={{ opacity: view.fade }} />
      {view.show && LEVELS[view.caption] && (
        <div key={view.caption} className="journey-caption" role="status">
          <span className="caption-dot" aria-hidden />
          <span className="caption-level">
            {String(view.caption + 1).padStart(2, '0')} · {LEVELS[view.caption].name.toLowerCase()}
          </span>
          <span className="caption-divider" aria-hidden />
          <span className="caption-text">
            <span className="caption-title">{LEVELS[view.caption].title}</span> <span className="caption-line">{LEVELS[view.caption].line}</span>
          </span>
        </div>
      )}
    </>
  )
}
