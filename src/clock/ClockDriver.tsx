import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld } from '../store/useWorld'
import { useClock } from './useClock'
import { clock, phaseFromT } from './clock'
import { score } from './score'

// Advances the clock every frame and turns it into the global moonPhase.
// Lives inside the <Canvas> so it ticks with the render loop (useFrame), once for
// the whole app. In 'manual' mode it does nothing: the old controls own the phase.
//
// The ONLY writer of moonPhase in clock mode. Everything that already read the
// phase (atmosphere, night light, hero exposure…) keeps working unchanged: they
// never knew where the number came from.
export function ClockDriver() {
  const model = useClock((s) => s.model)

  // The phase curve on the score (re-registered when the model changes)
  useEffect(() => score.register({ id: 'phase', label: 'moon phase', color: '#e6f6ff', fn: (t) => phaseFromT(t, model) }), [model])

  useFrame((_, delta) => {
    const { playing, speed, mode } = useClock.getState()
    if (mode !== 'clock') return
    if (playing) clock.t += Math.min(delta, 0.1) * speed
    clock.phase = phaseFromT(clock.t, model)
    // Write to the store only when it changed noticeably (a store write re-renders subscribers)
    const world = useWorld.getState()
    if (Math.abs(world.moonPhase - clock.phase) > 0.002) world.setMoonPhase(clock.phase)
  })
  return null
}
