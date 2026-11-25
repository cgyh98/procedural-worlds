import type { WorldModule } from '../types'
import { SeafloorScene } from './Scene'

// The seafloor (class modules 5 and 9: noise, heightmaps, 2D maps).
export const seafloorModule: WorldModule = {
  id: 'seafloor',
  title: 'Terrain',
  syllabus: [5, 9],
  concept: 'Noise stacked in octaves fills a heightmap with basins, ridges and trenches.',
  legend: [{ swatch: '#03061a', label: 'abyss' }, { swatch: '#0a1c4a', label: 'deep plain' }, { swatch: '#143a7a', label: 'slope' }, { swatch: '#1f64a8', label: 'shallows' }, { swatch: '#6cc4e4', label: 'ridge tops' }],
  debugLegend: [{ swatch: 'linear-gradient(90deg, #000000, #ffffff)', label: 'raw noise value, low \u2192 high' }],
  real: "Real seafloor maps (bathymetry) are heightmaps too: one depth for every point.",
  techniques: "Perlin / Simplex / Worley noise · fBm octaves · heightmap · 2D map view",
  about:
    'A heightmap is a 2D grid with one height per cell: drawn with colours it is a map, pushed up it is terrain. ' +
    'Noise fills it with natural shapes; fBm stacks several octaves, each finer (× lacunarity) and weaker ' +
    '(× persistence), so there are big basins and small bumps. Ridged noise (1 − |n|) makes mid-ocean ridges, ' +
    'Worley noise makes pits like vent fields. Switch the view to see the same data as a 2D map. ' +
    'Debug shows the raw noise values in grayscale. This is step 1 of the bay: step 2 erodes this terrain, step 3 floods it.',
  Scene: SeafloorScene,
  // Not in the World directly: it joins through Distributions, which draws it with the kelp.
  camera: [0, 20, 30], // high up, looking down over the whole map
  night: 7.38, // preset: first quarter: a neutral night
}
