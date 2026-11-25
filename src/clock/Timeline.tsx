import { useEffect, useRef, useState } from 'react'
import { SPEEDS, useClock } from './useClock'
import { SYNODIC, clock, hourOfNight, isWaxing, nightNumber, phaseName } from './clock'
import { MoonPhaseIcon } from './MoonPhaseIcon'
import { ScorePanel } from './ScorePanel'
import './timeline.css'

// The timeline bar at the bottom of every tab: play / pause, speed, mode, a scrubber
// over one lunar month, and a readout (night, hour, phase). With the debug layer on,
// the score (every instrument's curve) unfolds above it.
//
// The time itself is per-frame (clock.t), so this component does NOT subscribe to it:
// a small requestAnimationFrame loop copies it into the DOM about 20× a second.
export function Timeline({ debug }: { debug: boolean }) {
  const { playing, speed, mode, model, tideModel, setPlaying, setSpeed, setMode, setModel, setTideModel } = useClock()
  const scrubRef = useRef<HTMLInputElement>(null)
  const [readout, setReadout] = useState({
    t: clock.t,
    phase: clock.phase,
    tide: clock.tide,
    flow: clock.tideFlow,
  })
  const scrubbing = useRef(false)

  useEffect(() => {
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 50) return // ~20 Hz is plenty for text
      last = now
      if (!scrubbing.current && scrubRef.current) scrubRef.current.value = String(clock.t % SYNODIC)
      setReadout((r) =>
        Math.abs(r.t - clock.t) > 0.005 || Math.abs(r.phase - clock.phase) > 0.002 || Math.abs(r.tide - clock.tide) > 0.01
          ? {
              t: clock.t,
              phase: clock.phase,
              tide: clock.tide,
              flow: clock.tideFlow,
            }
          : r,
      )
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const manual = mode === 'manual'
  const hour = hourOfNight(readout.t)
  const hh = String(Math.floor(hour)).padStart(2, '0')
  const mm = String(Math.floor((hour % 1) * 60)).padStart(2, '0')
  const waxing = isWaxing(readout.t)

  return (
    <div className="timeline-wrap">
      {debug && <ScorePanel />}
      <div className={manual ? 'timeline manual' : 'timeline'}>
        <button
          className="tl-button"
          onClick={() => setPlaying(!playing)}
          disabled={manual}
          title={playing ? 'Pause the clock' : 'Run the clock: nights pass and the moon goes through its month'}
        >
          {playing ? '❚❚' : '▶'}
        </button>

        <select className="tl-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} disabled={manual} title="How fast nights pass">
          {SPEEDS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <input
          ref={scrubRef}
          className="tl-scrub"
          type="range"
          min={0}
          max={SYNODIC}
          step={0.01}
          defaultValue={clock.t}
          disabled={manual}
          title="Scrub through the lunar month: 0 = new moon, 14.8 = full moon"
          onPointerDown={() => (scrubbing.current = true)}
          onPointerUp={() => (scrubbing.current = false)}
          onChange={(e) => {
            clock.t = Number(e.target.value)
          }}
        />

        <span className="tl-readout" title="Night of the month · time of night · lit fraction of the moon">
          <MoonPhaseIcon lit={readout.phase} waxing={waxing} />
          <span>
            night {nightNumber(readout.t) + 1} · {hh}:{mm} · {readout.phase.toFixed(2)} {phaseName(readout.phase, waxing)}
          </span>
        </span>

        <span
          className="tl-readout tl-tide"
          title="Tide height (−1 spring low … 1 spring high). ▲ flood tide: the water is rising. ▼ ebb tide: it is falling. Near high and low the water stands still (slack)."
        >
          tide {Math.abs(readout.flow) < 0.08 ? '•' : readout.flow > 0 ? '▲' : '▼'} {readout.tide >= 0 ? '+' : '−'}
          {Math.abs(readout.tide).toFixed(2)}
        </span>

        <span className="tl-models">
          <select
            className="tl-select"
            value={model}
            onChange={(e) => setModel(e.target.value as typeof model)}
            disabled={manual}
            title="Phase curve. Cosine: the real geometry, (1 − cos θ)/2, the moon lingers near new and full. Linear: a triangle wave, same change every night (simpler, wrong)."
          >
            <option value="cosine">phase: cosine</option>
            <option value="linear">phase: linear</option>
          </select>

          <select
            className="tl-select"
            value={tideModel}
            onChange={(e) => setTideModel(e.target.value as typeof tideModel)}
            title="Tide curve. Moon + sun (M2 + S2): two waves with slightly different periods drift in and out of step, so the range swells at new and full moon (spring tides) and shrinks at the quarters (neap tides). One sine: the moon's wave alone, the same every night."
          >
            <option value="m2s2">tide: moon + sun</option>
            <option value="single">tide: one sine</option>
          </select>

          <select
            className="tl-select"
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            title="Clock: the clock drives the moon phase everywhere. Manual: pause the clock and drag the phase by hand (the moon phase slider, the planet's orbit)."
          >
            <option value="clock">clock</option>
            <option value="manual">manual</option>
          </select>
        </span>
      </div>
    </div>
  )
}
