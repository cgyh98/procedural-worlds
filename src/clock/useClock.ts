import { create } from 'zustand'
import type { PhaseModel } from './clock'
import type { TideModel } from './tides'

// Clock SETTINGS (not the time itself, which is per-frame and lives in clock.ts):
//   playing   is the clock running
//   speed     nights per real second
//   mode      'clock': the clock writes the global moonPhase every frame
//             'manual': the clock is paused and the old controls (the moon phase
//                       slider, the planet's orbiting moon) drive the phase by hand
//   model     which phase curve (cosine = real geometry, linear = triangle wave)
//   tideModel which tide curve (m2s2 = moon + sun, spring/neap; single = one sine)
export type ClockMode = 'clock' | 'manual'

type ClockState = {
  playing: boolean
  speed: number
  mode: ClockMode
  model: PhaseModel
  tideModel: TideModel
  setPlaying: (v: boolean) => void
  setSpeed: (v: number) => void
  setMode: (v: ClockMode) => void
  setModel: (v: PhaseModel) => void
  setTideModel: (v: TideModel) => void
}

export const useClock = create<ClockState>((set) => ({
  playing: true,
  speed: 0.05, // one night every 20 s; a month in ~10 min
  mode: 'clock',
  model: 'cosine',
  tideModel: 'm2s2',
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setMode: (mode) => set({ mode }),
  setModel: (model) => set({ model }),
  setTideModel: (tideModel) => set({ tideModel }),
}))

export const SPEEDS: { label: string; value: number }[] = [
  { label: '1 night = 2 min', value: 1 / 120 },
  { label: '1 night = 20 s', value: 0.05 },
  { label: '1 night = 4 s', value: 0.25 },
  { label: '1 night = 1 s', value: 1 },
]
