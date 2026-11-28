import { useEffect } from 'react'
import { stepModule } from '../modules/registry'
import { useWorld } from '../store/useWorld'
import { useUi } from './useUi'
import { playJourney, stepLevel, stopJourney } from '../descent/journey'
import { useDescent } from '../descent/useDescent'

// Keys for presenting and recording. Chosen so they never clash with the dive
// (W A S D, E Q, Space, Shift and the arrows steer the jellyfish):
//   PageDown / ]   next plate, in chapter order (presentation clickers send PageDown/PageUp)
//   PageUp   / [   previous plate
//   V              toggle the debug layer ("view the structure")
//   H              toggle record mode (hide the panels for a clean shot)
//   O              open / close the parameters (optional)
//   R              restart the plate: camera, animations and its preset night (a retake)
//   Enter          the journey: one level down (moon → bay → surface → below)
//   Shift+Enter    one level up
//   P              play the whole journey on its own (for the video); again to stop
//   Esc            stop the journey
// Ignored while typing in a field or using a dropdown or slider.
export function usePresenterKeys(toggleDebug: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return // leave browser shortcuts alone (Shift is ours: Shift+Enter)
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName))) return

      const go = (step: number) => {
        const { activeModuleId, setActiveModule } = useWorld.getState()
        setActiveModule(stepModule(activeModuleId, step).id)
        e.preventDefault() // PageDown would otherwise try to scroll the page
      }
      if (e.code === 'PageDown' || e.code === 'BracketRight') go(1)
      else if (e.code === 'PageUp' || e.code === 'BracketLeft') go(-1)
      else if (e.code === 'KeyV') toggleDebug()
      else if (e.code === 'KeyH') useUi.getState().toggleRecording()
      else if (e.code === 'KeyO') useUi.getState().setAdjustOpen(!useUi.getState().adjustOpen)
      else if (e.code === 'KeyR') useUi.getState().restartTake()
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') stepLevel(e.shiftKey ? -1 : 1)
      else if (e.code === 'KeyP') (useDescent.getState().autoplay ? stopJourney : playJourney)()
      else if (e.code === 'Escape') stopJourney()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleDebug])
}
