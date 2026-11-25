import { SYNODIC } from './clock'

// ─────────────────────────────────────────────────────────────────────────────
// Tides: the moon's (and the sun's) pull on the ocean, as a function of the clock
//
// The moon's gravity pulls the ocean into two bulges: one facing the moon, one on the
// far side. The planet turns under them, so a coast passes through two high tides a
// day (a "semidiurnal" tide). The sun does the same, a bit less than half as strongly.
//
// Real tide prediction adds up sine waves called CONSTITUENTS. The two biggest:
//   M2  the moon's tide.  Period 12.42 h (the moon moves on in its orbit, so the
//       bulge comes back a little later each day: tides are ~50 min later every day).
//   S2  the sun's tide.   Period exactly 12 h. Amplitude ≈ 0.46 × M2.
//
// Because the periods differ slightly, the two waves drift in and out of step:
//   in step   (new moon and full moon: sun, planet, moon in a line)
//             → they add up: big highs, big lows = SPRING tides
//   out of step (first and last quarter: sun and moon at right angles)
//             → they partly cancel: small range = NEAP tides
// The drift is a BEAT, like two guitar strings slightly out of tune. It repeats
// every half lunar month (14.77 nights), which is why there are two spring tides a month.
//
// How it fits our clock: one clock unit = one night, and the clock shows only the
// 12 hours of night (it skips the day). So per visible night:
//   S2 does exactly 1 cycle (12 h),
//   M2 does 1 − 2/29.53 cycles: it falls behind by 2 cycles per lunar month.
// That lag is what keeps the beat locked to the moon: spring at new and full moon.
// ─────────────────────────────────────────────────────────────────────────────

export type TideModel = 'm2s2' | 'single'

/** S2 (the sun's tide) in cycles per clock night. */
const F_S2 = 1
/** M2 (the moon's tide) in cycles per clock night: lags S2 by 2 cycles per month. */
const F_M2 = 1 - 2 / SYNODIC
/** The sun's tide relative to the moon's (real ratio ≈ 0.46). */
export const S2_RATIO = 0.46

/**
 * Tide height at time t, from −1 (lowest spring low) to 1 (highest spring high).
 *   'm2s2'   moon + sun: the range swells and shrinks over the month (spring / neap).
 *   'single' one sine wave (M2 only): two tides a day, but every night the same.
 *            Simpler, and it shows why the second wave is needed.
 * At t = 0 (new moon, dusk) both waves start at their peak: a spring high tide.
 */
export function tideFromT(t: number, model: TideModel): number {
  const m2 = Math.cos(2 * Math.PI * F_M2 * t)
  if (model === 'single') return m2
  const s2 = Math.cos(2 * Math.PI * F_S2 * t)
  return (m2 + S2_RATIO * s2) / (1 + S2_RATIO) // divide so a spring tide reaches exactly ±1
}

/**
 * Tidal FLOW: how fast the water is rising (+, flood tide) or falling (−, ebb tide),
 * scaled to about −1 … 1. It's the slope (derivative) of the tide curve, measured
 * numerically: the height a moment later minus a moment earlier. Water flows fastest
 * halfway between high and low, and stands still ("slack water") at high and low.
 */
export function tideFlowFromT(t: number, model: TideModel): number {
  const eps = 0.002
  const slope = (tideFromT(t + eps, model) - tideFromT(t - eps, model)) / (2 * eps)
  return slope / (2 * Math.PI) // a cosine of 1 cycle/night has a top slope of 2π
}

/** The tide's envelope (spring/neap strength) for the score: 1 at spring, ~0.37 at neap. */
export function tideRangeFromT(t: number, model: TideModel): number {
  if (model === 'single') return 1
  // The two waves are out of step by the angle between them; their combined amplitude
  // is |a + b·e^(iΔ)| = √(1 + r² + 2r·cos Δ). Δ = 2π (F_S2 − F_M2) t = 2π · 2t / SYNODIC.
  const delta = 2 * Math.PI * (F_S2 - F_M2) * t
  return Math.sqrt(1 + S2_RATIO * S2_RATIO + 2 * S2_RATIO * Math.cos(delta)) / (1 + S2_RATIO)
}
