import { useEffect } from 'react'
import { stepModule } from '../modules/registry'
import { useWorld } from '../store/useWorld'
import { useUi } from './useUi'
import { startDescent } from '../descent/startDescent'

// Keys for presenting and recording. Chosen so they never clash with the dive
// (W A S D, E Q, Space, Shift and the arrows steer the jellyfish):
//   PageDown / ]   next plate, in chapter order (presentation clickers send PageDown/PageUp)
//   PageUp   / [   previous plate
//   V              toggle the debug layer ("view the structure")
//   H              toggle record mode (hide the panels for a clean shot)
//   R              restart the plate: camera, animations and its preset night (a retake)
//   Enter          the descent: from the planet down into the bay (Powers of Ten)
// Ignored while typing in a field or using a dropdown or slider.
export function usePresenterKeys(toggleDebug: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return // leave browser shortcuts alone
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
      else if (e.code === 'KeyR') useUi.getState().restartTake()
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') startDescent()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleDebug])
}
