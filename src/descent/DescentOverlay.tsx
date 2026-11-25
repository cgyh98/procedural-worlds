import { useEffect, useState } from 'react'
import { useDescent, descentView } from './useDescent'
import './descent.css'

// The Powers of Ten overlay: a square frame in the middle of the view, the scale as a
// power of ten, a caption, and the black fade while the scene switches.
export function DescentOverlay() {
  const phase = useDescent((s) => s.phase)
  const [view, setView] = useState({ meters: descentView.meters, caption: descentView.caption, fade: 0 })

  useEffect(() => {
    if (phase === 'idle') return
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      setView({ meters: descentView.meters, caption: descentView.caption, fade: descentView.fade })
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  if (phase === 'idle') return null
  const power = Math.round(Math.log10(Math.max(view.meters, 1)))
  return (
    <div className="descent" aria-live="polite">
      <div className="descent-fade" style={{ opacity: view.fade }} />
      <div className="descent-frame" />
      <div className="descent-label">
        <span className="descent-power">
          10<sup>{power}</sup> m
        </span>
        {view.caption && <span className="descent-caption">{view.caption}</span>}
      </div>
    </div>
  )
}
