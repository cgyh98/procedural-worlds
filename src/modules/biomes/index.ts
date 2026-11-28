import type { WorldModule } from '../types'
import { BiomesScene } from './Scene'

// Biomes and flood fill (class module 11).
export const biomesModule: WorldModule = {
  id: 'biomes',
  title: 'Tides & flood fill',
  syllabus: [11],
  concept: 'The tide carries plankton in through the mouths; flood fill finds the enclosed water where they stay and glow.',
  legend: [{ swatch: '#265f57', label: 'reef' }, { swatch: '#164043', label: 'kelp forest' }, { swatch: '#1b2837', label: 'cliff' }, { swatch: '#0d203c', label: 'slope' }, { swatch: '#060f24', label: 'abyssal plain' }, { swatch: '#4d5464', label: 'vent field' }, { swatch: '#7ff0c0', label: 'enclosed bay' }, { swatch: '#1f4dff', label: 'plankton in open water' }, { swatch: '#73ffb3', label: 'plankton trapped in a bay (glows)' }],
  debugLegend: [{ swatch: 'linear-gradient(90deg, #e05a5a, #e0d05a, #5ae08a, #5a9ae0, #c05ae0)', label: 'each connected region in its own colour' }, { swatch: '#ffb347', label: 'tidal current (from the flood distance)' }],
  real: "Mosquito Bay, Vieques (Puerto Rico): a narrow mouth keeps the dinoflagellates (Pyrodinium bahamense) in, so the bay glows all year.",
  techniques: "Flood fill (BFS) · distance field as a current · connected components · rule-based biomes · tide curve (M2 + S2)",
  about:
    'The last step of the bay. It floods the terrain from steps 1–2 (eroded by default; switch to raw to compare). ' +
    'The tide (from the clock) sets the water level; ground above it is land. Flood fill spreads from the map ' +
    'edges through the water, like the open sea flowing in, and counts how many steps each cell is from the sea. ' +
    'Water it cannot reach is enclosed: a bay. That distance is also a current: the tide pushes plankton the way ' +
    'the distance grows (into the bays) while the water rises, and back out while it falls. Enclosed water has no ' +
    'current, so plankton that got in stay, gather and glow, which is why real bioluminescent bays have narrow ' +
    'mouths. The colours under the water are habitats from simple rules (depth + slope + a Worley vent field). ' +
    'Debug colours every connected region and draws the current as arrows.',
  Scene: BiomesScene,
  camera: [0, 34, 16], // high and steep: reads like a map, islands and bays visible
  night: 0.5, // preset: new moon, midnight: spring LOW tide, the bays are enclosed and glow; the water then rises and opens them
}
