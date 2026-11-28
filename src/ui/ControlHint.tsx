import { useEffect, useState } from 'react'
import { player } from '../systems/player'
import { useDescent } from '../descent/useDescent'
import { useUi } from './useUi'

// "How do I move?": a short hint when you arrive in a step you swim in. It fades out
// once you have been swimming for a moment (or after 12 s), so it never stays in the way.
// Hidden in record mode and during the descent.
export function ControlHint({ kayak = false }: { kayak?: boolean }) {
  const recording = useUi((s) => s.recording)
  const descending = useDescent((s) => s.phase) !== 'idle'
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    let raf = 0
    let swum = 0
    let last = performance.now()
    const start = last
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (player.speed > 0.6) swum += dt
      if (swum > 1.2 || now - start > 12000) return setVisible(false)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  if (recording || descending) return null
  return (
    <div className={visible ? 'control-hint' : 'control-hint hidden'} aria-hidden={!visible}>
      <span><kbd>W</kbd><kbd>S</kbd> {kayak ? 'paddle' : 'swim'}</span>
      <span><kbd>A</kbd><kbd>D</kbd> turn</span>
      {!kayak && <span><kbd>E</kbd><kbd>Q</kbd> up / down</span>}
      {!kayak && <span><kbd>Shift</kbd> burst of light</span>}
      <span><kbd>Enter</kbd> next level</span>
    </div>
  )
}
