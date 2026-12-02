import { create } from 'zustand'

// ─────────────────────────────────────────────────────────────────────────────
// The journey: four levels of scale, each its own interactive step, and soft moves
// between them that YOU choose (vault/claude/descent-feedback-plan.md):
//   The moon     (Ocean planet)       who decides when the sea can glow
//   The bay      (Tides & flood fill) lagoons trap the glow, the tide opens and closes them
//   The surface  (the kayak)          every paddle stroke lights the water
//   Below        (the dive)           you are the disturbance
// While a move is running, `phase` is 'running' and the journey owns the camera
// (orbit controls, the kayak's and the jellyfish's follow cameras step aside).
// ─────────────────────────────────────────────────────────────────────────────

export type DescentPhase = 'idle' | 'running'

type DescentState = {
  phase: DescentPhase
  autoplay: boolean // "play the journey": move through the levels on its own (for the video)
  setPhase: (p: DescentPhase) => void
  setAutoplay: (v: boolean) => void
}

export const useDescent = create<DescentState>((set) => ({
  phase: 'idle',
  autoplay: false,
  setPhase: (phase) => set({ phase }),
  setAutoplay: (autoplay) => set({ autoplay }),
}))

// Each level's caption (vault/claude/caption-copy.md): a short title and one plain line,
// shown as a glass strip at the top when you arrive. "You stir the water / You stir
// the dark" carries "you are the disturbance" through both scales.
export type Level = { id: string; name: string; module: string; title: string; line: string }

export const LEVELS: Level[] = [
  { id: 'moon', name: 'The moon', module: 'planet', title: 'Darkness is the stage.', line: 'Moonlight drowns the glow; only dark nights reveal it.' },
  { id: 'bay', name: 'The bay', module: 'biomes', title: 'Light gets trapped.', line: 'Enclosed lagoons hold the plankton. The tide decides when.' },
  { id: 'surface', name: 'The surface', module: 'surface', title: 'You stir the water.', line: 'Each stroke wakes the plankton, then lets it sleep.' },
  { id: 'below', name: 'Below', module: 'world', title: 'You stir the dark.', line: 'Swim, and the sea lights up behind you.' },
]

/** Which level a step is (−1 = a lab step that isn't one of the four levels). */
export const levelOf = (moduleId: string) => LEVELS.findIndex((l) => l.module === moduleId)

/** What the overlay shows (per frame, so a plain object, not React state). */
export const descentView = {
  fade: 0, // 0 … 1 dark fade while the scene switches
  caption: -1, // the level whose caption shows (index in LEVELS), −1 = none
  captionAt: 0, // performance.now() when the caption was set (it fades after a while)
}

/** Requests to the driver: go to a level, stop. `resume`: clock was playing before autoplay paused it. */
export const descentControl = { target: -1, stop: false, resume: false, short: false } // short: the ~30 s journey (Shift+P)

/** The night the automatic journey happens on (held still): night 4, 02:10, a young
 *  crescent (13 % lit), the lowest tide of that night: lagoons cut off and glowing,
 *  flashlight fish out. Repeatable takes for the video. */
export const DESCENT_NIGHT = 3.68
