import type { WorldModule } from '../modules/types'
import { chapterOf } from '../modules/registry'
import { formatSyllabus } from './formatSyllabus'
import { useUi } from './useUi'
import { startDescent } from '../descent/startDescent'

// The step's label, bottom-left, laid out like a museum placard. Same layout everywhere:
//   II · THE WATER — step 1 of 2                      module 12–14
//   What carries the light, and what hides it?        (the chapter's question)
//   Currents                                          (the step)
//   one-line concept: what you're seeing
//   The real thing: a place, species or process in nature
//   colour legend (swaps to the debug legend while debug is on)
//   How it's made: the techniques
//   "+ More" → the long explanation (open/closed is remembered across steps)
export function ConceptCard({ module, debug }: { module: WorldModule; debug: boolean }) {
  const { detailsOpen, setDetailsOpen, recording } = useUi()
  const chapter = chapterOf(module.id)
  const legend = (debug && module.debugLegend) || module.legend
  const stepIndex = chapter ? chapter.modules.indexOf(module) : -1
  const steps = chapter?.modules.length ?? 0

  return (
    <aside className="concept-card">
      <div className="concept-kicker">
        <span>
          {chapter && `${chapter.numeral ? chapter.numeral + ' · ' : ''}${chapter.title}`}
          {steps > 1 && ` — step ${stepIndex + 1} of ${steps}`}
        </span>
        {module.syllabus.length > 0 && <span className="concept-badge">module {formatSyllabus(module.syllabus)}</span>}
        {debug && module.debugLegend && <span className="concept-badge debug">debug</span>}
      </div>
      {chapter && <p className="concept-question">{chapter.question}</p>}
      <h2 className="concept-title">{module.title}</h2>
      <p className="concept-line">{module.concept}</p>
      {module.real && (
        <p className="concept-real">
          <span className="concept-label">The real thing</span> {module.real}
        </p>
      )}

      {legend && legend.length > 0 && (
        <ul className="legend">
          {legend.map((item) => (
            <li key={item.label}>
              <span className="swatch" style={{ background: item.swatch }} />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      {chapter && !chapter.numeral && !recording && (
        <button className="concept-descend" onClick={startDescent} title="Fall from the planet into the bay, Powers of Ten style (key: Enter)">
          ▼ Descend into the bay <span className="concept-key">Enter</span>
        </button>
      )}

      {module.techniques && (
        <p className="concept-made">
          <span className="concept-label">How it’s made</span> {module.techniques}
        </p>
      )}

      {!recording && (
        <button className="concept-more" onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen}>
          {detailsOpen ? '– Less' : '+ More'}
        </button>
      )}
      {detailsOpen && <p className="concept-about">{module.about}</p>}
    </aside>
  )
}
