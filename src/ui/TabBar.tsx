import { chapterOf, chapters } from '../modules/registry'
import type { WorldModule } from '../modules/types'
import { useWorld } from '../store/useWorld'
import { formatSyllabus } from './formatSyllabus'

// The atlas navigation, one row with two levels (vault/decisions/atlas-chapters.md):
//
//   ☾ │ The conductor  I The bay  II The water  III The floor  IV The disturbance  ✦ │ 1 Terrain  2 Erosion  3 Tides & flood fill
//
// Chapters follow the light down from the moon; each answers one question. The second
// level is the STEP BAR of the current chapter: its steps, numbered, with the syllabus
// badge, so a merged chapter always shows what it contains.
// Record mode (H) hides everything but the active chapter and step (ui.css).
export function TabBar({ activeId }: { activeId: string }) {
  const setActiveModule = useWorld((s) => s.setActiveModule)
  const current = chapterOf(activeId)

  return (
    <nav className="tabbar" aria-label="Atlas chapters and steps">
      <span className="tabbar-logo" title="You are the disturbance. Keys: Enter / Shift+Enter next / previous level · P play the journey · PageDown / PageUp (or ] / [) next / previous step · V debug layer · H record mode · R restart the step">
        ☾
      </span>

      <div className="chapters">
        {chapters.map((c) => (
          <button
            key={c.id}
            className={c === current ? 'chapter active' : 'chapter'}
            onClick={() => setActiveModule(c.modules[0].id)}
            title={`${c.title}: ${c.question}`}
          >
            {c.numeral && <span className="chapter-num">{c.numeral}</span>}
            <span className="chapter-title">{c.title}</span>
          </button>
        ))}
      </div>

      {current && current.modules.length > 1 && (
        <div className="plates" aria-label={`Steps of ${current.title}`}>
          {current.modules.map((m, i) => (
            <StepTab key={m.id} module={m} index={i + 1} active={m.id === activeId} onClick={() => setActiveModule(m.id)} />
          ))}
        </div>
      )}
    </nav>
  )
}

function StepTab({ module: m, index, active, onClick }: { module: WorldModule; index: number; active: boolean; onClick: () => void }) {
  return (
    <button className={active ? 'tab active' : 'tab'} onClick={onClick} title={m.concept}>
      <span className="tab-step">{index}</span>
      {m.title}
      {/* Syllabus numbers as a small badge, e.g. "12–14" */}
      {m.syllabus.length > 0 && <span className="tab-num">{formatSyllabus(m.syllabus)}</span>}
    </button>
  )
}
