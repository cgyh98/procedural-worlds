import { chapterOf, findModule } from '../registry'
import { useWorld } from '../../store/useWorld'
import { SYLLABUS } from './syllabus'
import './syllabus.css'

const STATUS_LABEL = { here: 'shown', partly: 'partly', planned: 'planned', not: 'not here' }

// The syllabus index: every class module, and the step where it lives.
// Click a row to open that step. (Imports the registry at render time only, so the
// registry → this module → registry import cycle is harmless.)
export function SyllabusIndex() {
  const setActiveModule = useWorld((s) => s.setActiveModule)

  return (
    <section className="syllabus" aria-label="Class syllabus index">
      <h2 className="syllabus-title">Where each class module lives</h2>
      <p className="syllabus-intro">
        The atlas follows the light, from the moon down to the seafloor. This index follows the course: each module, and the step that shows it.
      </p>
      <ol className="syllabus-list">
        {SYLLABUS.map((row) => {
          const step = row.step ? findModule(row.step) : undefined
          const chapter = row.step ? chapterOf(row.step) : undefined
          const where = step ? `${chapter?.numeral ? chapter.numeral + ' · ' : ''}${chapter?.title ?? ''} → ${step.title}` : (row.where ?? '—')
          const content = (
            <>
              <span className="syl-n">{String(row.n).padStart(2, '0')}</span>
              <span className="syl-topic">{row.topic}</span>
              <span className={`syl-status ${row.status}`}>{STATUS_LABEL[row.status]}</span>
              <span className="syl-where">{where}</span>
              <span className="syl-how">{row.how}</span>
            </>
          )
          return (
            <li key={row.n} className={row.status === 'not' ? 'dim' : undefined}>
              {step ? (
                <button className="syl-row" onClick={() => setActiveModule(step.id)} title={`Open ${step.title}`}>
                  {content}
                </button>
              ) : (
                <div className="syl-row">{content}</div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
