import { useEffect, useState } from 'react'
import { useWorld } from '../store/useWorld'
import { useUi } from '../ui/useUi'
import { useDescent, descentView, levelOf, LEVELS } from './useDescent'
import { goToLevel, playJourney, stepLevel, stopJourney } from './journey'
import './journey.css'

const CAPTION_SECONDS = 6 // how long a level's caption stays after you arrive

// The scale rail: the four levels of the journey, top centre under the tab bar.
// Click a level to move there (softly); ↑ / ↓ step one level; ▶ plays the whole
// journey on its own (for the video). Under it: the level's caption when you arrive,
// and the dark fade while a move switches scenes.
export function JourneyOverlay() {
  const activeId = useWorld((s) => s.activeModuleId)
  const { phase, autoplay } = useDescent()
  const recording = useUi((s) => s.recording)
  const here = levelOf(activeId)
  const [view, setView] = useState({ fade: 0, caption: '', show: false })

  // Copy the per-frame values into the DOM a few times a second
  useEffect(() => {
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const show = !!descentView.caption && performance.now() - descentView.captionAt < CAPTION_SECONDS * 1000
      setView((v) =>
        Math.abs(v.fade - descentView.fade) < 0.01 && v.caption === descentView.caption && v.show === show
          ? v
          : { fade: descentView.fade, caption: descentView.caption, show },
      )
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const busy = phase !== 'idle'
  return (
    <>
      <div className="journey-fade" style={{ opacity: view.fade }} />
      <nav className="journey" aria-label="Scale: the four levels of the journey">
        <div className="journey-rail">
          {!recording && (
            <button className="journey-step" onClick={() => stepLevel(-1)} disabled={busy || here <= 0} title="Up one level (Shift+Enter)">
              ↑
            </button>
          )}
          <ol>
            {LEVELS.map((l, i) => (
              <li key={l.id} className={i === here ? 'active' : here >= 0 && i < here ? 'above' : undefined}>
                <button onClick={() => goToLevel(i)} disabled={busy} title={l.caption}>
                  {l.name}
                </button>
              </li>
            ))}
          </ol>
          {!recording && (
            <button className="journey-step" onClick={() => stepLevel(1)} disabled={busy || here >= LEVELS.length - 1} title="Down one level (Enter)">
              ↓
            </button>
          )}
          {!recording && (
            <button
              className={autoplay ? 'journey-play on' : 'journey-play'}
              onClick={() => (autoplay ? stopJourney() : playJourney())}
              title={autoplay ? 'Stop the journey (Esc)' : 'Play the whole journey on its own, level by level (P)'}
            >
              {autoplay ? '■' : '▶'}
            </button>
          )}
        </div>
        {view.show && (
          <p key={view.caption} className="journey-caption">
            {view.caption}
          </p>
        )}
      </nav>
    </>
  )
}
