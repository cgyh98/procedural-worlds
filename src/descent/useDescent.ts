import { create } from 'zustand'

// ─────────────────────────────────────────────────────────────────────────────
// The descent: one continuous fall from the planet into the water (Powers of Ten)
//
//   'planet'  on the Ocean planet: the camera flies into a spot on the surface
//   'fade'    a short fade while the World loads (the bay)
//   'bay'     in the World: from high above the bay, down to the water, through the
//             surface, into the follow view behind the jellyfish
//   'idle'    nothing: every tab drives its own camera as usual
// The driver (DescentDriver, inside the canvas) moves the camera; the overlay shows
// the power of ten and a caption from `descentView`.
// ─────────────────────────────────────────────────────────────────────────────

export type DescentPhase = 'idle' | 'planet' | 'fade' | 'bay'

type DescentState = {
  phase: DescentPhase
  setPhase: (p: DescentPhase) => void
}

export const useDescent = create<DescentState>((set) => ({
  phase: 'idle',
  setPhase: (phase) => set({ phase }),
}))

/** What the overlay shows (per frame, so a plain object, not React state). */
export const descentView = {
  meters: 1e7, // the scale, for the "10ⁿ m" label
  caption: '',
  fade: 0, // 0 … 1 black-out during the switch
}

/** The clock time the descent happens at: night 2, 21:00, a thin waxing crescent. */
export const DESCENT_NIGHT = 1.25
