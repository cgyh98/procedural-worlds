// A moon phase drawn as an SVG path.
//
// The lit part is bounded by (1) the moon's outer half-circle on the sun's side and
// (2) the TERMINATOR, the line between day and night. Seen from Earth the terminator
// is half an ellipse whose width depends on how much is lit:
//     rx = r × |2·lit − 1|
//   lit = 0.5 (half moon):  rx = 0, a straight line
//   lit < 0.5 (crescent):   the ellipse bulges into the lit side, leaving a sliver
//   lit > 0.5 (gibbous):    it bulges the other way, adding to the lit half
//   lit = 1 (full):         rx = r, the other half-circle → a full disk
// Waxing moons are lit on the right, waning on the left (northern hemisphere).

const R = 9
const C = 10 // centre of the 20 × 20 viewBox

export function MoonPhaseIcon({ lit, waxing = true, size = 18 }: { lit: number; waxing?: boolean; size?: number }) {
  const rx = R * Math.abs(2 * lit - 1)
  const sweepOuter = waxing ? 1 : 0 // which side the lit half-circle is on
  // The terminator curves towards the lit side for a crescent, away for a gibbous
  const sweepInner = (lit > 0.5) === waxing ? 1 : 0
  const d = `M ${C} ${C - R} A ${R} ${R} 0 0 ${sweepOuter} ${C} ${C + R} A ${rx} ${R} 0 0 ${sweepInner} ${C} ${C - R} Z`
  return (
    <svg className="moon-icon" width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <circle cx={C} cy={C} r={R} fill="rgba(191, 238, 247, 0.06)" stroke="rgba(191, 238, 247, 0.3)" strokeWidth="1" />
      <path d={d} fill="#e6f6ff" />
    </svg>
  )
}
