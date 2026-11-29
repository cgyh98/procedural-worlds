import type { WorldModule } from '../types'
import { DisturbanceScene } from './Scene'

// The core design mechanic (not a syllabus module): the player and excitation.
export const disturbanceModule: WorldModule = {
  id: 'disturbance',
  title: 'The jellyfish',
  syllabus: [],
  concept: 'Nothing glows until you stir it: one excitation rule for every living light.',
  legend: [{ swatch: '#80c8ff', label: 'you, the jellyfish' }, { swatch: '#bff3ff', label: 'stirred plankton' }, { swatch: '#03061c', label: 'calm water stays dark' }],
  debugLegend: [{ swatch: '#ffb347', label: 'the wake: the water you stir' }],
  real: "Dinoflagellates flash when the water around them is stirred: a paddle, a boat, a swimmer.",
  techniques: "One excitation rule · Gaussian wake · follow-the-leader tentacles",
  about:
    'Below the surface, you are still the disturbance (the kayak was the same rule at the surface): you swim as a procedural jellyfish (Player body: glow or painted-illustration ' +
    'style; the moon child is an alternative body). Every plankton has one value, excitation: each frame it ' +
    'is boosted when you swim close, then decays back toward zero; brightness = excitation, so you leave a ' +
    'trail of light that fades to black. The stirred zone is a wake: a Gaussian stretched out behind you, ' +
    'longer the faster you swim (switch to Sphere to compare). The jellyfish bell pulses faster as you swim and ' +
    'tilts bell-first; its tentacles are chains of points that follow the leader, so they trail behind. ' +
    'The painted style reuses the illustration shader: soft-stepped toon light, blue shadows, rim, ink outline. ' +
    'Keys: W/S swim · A/D turn · E/Q up/down · Shift burst.',
  Scene: DisturbanceScene,
  inWorld: true,
  controlsCamera: true,
  night: 0.25, // preset: new moon: the darkest night, your glow is what you see
}
