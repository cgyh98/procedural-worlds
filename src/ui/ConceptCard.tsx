import type { WorldModule } from '../modules/types'
import { chapterOf } from '../modules/registry'
import { formatSyllabus } from './formatSyllabus'
import { useUi } from './useUi'

// The step's label, like a museum placard, inside the depth gauge under the step's
// name (Gauge.tsx). Compact by default (the picture comes first), the rest behind
// "More" (remembered across steps):
//   What moves the light, and what hides it?     (the chapter's question: Outfit Light, moon gold)
//   one line: what you're seeing                 (body)
//   TECHNIQUES  how it’s made                    (mono label + small text: the how, always shown)
//   [More] legend · the real thing · the long explanation · where in the atlas
// Three text styles only: the question (voice), body, and Plex Mono for labels.
// The legend shows in the compact card only in debug views, which need their key.
export function ConceptCard({ module, debug }: { module: WorldModule; debug: boolean }) {
  const { detailsOpen, setDetailsOpen, recording } = useUi()
  const chapter = chapterOf(module.id)
  const legend = (debug && module.debugLegend) || module.legend
  const stepIndex = chapter ? chapter.modules.indexOf(module) : -1
  const steps = chapter?.modules.length ?? 0

  const where = [chapter && `${chapter.numeral ? chapter.numeral + ' · ' : ''}${chapter.title}`, steps > 1 && `step ${stepIndex + 1} of ${steps}`, module.syllabus.length > 0 && `module ${formatSyllabus(module.syllabus)}`]
    .filter(Boolean)
    .join(' · ')
  // The legend is part of the compact card only when debug is on (the debug view
  // recolours things, so the key is needed to read it); otherwise it waits in "More".
  const showLegend = legend && legend.length > 0 && (detailsOpen || (debug && module.debugLegend))

  return (
    <aside className={detailsOpen ? 'concept-card open' : 'concept-card'}>
      {chapter && <p className="concept-question">{chapter.question}</p>}
      <p className="concept-line">{module.concept}</p>
      {/* How it's made, always visible: the WHAT (line above) and the HOW (techniques)
          say different things, so neither repeats the other */}
      {module.techniques && (
        <p className="concept-how">
          <span className="concept-label">Techniques</span>
          {module.techniques}
        </p>
      )}

      {showLegend && (
        <ul className="legend">
          {legend.map((item) => (
            <li key={item.label}>
              <span className="swatch" style={{ background: item.swatch }} />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      {detailsOpen && (
        <div className="concept-details">
          {module.real && (
            <p>
              <span className="concept-label">The real thing:</span> {module.real}
            </p>
          )}
          <p>{module.about}</p>
          <p className="concept-where">{where}{debug && module.debugLegend ? ' · debug view' : ''}</p>
        </div>
      )}

      {!recording && (
        <button className="concept-more" onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen}>
          {detailsOpen ? 'Less' : 'More: the real thing'}
        </button>
      )}
    </aside>
  )
}
