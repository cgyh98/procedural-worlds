import type { WorldModule } from '../types'
import { SurfaceScene } from './Scene'

// The surface: a kayak on the bay at night (the level between the bay and the dive).
export const surfaceModule: WorldModule = {
  id: 'surface',
  title: 'The surface',
  syllabus: [],
  concept: 'At the surface, you are the disturbance: every paddle stroke stirs the plankton into light.',
  legend: [
    { swatch: '#9fe6ff', label: 'plankton stirred by the kayak' },
    { swatch: '#73ffb3', label: 'plankton trapped in a lagoon' },
    { swatch: '#1f4dff', label: 'calm plankton in open water' },
  ],
  debugLegend: [{ swatch: '#ffb347', label: 'tidal current (from the flood distance)' }],
  real: 'In Mosquito Bay (Vieques, Puerto Rico), night kayak tours leave trails of light: each stroke makes the dinoflagellates flash, then the water goes dark again.',
  techniques: 'The excitation rule (as below the surface) · plankton advected by the tidal current · drawn in light like the glow jellyfish (additive shells and lines)',
  about:
    'The same bay as the Tides & flood fill step (same terrain, water level and tide), seen from a kayak at night. ' +
    'The kayak is the disturbance at the surface: it writes the shared player state, so the one excitation rule ' +
    'that lights the plankton around the jellyfish lights the plankton around the paddle. Plankton drift with the ' +
    'tidal current (the gradient of the flood fill\'s distance from the sea) and the ones trapped in enclosed lagoons ' +
    'glow on their own. The kayak is drawn in light like the jellyfish below: translucent glowing shells, a small core, lines of light in the same sea-green to blue gradient. Keys: W/S paddle · A/D turn. Debug draws the tidal current.',
  Scene: SurfaceScene,
  controlsCamera: true,
  night: 3.68,
}
