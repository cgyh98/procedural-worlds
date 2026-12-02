import { useUi } from './useUi'

// The parameter drawer's handle: a quiet "Adjust" button top right. Closed by default:
// you watch first, and open the sliders only if you want to play with them.
// Open, it becomes the drawer's header (the step's name and a close button); the
// sliders themselves are the leva panel underneath (App.tsx, .controls).
export function AdjustDrawer({ title }: { title: string }) {
  const { adjustOpen, setAdjustOpen, recording } = useUi()
  // Record mode: no "Adjust" button in the shot, but O still opens the drawer (with its
  // header) so a take can show a parameter changing.
  if (recording && !adjustOpen) return null
  return adjustOpen ? (
    <div className="adjust-head">
      <span>
        <span className="adjust-kicker">Adjust</span> {title}
      </span>
      <button className="adjust-close" onClick={() => setAdjustOpen(false)} title="Close the parameters (O)" aria-label="Close the parameters">
        ×
      </button>
    </div>
  ) : (
    <button className="adjust-open" onClick={() => setAdjustOpen(true)} title="Open this step's parameters: sliders, algorithm variants, debug (O)">
      <span className="adjust-icon" aria-hidden>
        ⧉
      </span>
      Adjust
    </button>
  )
}
