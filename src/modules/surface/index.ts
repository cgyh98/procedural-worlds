import type { WorldModule } from '../types'
import { SurfaceScene } from './Scene'

// The surface: a kayak on the bay at night (the level between the bay and the dive).
export const surfaceModule: WorldModule = {
  id: 'surface',
  title: 'The surface',
  syllabus: [],
  concept: 'A kayak on the bay at night: every paddle stroke stirs the plankton into light.',
  legend: [
    { swatch: '#9fe6ff', label: 'plankton stirred by the kayak' },
    { swatch: '#73ffb3', label: 'plankton trapped in a lagoon' },
    { swatch: '#1f4dff', label: 'calm plankton in open water' },
  ],
  debugLegend: [{ swatch: '#ffb347', label: 'tidal current (from the flood distance)' }],
  real: 'In Mosquito Bay (Vieques, Puerto Rico), night kayak tours leave trails of light: each stroke makes the dinoflagellates flash, then the water goes dark again.',
  techniques: 'The excitation rule (as below the surface) · plankton advected by the tidal current · a silhouette shader (Fresnel moon rim)',
  about:
    'The same bay as the Tides & flood fill step (same terrain, water level and tide), seen from a kayak at night. ' +
    'The kayak is the disturbance at the surface: it writes the shared player state, so the one excitation rule ' +
    'that lights the plankton around the jellyfish lights the plankton around the paddle. Plankton drift with the ' +
    'tidal current (the gradient of the flood fill\'s distance from the sea) and the ones trapped in enclosed lagoons ' +
    'glow on their own. The kayaker is a dark silhouette with a thin moonlit rim: the light belongs to the water. Keys: W/S paddle · A/D turn. Debug draws the tidal current.',
  Scene: SurfaceScene,
  controlsCamera: true,
  night: 3.68,
}
