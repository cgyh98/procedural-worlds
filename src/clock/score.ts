// ─────────────────────────────────────────────────────────────────────────────
// The score: every instrument that listens to the clock registers a CURVE here
// (a function of t returning 0…1). The Score panel draws them all under the
// timeline, like sheet music, with a playhead at the current t. It's the debug
// layer for "the moon conducts": you can see what each system is doing over the
// month without opening every tab.
//
// Day 1 registers the moon phase. Tides, migration depth, cloud cover and the
// fireworm display add their own curves when they're built.
// ─────────────────────────────────────────────────────────────────────────────

export type ScoreCurve = {
  id: string
  label: string
  color: string
  fn: (t: number) => number // 0 … 1
}

type Listener = () => void

const curves: ScoreCurve[] = []
const listeners = new Set<Listener>()

export const score = {
  curves,
  /** Add (or replace) a curve. Returns a function that removes it again. */
  register(curve: ScoreCurve) {
    const i = curves.findIndex((c) => c.id === curve.id)
    if (i >= 0) curves[i] = curve
    else curves.push(curve)
    listeners.forEach((l) => l())
    return () => {
      const j = curves.findIndex((c) => c.id === curve.id)
      if (j >= 0) curves.splice(j, 1)
      listeners.forEach((l) => l())
    }
  },
  /** Called whenever the list of curves changes (the panel re-reads it). */
  subscribe(l: Listener) {
    listeners.add(l)
    return () => void listeners.delete(l)
  },
}
