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

export type Level = { id: string; name: string; module: string; caption: string }

export const LEVELS: Level[] = [
  { id: 'moon', name: 'The moon', module: 'planet', caption: 'The moon conducts: it decides when the sea can glow' },
  { id: 'bay', name: 'The bay', module: 'biomes', caption: 'Lagoons trap the glow; the tide opens and closes them' },
  { id: 'surface', name: 'The surface', module: 'surface', caption: 'You are the disturbance: every paddle stroke lights the water' },
  { id: 'below', name: 'Below', module: 'world', caption: 'Below, still the disturbance: a jellyfish stirring the dark' },
]

/** Which level a step is (−1 = a lab step that isn't one of the four levels). */
export const levelOf = (moduleId: string) => LEVELS.findIndex((l) => l.module === moduleId)

/** What the overlay shows (per frame, so a plain object, not React state). */
export const descentView = {
  fade: 0, // 0 … 1 dark fade while the scene switches
  caption: '',
  captionAt: 0, // performance.now() when the caption was set (it fades after a while)
}

/** Requests to the driver: go to a level, stop. `resume`: clock was playing before autoplay paused it. */
export const descentControl = { target: -1, stop: false, resume: false }

/** The night the automatic journey happens on (held still): night 4, 02:10, a young
 *  crescent (13 % lit), the lowest tide of that night: lagoons cut off and glowing,
 *  flashlight fish out. Repeatable takes for the video. */
export const DESCENT_NIGHT = 3.68
