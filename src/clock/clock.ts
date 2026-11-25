// ─────────────────────────────────────────────────────────────────────────────
// The clock: one number that the whole world listens to
//
//   t = time in NIGHTS. 13.4 means "night 13, 40 % of the way through".
//     whole part  → which night of the lunar month (0 … 29.53)
//     fraction    → how far through tonight (0 = dusk, 1 = dawn)
//
// From t we derive everything time-related:
//   phase     how much of the moon is lit (0 new … 1 full), from the synodic month
//   hour      the time of night (dusk at 18:00 → dawn at 06:00)
//   tide      the water level and its flow (tides.ts)
// Later instruments (migration, clouds, displays) read t too.
//
// Per-frame value → a plain object, like systems/player.ts, never React state.
// The ClockDriver advances it; the Timeline shows it; the settings (playing, speed,
// mode) live in the zustand store useClock.ts because the UI needs to react to them.
// ─────────────────────────────────────────────────────────────────────────────

/** Length of the lunar (synodic) month in nights: new moon to new moon. */
export const SYNODIC = 29.53

export type PhaseModel = 'cosine' | 'linear'

export const clock = {
  t: SYNODIC * 0.25, // start at first quarter (phase 0.5, the project's old default)
  phase: 0.5, // lit fraction of the moon, updated by the ClockDriver each frame
  tide: 0, // tide height, −1 (spring low) … 1 (spring high), see tides.ts
  tideFlow: 0, // + rising (flood tide), − falling (ebb tide), ≈ −1 … 1
}

/** Fraction of the lunar month, 0 … 1 (0 = new moon, 0.5 = full moon). */
export const monthFraction = (t: number) => (((t / SYNODIC) % 1) + 1) % 1

/** How far through tonight, 0 … 1. */
export const nightFraction = (t: number) => t - Math.floor(t)

/** Which night of the month (0-based). */
export const nightNumber = (t: number) => Math.floor(t) % Math.ceil(SYNODIC)

/** Time of night in hours (18 = dusk … 6 = dawn), wrapping past midnight. */
export const hourOfNight = (t: number) => (18 + nightFraction(t) * 12) % 24

// Phase models (the dropdown variant):
//   cosine: the real geometry. The lit fraction is (1 − cos θ) / 2 where θ is the
//           sun–planet–moon angle, which grows evenly with time. The moon lingers near
//           new and full and changes fastest at the quarters.
//   linear: a triangle wave, 0 → 1 → 0 at constant speed. Simpler, but wrong: every
//           night changes the moon by the same amount.
export function phaseFromT(t: number, model: PhaseModel): number {
  const f = monthFraction(t)
  if (model === 'linear') return 1 - Math.abs(2 * f - 1)
  return (1 - Math.cos(2 * Math.PI * f)) / 2
}

/** The moon is waxing (growing towards full) in the first half of the month. */
export const isWaxing = (t: number) => monthFraction(t) < 0.5

/** The moon's orbit angle for the planet view: 0 = towards the sun (new moon). */
export const orbitAngleFromT = (t: number) => monthFraction(t) * Math.PI * 2

export function phaseName(phase: number, waxing: boolean) {
  if (phase < 0.03) return 'new moon'
  if (phase > 0.97) return 'full moon'
  if (phase < 0.47) return waxing ? 'waxing crescent' : 'waning crescent'
  if (phase <= 0.53) return waxing ? 'first quarter' : 'last quarter'
  return waxing ? 'waxing gibbous' : 'waning gibbous'
}
