import { gauge, stopOf, type GaugeStop } from '../modules/registry'
import type { WorldModule } from '../modules/types'
import { useWorld } from '../store/useWorld'
import { useDescent, levelOf, LEVELS } from '../descent/useDescent'
import { goToLevel, playJourney, stepLevel, stopJourney } from '../descent/journey'
import { ConceptCard } from './ConceptCard'
import { formatSyllabus } from './formatSyllabus'
import { useUi } from './useUi'

// The depth gauge: the atlas's one navigation (vault/decisions/depth-gauge-ui.md).
// A vertical line down the left edge, read like a depth sounding:
//
//   ○ the moon
//   ● the bay            ← where you are (glows)
//       terrain      05–09
//       erosion      10
//     ▸ tides & flood fill 11
//       Where does the light collect?      (the label: the chapter's question,
//       The tide carries plankton in…       one line, More)
//   ○ the surface
//   ○ below
//   ✦ how it's made
//
// Clicking a level moves there softly (the journey's camera glide); clicking a step
// cuts straight to it. Only the stop you're at opens, so the gauge stays short.
export function Gauge({ module, debug }: { module: WorldModule; debug: boolean }) {
  const setActiveModule = useWorld((s) => s.setActiveModule)
  const { phase, autoplay } = useDescent()
  const recording = useUi((s) => s.recording)
  const here = stopOf(module.id)
  const hereIndex = here ? gauge.indexOf(here) : -1
  const level = levelOf(module.id)
  const busy = phase !== 'idle'

  // A level: glide there (the journey). Not a level (how it's made): just go.
  const visit = (stop: GaugeStop) => {
    if (stop.level >= 0) goToLevel(stop.level)
    else setActiveModule(stop.groups[0].modules[0].id)
  }

  return (
    <>
      {/* Darkens the left edge so the text reads over any scene */}
      <div className="gauge-veil" aria-hidden />
      <nav className="gauge" aria-label="Depth gauge: from the moon down to below the surface">
        <header className="gauge-head">
          <span
            className="gauge-kicker"
            title="Keys: Enter / Shift+Enter down / up a level · P play the journey · PageDown / PageUp (or ] / [) next / previous step · V debug layer · H record mode · O adjust · R restart the step"
          >
            ☾ you are the disturbance
          </span>
          {!recording && (
            <span className="gauge-journey">
              <button onClick={() => stepLevel(-1)} disabled={busy || level === 0} title="Up one level (Shift+Enter)" aria-label="Up one level">
                ↑
              </button>
              <button onClick={() => stepLevel(1)} disabled={busy || level === LEVELS.length - 1} title="Down one level (Enter)" aria-label="Down one level">
                ↓
              </button>
              <button
                className={autoplay ? 'on' : undefined}
                onClick={() => (autoplay ? stopJourney() : playJourney())}
                title={autoplay ? 'Stop the journey (Esc)' : 'Play the whole journey on its own, level by level (P)'}
                aria-label={autoplay ? 'Stop the journey' : 'Play the journey'}
              >
                {autoplay ? '■' : '▶'}
              </button>
            </span>
          )}
        </header>

        <ol className="gauge-stops">
          {gauge.map((stop, i) => {
            const active = stop === here
            const cls = ['stop', active && 'active', i < hereIndex && 'above', stop.level < 0 && 'coda'].filter(Boolean).join(' ')
            return (
              <li key={stop.id} className={cls}>
                <button className="stop-name" onClick={() => visit(stop)} disabled={busy} aria-current={active ? 'location' : undefined}>
                  <span className="stop-dot" aria-hidden>
                    {stop.level < 0 ? '✦' : ''}
                  </span>
                  {stop.name}
                </button>

                {active && (
                  <div className="stop-body">
                    <ul className="steps" aria-label={`Steps at ${stop.name}`}>
                      {stop.groups.map((g) => (
                        <li key={g.label || stop.id} className="step-group">
                          {g.label && <span className="step-heading">{g.label}</span>}
                          {g.modules.map((m) => (
                            <button
                              key={m.id}
                              className={m.id === module.id ? 'step active' : 'step'}
                              onClick={() => setActiveModule(m.id)}
                              title={m.concept}
                              aria-current={m.id === module.id ? 'page' : undefined}
                            >
                              {m.title}
                              {m.syllabus.length > 0 && <span className="step-num">{formatSyllabus(m.syllabus)}</span>}
                            </button>
                          ))}
                        </li>
                      ))}
                    </ul>
                    <ConceptCard key={module.id} module={module} debug={debug} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
