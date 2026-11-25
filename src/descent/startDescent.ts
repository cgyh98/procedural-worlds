import { useWorld } from '../store/useWorld'
import { useClock } from '../clock/useClock'
import { clock } from '../clock/clock'
import { useDescent, DESCENT_NIGHT } from './useDescent'

/** Start the descent from the Ocean planet (going there first if needed). */
export function startDescent() {
  if (useDescent.getState().phase !== 'idle') return
  if (useClock.getState().mode === 'clock') clock.t = DESCENT_NIGHT // a thin crescent: the glow shows
  useWorld.getState().setActiveModule('planet')
  useDescent.getState().setPhase('planet')
}
