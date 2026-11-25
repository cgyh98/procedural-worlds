import type { WorldModule } from '../types'
import { ErosionScene } from './Scene'

// Particle erosion on the seafloor (class module 10).
export const erosionModule: WorldModule = {
  id: 'erosion',
  title: 'Erosion',
  syllabus: [10],
  concept: 'Thousands of sediment flows run downhill and carve canyons, step by step.',
  legend: [{ swatch: 'linear-gradient(90deg, #03061a, #143a7a)', label: 'deep \u2192 slope' }, { swatch: '#6cc4e4', label: 'ridge tops' }],
  debugLegend: [{ swatch: '#ffb347', label: 'carved away' }, { swatch: '#3fd6e0', label: 'deposited' }, { swatch: '#1a2440', label: 'unchanged' }, { swatch: '#ffffff', label: 'latest flows' }],
  real: "Turbidity currents, underwater avalanches of sediment, carve submarine canyons like Monterey Canyon off California.",
  techniques: "Particle (droplet) erosion · sediment pick-up and deposit",
  about:
    'Underwater, avalanches of sediment-laden water (turbidity currents) rush down slopes, carving submarine ' +
    'canyons and spreading sediment fans below. Each "droplet" is one such flow: it runs downhill, picks up ' +
    'sediment while fast on a steep slope, and drops it where it slows down. Tens of thousands of them, step by ' +
    'step, carve channels along the paths they share. Debug colours the change: amber = carved away, cyan = ' +
    'deposited, white dots = the latest flows. Press reset to start again from the original seafloor. The carved terrain is handed to step 3, which floods it.',
  Scene: ErosionScene,
  camera: [0, 20, 30],
  night: 7.38, // preset: first quarter: a neutral night
}
