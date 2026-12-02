import { useWorld } from '../store/useWorld'
import { useClock } from '../clock/useClock'
import { clock } from '../clock/clock'
import { useDescent, descentControl, descentView, levelOf, LEVELS, DESCENT_NIGHT } from './useDescent'

/** Move to a level (0 moon … 3 below), softly. */
export function goToLevel(i: number) {
  const target = Math.max(0, Math.min(LEVELS.length - 1, i))
  if (levelOf(useWorld.getState().activeModuleId) === target && useDescent.getState().phase === 'idle') return
  descentControl.target = target
  descentControl.stop = false
  useDescent.getState().setPhase('running')
}

/** Enter: one level down (from a lab step: to the moon). Shift+Enter: one level up. */
export function stepLevel(dir: 1 | -1) {
  if (useDescent.getState().phase !== 'idle') return
  const here = levelOf(useWorld.getState().activeModuleId)
  goToLevel(here < 0 ? 0 : here + dir)
}

/** P: play the whole journey on its own, at a fixed night (for the video).
 *  Shift+P (`short`): shorter holds, the whole descent in about 30 s (the concept take). */
export function playJourney(short = false) {
  descentControl.short = short
  if (useClock.getState().mode === 'clock') {
    clock.t = DESCENT_NIGHT
    descentControl.resume = useClock.getState().playing
    useClock.getState().setPlaying(false)
  }
  useDescent.getState().setAutoplay(true)
  if (levelOf(useWorld.getState().activeModuleId) === 0) {
    descentControl.target = -1 // already at the moon: just start the holds
    descentView.caption = 0 // …and show the moon's caption, which no move would trigger
    descentView.captionAt = performance.now()
  } else goToLevel(0)
}

/** Esc: stop the automatic journey (and any move in progress). */
export function stopJourney() {
  const d = useDescent.getState()
  if (d.autoplay) {
    d.setAutoplay(false)
    if (descentControl.resume) useClock.getState().setPlaying(true)
    descentControl.resume = false
  }
  if (d.phase !== 'idle') descentControl.stop = true
}
