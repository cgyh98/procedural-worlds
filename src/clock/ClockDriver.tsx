import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld } from '../store/useWorld'
import { useClock } from './useClock'
import { clock, phaseFromT } from './clock'
import { tideFlowFromT, tideFromT } from './tides'
import { score } from './score'

// Advances the clock every frame and turns it into the global moonPhase and the tide.
// Lives inside the <Canvas> so it ticks with the render loop (useFrame), once for
// the whole app. In 'manual' mode time stands still and the old controls own the
// phase; the tide is still computed from the (frozen) clock time.
//
// The ONLY writer of moonPhase in clock mode. Everything that already read the
// phase (atmosphere, night light, hero exposure…) keeps working unchanged: they
// never knew where the number came from.
export function ClockDriver() {
  const model = useClock((s) => s.model)
  const tideModel = useClock((s) => s.tideModel)

  // The curves on the score (re-registered when a model changes)
  useEffect(() => score.register({ id: 'phase', label: 'moon phase', color: '#e6f6ff', fn: (t) => phaseFromT(t, model) }), [model])
  useEffect(
    () => score.register({ id: 'tide', label: 'tide', color: '#4fa8ff', fn: (t) => (tideFromT(t, tideModel) + 1) / 2 }),
    [tideModel],
  )

  useFrame((_, delta) => {
    const { playing, speed, mode } = useClock.getState()
    if (mode === 'clock' && playing) clock.t += Math.min(delta, 0.1) * speed

    // The tide follows the clock in both modes (manual just freezes t)
    clock.tide = tideFromT(clock.t, tideModel)
    clock.tideFlow = tideFlowFromT(clock.t, tideModel)

    if (mode !== 'clock') return
    clock.phase = phaseFromT(clock.t, model)
    // Write to the store only when it changed noticeably (a store write re-renders subscribers)
    const world = useWorld.getState()
    if (Math.abs(world.moonPhase - clock.phase) > 0.002) world.setMoonPhase(clock.phase)
  })
  return null
}
