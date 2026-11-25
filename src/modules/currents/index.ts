import type { WorldModule } from '../types'
import { CurrentsScene } from './Scene'

// Ocean currents (class modules 12–14: vector fields, ocean systems).
export const currentsModule: WorldModule = {
  id: 'currents',
  title: 'Currents',
  syllabus: [12, 14],
  concept: 'A vector field gives every point an arrow; plankton follow the arrows.',
  legend: [{ swatch: '#1f3dff', label: 'slow plankton' }, { swatch: '#bff3ff', label: 'fast plankton: moving water glows' }],
  debugLegend: [{ swatch: 'linear-gradient(90deg, #0d1f33, #ff8c26)', label: 'flow arrow, tail → head (the field)' }, { swatch: '#1f4a6b', label: 'the plankton box' }],
  real: "Tidal currents carry plankton into lagoons; a narrow mouth slows them on the way out.",
  techniques: "Vector fields · curl noise · advection",
  about:
    'A vector field gives every point in space an arrow: which way and how fast the water flows there. ' +
    'Each plankton asks the field for the arrow under it and takes a small step along it every frame ' +
    '(advection: position += velocity × dt). Curl noise takes the "rotation" of smooth noise, which ' +
    'has no sources or sinks, so plankton swirl without piling up, like real water. ' +
    'Faster water glows brighter: moving water stirs the glow. Turn on debug to see the arrows.',
  Scene: CurrentsScene,
  // Not in the World directly: it joins through the Disturbance module, which reuses it.
  night: 7.38, // preset: first quarter: a neutral night
}
