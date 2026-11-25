import { nightFraction, phaseFromT } from '../../../clock/clock'

// ─────────────────────────────────────────────────────────────────────────────
// The flashlight fish's schedule (class module 20: schedules)
//
// Flashlight fish (Photoblepharon, Anomalops) hide in reef caves and crevices by day
// and come out to feed at night. They are also reported to stay deeper or sheltered
// on bright moonlit nights (their own light is less useful, and predators see more).
// So two rules, both read from the clock:
//   time:  out from about an hour after dusk until an hour before dawn
//   moon:  out only when the moon is less than about 70 % lit
// out = min(time, moon), each with a soft edge so the school leaves gradually.
// Returns 0 (all in the cave) … 1 (all out).
// ─────────────────────────────────────────────────────────────────────────────

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

export function fishOut(t: number) {
  const hours = nightFraction(t) * 12 // hours since dusk (the clock shows dusk → dawn)
  const time = smooth(0.7, 1.4, hours) * (1 - smooth(10.6, 11.3, hours))
  const moon = 1 - smooth(0.6, 0.8, phaseFromT(t, 'cosine'))
  return Math.min(time, moon)
}
