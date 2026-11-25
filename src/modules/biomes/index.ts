import type { WorldModule } from '../types'
import { BiomesScene } from './Scene'

// Biomes and flood fill (class module 11).
export const biomesModule: WorldModule = {
  id: 'biomes',
  title: 'Tides & flood fill',
  syllabus: [11],
  concept: 'Rules on depth and slope give every cell a habitat; flood fill finds the enclosed bays.',
  legend: [{ swatch: '#5fe0a0', label: 'reef' }, { swatch: '#2f9f8c', label: 'kelp forest' }, { swatch: '#3a4f6e', label: 'cliff' }, { swatch: '#143a7a', label: 'slope' }, { swatch: '#0a1c4a', label: 'abyssal plain' }, { swatch: '#f0a640', label: 'vent field' }, { swatch: '#7ff0c0', label: 'enclosed bay (glows)' }],
  debugLegend: [{ swatch: 'linear-gradient(90deg, #e05a5a, #e0d05a, #5ae08a, #5a9ae0, #c05ae0)', label: 'each connected region in its own colour' }],
  real: "Mosquito Bay, Vieques (Puerto Rico): a narrow mouth keeps the dinoflagellates (Pyrodinium bahamense) in, so the bay glows all year.",
  techniques: "Rule-based biomes · flood fill · connected components · tide curve (M2 + S2)",
  about:
    'Every cell of the seafloor map gets a biome from simple rules: depth zones (sunlit → hadal) or habitats ' +
    '(depth + slope + a Worley vent field). The tide sets a water level: ground above it becomes islands. ' +
    'Flood fill spreads from the map edges through the water, like the open sea flowing in; water it cannot ' +
    'reach is enclosed, a bay. Real bioluminescent bays are enclosed waters, so the bays glow. With follow clock on, the timeline\'s tide moves the water up and down once a ' +
    'night (twice a real day; furthest at new and full moon) and bays open and close by themselves; 8-neighbour fill leaks through diagonals. Debug colours every connected biome region.',
  Scene: BiomesScene,
  camera: [0, 34, 16], // high and steep: reads like a map, islands and bays visible
  night: 0.5, // preset: new moon, midnight: spring LOW tide, the bays are enclosed and glow; the water then rises and opens them
}
